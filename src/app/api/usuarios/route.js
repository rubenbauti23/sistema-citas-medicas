import { errorCampo, validarFicha } from "@/lib/validar";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verificarAcceso } from "@/lib/dal";

export const runtime = "nodejs";

// GET: listar usuarios.
export async function GET() {
  try {
    const acceso = await verificarAcceso(["ADMINISTRADOR"]);

    if (acceso.error) return acceso.error;

    const usuarios = await prisma.usuario.findMany({
      select: {
        idUsuario: true,
        nombre: true,
        usuario: true,
        rol: true,
        estado: true,
      },
      orderBy: {
        idUsuario: "desc",
      },
    });

    const doctorasDisponibles = await prisma.doctora.findMany({
      where: { estado: "ACTIVO", idUsuario: null },
      select: { idDoctora: true, nombre: true, paterno: true, materno: true },
      orderBy: [{ paterno: "asc" }, { nombre: "asc" }],
    });
    return NextResponse.json({ usuarios, doctorasDisponibles }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Error al listar usuarios:", error);

    return NextResponse.json(
      { mensaje: "No se pudieron obtener los usuarios." },
      { status: 500 }
    );
  }
}

class Conflicto extends Error {}

// POST: registrar un usuario.
export async function POST(request) {
  try {
    const acceso = await verificarAcceso(["ADMINISTRADOR"]);

    if (acceso.error) return acceso.error;

    const datos = await request.json().catch(() => null);
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      return NextResponse.json({ mensaje: "Los datos enviados no son válidos." }, { status: 400 });
    }

    const { password, rol } = datos;
    const esDoctora = rol === "DOCTORA";
    const vincular = esDoctora && datos.idDoctora !== undefined;
    const mensaje = errorCampo("rol", rol) || errorCampo("usuario", datos.usuario) ||
      errorCampo("password", password) || (!esDoctora && errorCampo("nombre", datos.nombre, 100));
    if (mensaje) return NextResponse.json({ mensaje }, { status: 400 });
    const usuario = datos.usuario.trim().toLowerCase();
    const nombre = esDoctora ? null : datos.nombre.trim();

    const idDoctora = datos.idDoctora;
    if (vincular && (!Number.isInteger(idDoctora) || idDoctora < 1 || idDoctora > 2147483647)) {
      return NextResponse.json({ mensaje: "Selecciona una doctora válida." }, { status: 400 });
    }

    let ficha = null;
    if (esDoctora && !vincular) {
      const validacion = validarFicha(datos, true);
      if (validacion.mensaje) return NextResponse.json({ mensaje: validacion.mensaje }, { status: 400 });
      ficha = validacion.data;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const nuevoUsuario = await prisma.$transaction(async tx => {
      const ocupado = await tx.usuario.findFirst({
        where: { usuario: { equals: usuario.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } },
        select: { idUsuario: true },
      });
      if (ocupado) throw new Conflicto("Ese nombre de usuario ya está registrado.");

      // El servidor obtiene el nombre de la ficha al vincular un registro previo.
      if (vincular) {
        ficha = await tx.doctora.findFirst({
          where: { idDoctora, estado: "ACTIVO", idUsuario: null },
          select: { nombre: true, paterno: true },
        });
        if (!ficha) throw new Conflicto("La doctora ya tiene cuenta o está inactiva. Actualiza la lista.");
      } else if (ficha) {
        const repetida = await tx.doctora.findFirst({
          where: ficha, select: { idDoctora: true },
        });
        if (repetida) throw new Conflicto("Ya existe una doctora con estos datos. Revisa su cuenta o selecciona su ficha.");
      }

      const cuenta = await tx.usuario.create({
        data: {
          nombre: ficha ? [ficha.nombre, ficha.paterno].join(" ").slice(0, 100) : nombre,
          usuario, passwordHash, rol, estado: "ACTIVO", requiereCambio: esDoctora,
        },
        select: { idUsuario: true, nombre: true, usuario: true, rol: true, estado: true },
      });

      if (vincular) {
        const enlace = await tx.doctora.updateMany({
          where: { idDoctora, estado: "ACTIVO", idUsuario: null },
          data: { idUsuario: cuenta.idUsuario },
        });
        if (enlace.count !== 1) throw new Conflicto("La ficha cambió. Actualiza la lista.");
      } else if (ficha) {
        await tx.doctora.create({ data: { ...ficha, idUsuario: cuenta.idUsuario, estado: "ACTIVO" } });
      }
      return cuenta;
    });

    return NextResponse.json(
      {
        mensaje: esDoctora ? "Cuenta de doctora creada y vinculada." : "Usuario registrado correctamente.",
        usuario: nuevoUsuario,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Conflicto) {
      return NextResponse.json({ mensaje: error.message }, { status: 409 });
    }
    if (error.code === "P2002") {
      return NextResponse.json(
        { mensaje: "Ese nombre de usuario ya está registrado." },
        { status: 409 }
      );
    }

    console.error("Error al registrar usuario:", error);

    return NextResponse.json(
      { mensaje: "No se pudo registrar el usuario." },
      { status: 500 }
    );
  }
}
