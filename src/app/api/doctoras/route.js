
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual } from "@/lib/dal";
import { hash } from "bcryptjs";

export const runtime = "nodejs";

// Verificar que exista una sesión.
async function verificarAcceso() {
  const usuario = await obtenerUsuarioActual();

  if (!usuario) {
    return {
      autorizado: false,
      respuesta: NextResponse.json(
        { mensaje: "Debes iniciar sesión." },
        { status: 401 }
      ),
    };
  }

  return { autorizado: true, usuario };
}

// Normalizar texto: eliminar tildes y caracteres especiales.
function normalizarTexto(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "");
}

// Generar usuario base:
// Inicial del primer nombre + apellido paterno.
function generarBaseUsuario(nombre, paterno) {
  const primerNombre = nombre.trim().split(/\s+/)[0];

  const inicial = normalizarTexto(primerNombre)
    .charAt(0)
    .toUpperCase();

  const apellido = normalizarTexto(paterno).toLowerCase();

  return `${inicial}${apellido}`.slice(0, 50);
}

// Buscar un nombre de usuario que no esté registrado.
async function generarUsuarioUnico(tx, nombre, paterno) {
  const base = generarBaseUsuario(nombre, paterno);

  let usuario = base;
  let contador = 1;

  while (
    await tx.usuario.findUnique({
      where: { usuario },
      select: { idUsuario: true },
    })
  ) {
    const sufijo = String(contador);

    usuario = `${base.slice(0, 50 - sufijo.length)}${sufijo}`;

    contador++;
  }

  return usuario;
}

// Generar contraseña temporal:
// Apellido paterno + primeros tres dígitos del celular.
function generarContrasenaInicial(paterno, numeroCelular) {
  const apellido = normalizarTexto(paterno).toLowerCase();

  const primerosDigitos = numeroCelular
    .replace(/\D/g, "")
    .slice(0, 3);

  return `${apellido}${primerosDigitos}`;
}

// GET: listar doctoras con sus cuentas asociadas.
export async function GET() {
  try {
    const acceso = await verificarAcceso();

    if (!acceso.autorizado) {
      return acceso.respuesta;
    }

    const doctoras = await prisma.doctora.findMany({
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

    if (!acceso.autorizado) {
      return acceso.respuesta;
    }

    const datos = await request.json();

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

    // Generar credenciales temporales.
    const contrasenaTemporal = generarContrasenaInicial(
      paterno,
      numeroCelular
    );

    const passwordHash = await hash(contrasenaTemporal, 12);

    // Crear usuario y doctora dentro de una transacción.
    const resultado = await prisma.$transaction(async (tx) => {
      const nombreUsuario = await generarUsuarioUnico(
        tx,
        nombre,
        paterno
      );

      // Crear cuenta de acceso.
      const nuevoUsuario = await tx.usuario.create({
        data: {
          nombre: nombreCompleto,
          usuario: nombreUsuario,
          passwordHash,
          rol: "DOCTORA",
          estado: "ACTIVO",
        },
      });

      // Crear registro de doctora vinculado a su cuenta.
      const nuevaDoctora = await tx.doctora.create({
        data: {
          nombre,
          paterno,
          materno,
          numeroCelular,
          estado: "ACTIVO",
          idUsuario: nuevoUsuario.idUsuario,
        },
      });

      return {
        doctora: nuevaDoctora,
        usuario: {
          idUsuario: nuevoUsuario.idUsuario,
          nombre: nuevoUsuario.nombre,
          usuario: nuevoUsuario.usuario,
          rol: nuevoUsuario.rol,
          estado: nuevoUsuario.estado,
        },
      };
    });

    // Devolver credenciales para mostrarlas una sola vez.
    return NextResponse.json(
      {
        mensaje:
          "Doctora y cuenta de acceso registradas correctamente.",
        doctora: resultado.doctora,
        cuenta: {
          ...resultado.usuario,
          contrasenaTemporal,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error al registrar doctora y usuario:",
      error
    );

    return NextResponse.json(
      {
        mensaje:
          "No se pudo registrar la doctora y su cuenta.",
      },
      { status: 500 }
    );
  }
}
