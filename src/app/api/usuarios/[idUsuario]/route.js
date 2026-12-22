import { errorCampo, identificador } from "@/lib/validar";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verificarAcceso } from "@/lib/dal";

export const runtime = "nodejs";

// PATCH: editar los datos de un usuario.
export async function PATCH(request, context) {
  try {
    const acceso = await verificarAcceso(["ADMINISTRADOR"]);

    if (acceso.error) return acceso.error;

    // En Next.js actual, params es una promesa.
    const parametros = await context.params;
    const idUsuario = identificador(parametros.idUsuario);

    if (!idUsuario) {
      return NextResponse.json(
        { mensaje: "El identificador del usuario no es válido." },
        { status: 400 }
      );
    }

    const usuarioExistente = await prisma.usuario.findUnique({
      where: { idUsuario },
    });

    if (!usuarioExistente) {
      return NextResponse.json(
        { mensaje: "El usuario que intentas modificar no existe." },
        { status: 404 }
      );
    }

    const datos = await request.json().catch(() => null);
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      return NextResponse.json({ mensaje: "Los datos enviados no son válidos." }, { status: 400 });
    }
    const data = {};

    for (const campo of ["nombre", "usuario"]) {
      if (!Object.hasOwn(datos, campo)) continue;
      const mensaje = errorCampo(campo, datos[campo], 100);
      if (mensaje) return NextResponse.json({ mensaje }, { status: 400 });
      data[campo] = datos[campo].trim();
    }
    if (data.usuario) data.usuario = data.usuario.toLowerCase();

    // Rol.
    if (Object.hasOwn(datos, "rol")) {
      if (!["ADMINISTRADOR", "SECRETARIA", "DOCTORA"].includes(datos.rol)) {
        return NextResponse.json(
          { mensaje: "El rol seleccionado no es válido." },
          { status: 400 }
        );
      }

      if (datos.rol !== usuarioExistente.rol &&
          [datos.rol, usuarioExistente.rol].includes("DOCTORA")) {
        return NextResponse.json({ mensaje: "Las cuentas médicas se gestionan desde Doctoras." }, { status: 400 });
      }
      data.rol = datos.rol;
    }

    // Estado.
    if (Object.hasOwn(datos, "estado")) {
      if (!["ACTIVO", "INACTIVO"].includes(datos.estado)) {
        return NextResponse.json(
          { mensaje: "El estado seleccionado no es válido." },
          { status: 400 }
        );
      }

      data.estado = datos.estado;
    }

    // Contraseña opcional.
    if (Object.hasOwn(datos, "password")) {
      const password = datos.password;

      const mensaje = errorCampo("password", password);
      if (mensaje) return NextResponse.json({ mensaje }, { status: 400 });

      data.passwordHash = await bcrypt.hash(password, 12);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { mensaje: "No se recibieron datos para actualizar." },
        { status: 400 }
      );
    }

    // Evitar que el administrador cierre su propio acceso administrativo.
    const esMiCuenta = idUsuario === acceso.usuario.idUsuario;
    const nuevoRol = data.rol ?? usuarioExistente.rol;
    const nuevoEstado = data.estado ?? usuarioExistente.estado;

    if (
      esMiCuenta &&
      (nuevoRol !== "ADMINISTRADOR" || nuevoEstado !== "ACTIVO")
    ) {
      return NextResponse.json(
        { mensaje: "No puedes quitarte tu propio rol de administrador ni desactivar tu cuenta." },
        { status: 400 }
      );
    }

    // No permitir que el sistema se quede sin administradores activos.
    const dejaDeSerAdminActivo =
      usuarioExistente.rol === "ADMINISTRADOR" &&
      usuarioExistente.estado === "ACTIVO" &&
      (nuevoRol !== "ADMINISTRADOR" || nuevoEstado !== "ACTIVO");

    if (dejaDeSerAdminActivo) {
      const otrosAdministradores = await prisma.usuario.count({
        where: {
          rol: "ADMINISTRADOR",
          estado: "ACTIVO",
          NOT: { idUsuario },
        },
      });

      if (otrosAdministradores === 0) {
        return NextResponse.json(
          { mensaje: "No puedes desactivar o cambiar el rol del último administrador activo." },
          { status: 400 }
        );
      }
    }

    if (data.passwordHash && usuarioExistente.rol === "DOCTORA") data.requiereCambio = true;
    if (data.passwordHash || nuevoRol !== usuarioExistente.rol || nuevoEstado !== usuarioExistente.estado) {
      data.versionSesion = { increment: 1 };
    }

    const usuarioActualizado = await prisma.usuario.update({
      where: { idUsuario },
      data,
      select: {
        idUsuario: true,
        nombre: true,
        usuario: true,
        rol: true,
        estado: true,
      },
    });

    return NextResponse.json({
      mensaje: "Usuario actualizado correctamente.",
      usuario: usuarioActualizado,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { mensaje: "Ese nombre de usuario ya está registrado." },
        { status: 409 }
      );
    }

    console.error("Error al actualizar usuario:", error);

    return NextResponse.json(
      { mensaje: "No se pudo actualizar el usuario." },
      { status: 500 }
    );
  }
}
