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
    const idPaciente = identificador(parametros.idPaciente);

    if (!idPaciente) {
      return NextResponse.json(
        { mensaje: "El identificador del paciente no es válido." },
        { status: 400 }
      );
    }

    const pacienteExistente = await prisma.paciente.findUnique({
      where: { idPaciente },
    });

    if (!pacienteExistente) {
      return NextResponse.json(
        { mensaje: "El paciente no existe." },
        { status: 404 }
      );
    }

    const datos = await request.json().catch(() => null);
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      return NextResponse.json({ mensaje: "Los datos enviados no son válidos." }, { status: 400 });
    }

    const { data, mensaje } = validarFicha(datos, false, true);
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

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { mensaje: "No se recibieron datos para actualizar." },
        { status: 400 }
      );
    }

    const pacienteActualizado = await prisma.paciente.update({
      where: { idPaciente },
      data,
    });

    return NextResponse.json({
      mensaje: "Paciente actualizado correctamente.",
      paciente: pacienteActualizado,
    });
  } catch (error) {
    console.error("Error al actualizar paciente:", error);

    return NextResponse.json(
      { mensaje: "No se pudo actualizar el paciente." },
      { status: 500 }
    );
  }
}
