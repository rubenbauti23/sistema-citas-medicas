import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { crearSesion } from "@/lib/session";
import { destino, tieneAcceso, vinculoDoctora } from "@/lib/dal";

export const runtime = "nodejs";

function denegar() {
  return Response.json({ mensaje: "Usuario o contraseña incorrectos." }, { status: 401 });
}

export async function POST(request) {
  try {
    const datos = await request.json().catch(() => null);
    const nombre = typeof datos?.usuario === "string" ? datos.usuario.trim() : "";
    const password = datos?.password;
    if (!nombre || nombre.length > 50 || typeof password !== "string" ||
        !password || Buffer.byteLength(password, "utf8") > 72) return denegar();

    // Compatibilidad con usuarios antiguos (inicial mayúscula). Si hay dos cuentas
    // que solo difieren en el uso de mayúsculas se requiere el nombre exacto.
    // El modo insensible de PostgreSQL usa ILIKE. Escapar sus comodines para
    // comparar el nombre literalmente, incluso si contiene guiones bajos.
    const literal = nombre.replace(/[\\%_]/g, "\\$&");
    const coincidencias = await prisma.usuario.findMany({
      where: { usuario: { equals: literal, mode: "insensitive" } },
      include: { Doctora: vinculoDoctora },
    });
    const usuario = coincidencias.find((u) => u.usuario === nombre) ||
      (coincidencias.length === 1 ? coincidencias[0] : null);
    if (!tieneAcceso(usuario) || usuario.usuario.toLowerCase() !== nombre.toLowerCase() ||
        !(await bcrypt.compare(password, usuario.passwordHash))) {
      return denegar();
    }

    await crearSesion(usuario.idUsuario, usuario.versionSesion);
    return Response.json({
      mensaje: "Inicio de sesión exitoso.",
      destino: destino(usuario),
      usuario: { idUsuario: usuario.idUsuario, nombre: usuario.nombre, usuario: usuario.usuario, rol: usuario.rol },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ mensaje: "Ocurrió un error al iniciar sesión." }, { status: 500 });
  }
}
