export function tieneAcceso(usuario) {
  if (usuario?.estado !== "ACTIVO") return false;
  if (usuario.rol === "DOCTORA") return usuario.Doctora?.estado === "ACTIVO";
  return ["ADMINISTRADOR", "SECRETARIA"].includes(usuario.rol) && !usuario.Doctora;
}

export function destino(usuario) {
  if (usuario.rol !== "DOCTORA") return "/dashboard";
  return usuario.requiereCambio ? "/cambiar-clave" : "/mi-agenda";
}

export function permiteAccion(usuario, roles, permitirCambio = false) {
  return tieneAcceso(usuario) && roles.includes(usuario.rol) &&
    (usuario.rol !== "DOCTORA" || !usuario.requiereCambio || permitirCambio);
}
