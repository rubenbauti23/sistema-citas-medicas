
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verificarAcceso } from "@/lib/dal";
import { crearCuentaDoctora } from "@/lib/cuentas-doctoras";

export const runtime = "nodejs";

// GET: listar doctoras con sus cuentas asociadas.
export async function GET() {
  try {
    const acceso = await verificarAcceso();

    if (acceso.error) return acceso.error;

    const doctoras = await prisma.doctora.findMany({
      include: {
        Usuario: {
          select: {
            idUsuario: true,
            nombre: true,
            usuario: true,
            rol: true,
            requiereCambio: true,
            estado: true,
          },
        },
      },
      orderBy: {
        idDoctora: "desc",
      },
    });

    return NextResponse.json({ doctoras });
  } catch (error) {
    console.error("Error al obtener doctoras:", error);

    return NextResponse.json(
      { mensaje: "No se pudieron obtener las doctoras." },
      { status: 500 }
    );
  }
}

// POST: registrar doctora y crear su cuenta automáticamente.
export async function POST(request) {
  try {
    const acceso = await verificarAcceso();

    if (acceso.error) return acceso.error;

    const datos = (await request.json().catch(() => null)) ?? {};

    const nombre =
      typeof datos.nombre === "string"
        ? datos.nombre.trim()
        : "";

    const paterno =
      typeof datos.paterno === "string"
        ? datos.paterno.trim()
        : "";

    const materno =
      typeof datos.materno === "string"
        ? datos.materno.trim()
        : "";

    const numeroCelular =
      typeof datos.numeroCelular === "string"
        ? datos.numeroCelular.trim()
        : "";

    const nombreCompleto = `${nombre} ${paterno}`;

    // Validar información recibida.
    if (
      !nombre ||
      !paterno ||
      !materno ||
      !numeroCelular ||
      nombre.length > 50 ||
      paterno.length > 50 ||
      materno.length > 50 ||
      numeroCelular.length > 20 ||
      nombreCompleto.length > 100
    ) {
      return NextResponse.json(
        {
          mensaje:
            "Completa todos los campos. Los nombres y apellidos admiten hasta 50 caracteres, el celular hasta 20 y el nombre completo de la cuenta hasta 100.",
        },
        { status: 400 }
      );
    }

    // Validar que existan al menos tres dígitos en el celular.
    const digitosCelular = numeroCelular.replace(/\D/g, "");

    if (digitosCelular.length < 3) {
      return NextResponse.json(
        {
          mensaje:
            "El número de celular debe contener al menos tres dígitos.",
        },
        { status: 400 }
      );
    }

    const ficha = { nombre, paterno, materno, numeroCelular };
    const resultado = await prisma.$transaction(async tx => {
      const repetida = await tx.doctora.findFirst({
        where: ficha, select: { idDoctora: true },
      });
      if (repetida) return null;
      const usuario = await crearCuentaDoctora(tx, ficha);
      const doctora = await tx.doctora.create({
        data: { ...ficha, estado: "ACTIVO", idUsuario: usuario.idUsuario },
      });
      return { doctora, usuario };
    });

    if (!resultado) {
      return NextResponse.json({
        mensaje: "Ya existe una doctora con estos datos. Revisa su ficha antes de crear otra.",
      }, { status: 409 });
    }

    return NextResponse.json(
      {
        mensaje:
          "Doctora y cuenta de acceso registradas correctamente.",
        doctora: resultado.doctora,
        cuenta: resultado.usuario,
      },
      { status: 201, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    if (error.code === "P2002") {
      return NextResponse.json({ mensaje: "Se creó otra cuenta al mismo tiempo. Actualiza la lista e intenta de nuevo." }, { status: 409 });
    }
    return NextResponse.json({ mensaje: "No se pudo registrar la doctora y su cuenta." }, { status: 500 });
  }
}
