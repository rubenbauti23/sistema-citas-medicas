import { validarFicha } from "@/lib/validar";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verificarAcceso } from "@/lib/dal";

export const runtime = "nodejs";

// GET: obtener pacientes.
export async function GET() {
  try {
    const acceso = await verificarAcceso();

    if (acceso.error) return acceso.error;

    const pacientes = await prisma.paciente.findMany({
      orderBy: {
        idPaciente: "desc",
      },
    });

    return NextResponse.json({ pacientes });
  } catch (error) {
    console.error("Error al obtener pacientes:", error);

    return NextResponse.json(
      { mensaje: "No se pudieron obtener los pacientes." },
      { status: 500 }
    );
  }
}

// POST: registrar paciente.
export async function POST(request) {
  try {
    const acceso = await verificarAcceso();

    if (acceso.error) return acceso.error;

    const datos = await request.json().catch(() => null);
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
      return NextResponse.json({ mensaje: "Los datos enviados no son válidos." }, { status: 400 });
    }

    const { data, mensaje } = validarFicha(datos, false);
    if (mensaje) return NextResponse.json({ mensaje }, { status: 400 });

    const nuevoPaciente = await prisma.paciente.create({
      data: {
        ...data,
        estado: "ACTIVO",
      },
    });

    return NextResponse.json(
      {
        mensaje: "Paciente registrado correctamente.",
        paciente: nuevoPaciente,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error al registrar paciente:", error);

    return NextResponse.json(
      { mensaje: "No se pudo registrar el paciente." },
      { status: 500 }
    );
  }
}
