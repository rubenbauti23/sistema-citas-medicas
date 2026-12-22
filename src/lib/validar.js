import { convertirFecha, convertirHora } from "./validaciones-citas.js";

export function identificador(valor) {
  if (typeof valor === "string" && /^[1-9]\d*$/.test(valor)) valor = Number(valor);
  return Number.isInteger(valor) && valor > 0 && valor <= 2147483647 ? valor : null;
}

export function claveValida(valor) {
  return typeof valor === "string" && Array.from(valor.trim()).length >= 8 &&
    new TextEncoder().encode(valor).length <= 72;
}

export function celularValido(valor) {
  if (typeof valor !== "string") return false;
  // Las fichas antiguas pueden incluir prefijos entre paréntesis,
  // espacios de no separación o guiones tipográficos.
  const texto = valor.trim().replace(/[\p{Zs}]/gu, " ").replace(/[‐‑–]/g, "-");
  if (texto.length > 20) return false;
  const numero = texto.replace(/^\(\+(\d{1,3})\)/, "+$1")
    .replace(/^(\+?\d{1,3}[ -]?)?\((\d{1,4})\)/, "$1$2");
  if (!/^\+?\d+(?:[ .-]+\d+)*$/.test(numero)) return false;
  const digitos = numero.replace(/\D/g, "");
  if (numero.startsWith("+591")) return digitos.length === 11;
  return digitos.length >= 7 && digitos.length <= 15;
}

// Las mismas reglas se ejecutan en los controles y en las rutas que escriben datos.
export function errorCampo(campo, valor, maximo = 50) {
  const texto = typeof valor === "string" ? valor.trim() : "";
  switch (campo) {
    case "nombre":
    case "paterno":
    case "materno":
      if (!texto || texto.length > maximo) return "Completa el campo con hasta " + maximo + " caracteres.";
      if (!/^\p{L}[\p{L}\p{M}]*(?:[ .’'‐‑-]+\p{L}[\p{L}\p{M}]*)*\.?$/u.test(texto)) {
        return "Usa letras, sin números ni símbolos. Se admiten tildes, guiones y apóstrofes.";
      }
      break;
    case "numeroCelular":
      if (!celularValido(valor)) return "Revisa el celular. Ejemplos válidos: 70123456 y +591 70123456.";
      break;
    case "usuario":
      if (texto.toLowerCase().length > 50 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N}._@+-]*$/u.test(texto)) {
        return "Empieza con una letra o número. Usa hasta 50 caracteres sin espacios, con punto, @, + o guion.";
      }
      break;
    case "password":
      if (!claveValida(valor)) return "Usa al menos 8 caracteres sin contar espacios en los extremos y hasta 72 bytes.";
      break;
    case "fecha":
      if (!convertirFecha(valor)) return "Elige una fecha válida.";
      break;
    case "hora":
      if (!convertirHora(valor)) return "Elige una hora válida.";
      break;
    case "motivo":
      if (!texto || texto.includes("\0")) return "Escribe el motivo de la consulta.";
      break;
    case "idPaciente":
      if (!identificador(valor)) return "Selecciona un paciente.";
      break;
    case "ficha":
      if (valor === "nueva") break;
      if (!identificador(valor)) return "Selecciona una ficha o registra una nueva.";
      break;
    case "idDoctora":
      if (!identificador(valor)) return "Selecciona una doctora.";
      break;
    case "rol":
      if (!["ADMINISTRADOR", "SECRETARIA", "DOCTORA"].includes(valor)) return "Elige un rol válido.";
      break;
  }
  return "";
}

export function validarFicha(datos, doctora, parcial = false) {
  const campos = ["nombre", "paterno", "materno"];
  if (doctora) campos.push("numeroCelular");
  const data = {};
  for (const campo of campos) {
    if (parcial && !Object.hasOwn(datos, campo)) continue;
    const mensaje = errorCampo(campo, datos[campo]);
    if (mensaje) return { mensaje };
    data[campo] = datos[campo].trim();
  }
  if (doctora && data.nombre && data.paterno && data.nombre.length + data.paterno.length + 1 > 100) {
    return { mensaje: "El nombre y el apellido paterno juntos no pueden superar los 100 caracteres." };
  }
  return { data };
}
