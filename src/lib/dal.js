import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerSesion } from "@/lib/session";

export const vinculoDoctora = {
  select: { idDoctora: true, nombre: true, paterno: true, materno: true, numeroCelular: true, estado: true },
};

export function tieneAcceso(usuario) {
  if (usuario?.estado !== "ACTIVO") return false;
  if (usuario.rol === "DOCTORA") return usuario.Doctora?.estado === "ACTIVO";
  return ["ADMINISTRADOR", "SECRETARIA"].includes(usuario.rol) && !usuario.Doctora;
}

export function destino(usuario) {
  if (usuario.rol !== "DOCTORA") return "/dashboard";
  return usuario.requiereCambio ? "/cambiar-clave" : "/mi-agenda";
}

// Memoización limitada al render actual. Los permisos se comprueban en cada petición.
export const obtenerUsuarioActual = cache(async () => {
  const sesion = await obtenerSesion();
  if (!sesion) return null;
  const usuario = await prisma.usuario.findUnique({
    where: { idUsuario: sesion.idUsuario, versionSesion: sesion.versionSesion },
    select: {
      idUsuario: true, nombre: true, usuario: true, rol: true, estado: true,
      requiereCambio: true, versionSesion: true, Doctora: vinculoDoctora,
    },
  });
  return tieneAcceso(usuario) ? usuario : null;
});

export async function exigirUsuario() {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect("/login");
  return usuario;
}

export async function exigirPersonal() {
  const usuario = await exigirUsuario();
  if (usuario.rol === "DOCTORA") redirect(destino(usuario));
  return usuario;
}

export async function exigirAdministrador() {
  const usuario = await exigirPersonal();
  if (usuario.rol !== "ADMINISTRADOR") redirect("/dashboard");
  return usuario;
}

export async function exigirDoctora({ permitirCambio = false } = {}) {
  const usuario = await exigirUsuario();
  if (usuario.rol !== "DOCTORA") redirect("/dashboard");
  if (!permitirCambio && usuario.requiereCambio) redirect("/cambiar-clave");
  return usuario;
}

// En la API se devuelven errores JSON en lugar de redirecciones al login.
export async function verificarAcceso(roles = ["ADMINISTRADOR", "SECRETARIA"], permitirCambio = false) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) {
    return { error: Response.json({ mensaje: "Debes iniciar sesión." }, { status: 401 }) };
  }
  if (!roles.includes(usuario.rol) || (usuario.rol === "DOCTORA" && usuario.requiereCambio && !permitirCambio)) {
    return { error: Response.json({ mensaje: "Acceso restringido." }, { status: 403 }) };
  }
  return { usuario };
}
