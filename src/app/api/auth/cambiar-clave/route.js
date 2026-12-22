import { claveValida } from "@/lib/validar";
import bcrypt from "bcryptjs";
import { verificarAcceso } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { crearSesion } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { usuario, error } = await verificarAcceso(["DOCTORA", "SECRETARIA", "ADMINISTRADOR"], true);
    if (error) return error;
    const { actual, nueva } = (await request.json().catch(() => null)) || {};
    if (typeof actual !== "string" || !actual || Buffer.byteLength(actual) > 72 ||
        !claveValida(nueva)) {
      return Response.json({ mensaje: "Revisa la contraseña actual. La nueva debe tener al menos 8 caracteres y hasta 72 bytes." }, { status: 400 });
    }
    const where = { idUsuario: usuario.idUsuario, versionSesion: usuario.versionSesion, rol: usuario.rol, estado: "ACTIVO" };
    const cuenta = await prisma.usuario.findUnique({ where, select: { passwordHash: true } });
    if (!cuenta || !(await bcrypt.compare(actual, cuenta.passwordHash))) {
      return Response.json({ mensaje: "La contraseña actual es incorrecta." }, { status: 400 });
    }
    if (actual === nueva) {
      return Response.json({ mensaje: "Elige una contraseña diferente de la actual." }, { status: 400 });
    }
    // La versión evita sobrescribir un restablecimiento simultáneo.
    const cambio = await prisma.usuario.updateMany({
      where, data: { passwordHash: await bcrypt.hash(nueva, 12), requiereCambio: false, versionSesion: { increment: 1 } },
    });
    if (cambio.count !== 1) return Response.json({ mensaje: "Vuelve a iniciar sesión." }, { status: 401 });
    await crearSesion(usuario.idUsuario, usuario.versionSesion + 1);
    return Response.json({ mensaje: "Contraseña actualizada." });
  } catch {
    return Response.json({ mensaje: "No se pudo actualizar la contraseña." }, { status: 500 });
  }
}
