import { verificarAcceso } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { crearCuentaDoctora, CelularInvalido, generarHashInicial, ClaveDemasiadoLarga } from "@/lib/cuentas-doctoras";

export const runtime = "nodejs";

class FichaNoDisponible extends Error {}

async function restablecer(idDoctora) {
  const ficha = await prisma.doctora.findUnique({
    where: { idDoctora, estado: "ACTIVO" },
    select: {
      numeroCelular: true,
      Usuario: { select: {
        idUsuario: true, usuario: true, estado: true, rol: true, versionSesion: true,
      } },
    },
  });
  const cuenta = ficha?.Usuario;
  if (cuenta?.rol !== "DOCTORA" || cuenta.estado !== "ACTIVO") throw new FichaNoDisponible();

  const { usuario, idUsuario, versionSesion } = cuenta;
  const { numeroCelular } = ficha;
  const passwordHash = await generarHashInicial(usuario, numeroCelular);

  // Verificar de nuevo los datos usados para calcular la clave y evitar
  // sobrescribir un cambio de contraseña simultáneo.
  const resultado = await prisma.usuario.updateMany({
    where: {
      idUsuario, usuario, versionSesion, estado: "ACTIVO", rol: "DOCTORA",
      Doctora: { is: { idDoctora, numeroCelular, estado: "ACTIVO" } },
    },
    data: { passwordHash, requiereCambio: true, versionSesion: { increment: 1 } },
  });
  if (resultado.count !== 1) throw new FichaNoDisponible();
  return Response.json({
    mensaje: "Contraseña restablecida. La doctora deberá cambiarla al volver a ingresar.",
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request, context) {
  try {
    const { error } = await verificarAcceso();
    if (error) return error;
    const idDoctora = Number((await context.params).idDoctora);
    const datos = await request.json().catch(() => null);
    if (!Number.isInteger(idDoctora) || idDoctora < 1 || idDoctora > 2147483647 ||
        !["crear", "restablecer"].includes(datos?.accion) || !request.headers.get("content-type")?.startsWith("application/json")) {
      return Response.json({ mensaje: "Solicitud no válida." }, { status: 400 });
    }

    if (datos.accion === "restablecer") return await restablecer(idDoctora);

    const cuenta = await prisma.$transaction(async tx => {
      const where = { idDoctora, estado: "ACTIVO", idUsuario: null };
      const ficha = await tx.doctora.findFirst({
        where, select: { nombre: true, paterno: true, numeroCelular: true },
      });
      if (!ficha) throw new FichaNoDisponible();
      const usuario = await crearCuentaDoctora(tx, ficha);
      // Si otra persona acaba de vincular la ficha, revertir también el usuario.
      const enlace = await tx.doctora.updateMany({
        where: { ...where, numeroCelular: ficha.numeroCelular }, data: { idUsuario: usuario.idUsuario },
      });
      if (enlace.count !== 1) throw new FichaNoDisponible();
      return usuario;
    });

    return Response.json({
      mensaje: "Cuenta creada y vinculada a la doctora.",
      cuenta,
    }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof ClaveDemasiadoLarga) {
      return Response.json({ mensaje: "El nombre de usuario y el celular juntos superan los 72 bytes. Revisa la cuenta." }, { status: 400 });
    }
    if (e instanceof CelularInvalido) {
      return Response.json({ mensaje: "El celular registrado tiene un formato inválido. Edita la ficha, guarda el número y vuelve a intentarlo." }, { status: 400 });
    }
    if (e instanceof FichaNoDisponible || e.code === "P2002") {
      return Response.json({ mensaje: "La ficha o el usuario ya no están disponibles. Actualiza la lista." }, { status: 409 });
    }
    return Response.json({ mensaje: "No se pudo gestionar el acceso." }, { status: 500 });
  }
}
