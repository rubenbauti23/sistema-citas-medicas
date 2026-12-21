
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual } from "@/lib/dal";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  try {
    // Verificar sesión.
    const usuario = await obtenerUsuarioActual();

    if (!usuario) {
      return NextResponse.json(
        { mensaje: "Debes iniciar sesión." },
        { status: 401 }
      );
    }

    // Restringir acceso a secretaria y administrador.
    if (!["ADMINISTRADOR", "SECRETARIA"].includes(usuario.rol)) {
      return NextResponse.json(
        {
          mensaje:
            "No tienes permisos para modificar los datos de las doctoras.",
        },
        { status: 403 }
      );
    }

    // Obtener identificador.
    const parametros = await context.params;
    const idDoctora = Number(parametros.idDoctora);

    if (!Number.isInteger(idDoctora) || idDoctora <= 0) {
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

    const datos = await request.json();

    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      return NextResponse.json(
        { mensaje: "Los datos enviados no son válidos." },
        { status: 400 }
      );
    }

    const data = {};

    // Validar nombre.
    if (Object.hasOwn(datos, "nombre")) {
      const nombre =
        typeof datos.nombre === "string" ? datos.nombre.trim() : "";

      if (!nombre || nombre.length > 50) {
        return NextResponse.json(
          {
            mensaje:
              "El nombre es obligatorio y admite hasta 50 caracteres.",
          },
          { status: 400 }
        );
      }

      data.nombre = nombre;
    }

    // Validar apellido paterno.
    if (Object.hasOwn(datos, "paterno")) {
      const paterno =
        typeof datos.paterno === "string" ? datos.paterno.trim() : "";

      if (!paterno || paterno.length > 50) {
        return NextResponse.json(
          {
            mensaje:
              "El apellido paterno es obligatorio y admite hasta 50 caracteres.",
          },
          { status: 400 }
        );
      }

      data.paterno = paterno;
    }

    // Validar apellido materno.
    if (Object.hasOwn(datos, "materno")) {
      const materno =
        typeof datos.materno === "string" ? datos.materno.trim() : "";

      if (!materno || materno.length > 50) {
        return NextResponse.json(
          {
            mensaje:
              "El apellido materno es obligatorio y admite hasta 50 caracteres.",
          },
          { status: 400 }
        );
      }

      data.materno = materno;
    }

    // Validar celular.
    if (Object.hasOwn(datos, "numeroCelular")) {
      const numeroCelular =
        typeof datos.numeroCelular === "string"
          ? datos.numeroCelular.trim()
          : "";

      if (
        !numeroCelular ||
        numeroCelular.length > 20 ||
        numeroCelular.replace(/\D/g, "").length < 3
      ) {
        return NextResponse.json(
          {
            mensaje:
              "El número celular debe contener al menos tres dígitos y admitir hasta 20 caracteres.",
          },
          { status: 400 }
        );
      }

      data.numeroCelular = numeroCelular;
    }

    // Validar estado.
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
        }

        if (Object.keys(datosUsuario).length > 0) {
          await tx.usuario.update({
            where: {
              idUsuario: doctoraExistente.idUsuario,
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
