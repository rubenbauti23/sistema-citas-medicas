import { convertirFecha, obtenerFechaTexto } from "./validaciones-citas.js";

export function relojBolivia(ahora = new Date()) {
  const formato = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/La_Paz", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const { year, month, day, hour, minute } = Object.fromEntries(
    formato.formatToParts(ahora).map(({ type, value }) => [type, value])
  );
  return { hoy: `${year}-${month}-${day}`, hora: `${hour}:${minute}` };
}

// Las columnas de PostgreSQL son DATE y TIME sin huso. Nunca se convierten
// a la zona del teléfono para mostrar el día u hora de una cita.
export function sumarDias(fecha, cantidad) {
  const dia = convertirFecha(fecha);
  dia.setUTCDate(dia.getUTCDate() + cantidad);
  return obtenerFechaTexto(dia);
}

export function semanaDe(fecha) {
  const indice = (convertirFecha(fecha).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => sumarDias(fecha, i - indice));
}

export function fechaLegible(fecha, opciones = { weekday: "long", day: "numeric", month: "long" }) {
  const texto = convertirFecha(fecha).toLocaleDateString("es-BO", { ...opciones, timeZone: "UTC" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
