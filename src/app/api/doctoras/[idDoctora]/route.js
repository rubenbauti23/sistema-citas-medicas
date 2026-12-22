import { identificador, validarFicha } from "@/lib/validar";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verificarAcceso } from "@/lib/dal";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  try {
    const { error } = await verificarAcceso();
    if (error) return error;

    const parametros = await context.params;
    const idDoctora = identificador(parametros.idDoctora);

    if (!idDoctora) {
      return NextResponse.json(
        { mensaje: "El identificador de la doctora no es válido." },
        { status: 400 }
      );
    }

    // Buscar doctora existente.
    const doctoraExistente = await prisma.doctora.findUnique({
      where: { idDoctora },
    });

    if (!doctoraExistente) {
      return NextResponse.json(
        { mensaje: "La doctora no existe." },
        { status: 404 }
      );
    }

    const datos = await request.json().catch(() => null);
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      return NextResponse.json({ mensaje: "Los datos enviados no son válidos." }, { status: 400 });
    }

    const { data, mensaje } = validarFicha(datos, true, true);
    if (mensaje) return NextResponse.json({ mensaje }, { status: 400 });

    if (Object.hasOwn(datos, "estado")) {
      if (!["ACTIVO", "INACTIVO"].includes(datos.estado)) {
        return NextResponse.json(
          { mensaje: "El estado seleccionado no es válido." },
          { status: 400 }
        );
      }

      data.estado = datos.estado;
    }

    // Comprobar que existan cambios.
    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { mensaje: "No se recibieron datos para actualizar." },
        { status: 400 }
      );
    }

    // Calcular nombre completo actualizado.
    const nombreFinal = data.nombre ?? doctoraExistente.nombre;
    const paternoFinal = data.paterno ?? doctoraExistente.paterno;

    const nombreCompleto = `${nombreFinal} ${paternoFinal}`;

    if (nombreCompleto.length > 100) {
      return NextResponse.json(
        {
          mensaje:
            "El nombre completo de la cuenta no puede superar los 100 caracteres.",
        },
        { status: 400 }
      );
    }

    // Actualizar doctora y cuenta de forma atómica.
    await prisma.$transaction(async (tx) => {
      // Actualizar información de la doctora.
      await tx.doctora.update({
        where: { idDoctora },
        data,
      });

      // Sincronizar cuenta vinculada.
      if (doctoraExistente.idUsuario) {
        const datosUsuario = {};

        // Actualizar nombre visible.
        if (
          Object.hasOwn(datos, "nombre") ||
          Object.hasOwn(datos, "paterno")
        ) {
          datosUsuario.nombre = nombreCompleto;
        }

        // Sincronizar estado de la cuenta.
        if (Object.hasOwn(datos, "estado")) {
          datosUsuario.estado = datos.estado;
          datosUsuario.versionSesion = { increment: 1 };
        }

        if (Object.keys(datosUsuario).length > 0) {
          await tx.usuario.update({
            where: {
              idUsuario: doctoraExistente.idUsuario, rol: "DOCTORA",
            },
            data: datosUsuario,
          });
        }
      }
    });

    // Obtener información actualizada.
    const doctoraActualizada = await prisma.doctora.findUnique({
      where: { idDoctora },
      include: {
        Usuario: {
          select: {
            idUsuario: true,
            nombre: true,
            usuario: true,
            rol: true,
            estado: true,
          },
        },
      },
    });

    return NextResponse.json({
      mensaje: "Doctora y cuenta actualizadas correctamente.",
      doctora: doctoraActualizada,
    });
  } catch (error) {
    console.error("Error al actualizar doctora:", error);

    return NextResponse.json(
      { mensaje: "No se pudo actualizar la doctora." },
      { status: 500 }
    );
  }
}
