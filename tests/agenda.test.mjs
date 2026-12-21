import test from "node:test";
import assert from "node:assert/strict";
import { relojBolivia, semanaDe, sumarDias, fechaLegible } from "../src/lib/fechas-agenda.js";
import { convertirFecha, convertirHora, obtenerHoraTexto } from "../src/lib/validaciones-citas.js";

test("la agenda cambia de día a medianoche en La Paz", () => {
  assert.deepEqual(relojBolivia(new Date("2027-01-01T03:59:59Z")), { hoy: "2026-12-31", hora: "23:59" });
  assert.deepEqual(relojBolivia(new Date("2027-01-01T04:00:00Z")), { hoy: "2027-01-01", hora: "00:00" });
});

test("cada semana va de lunes a domingo, incluso al cambiar de año", () => {
  const dias = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  for (const dia of dias) assert.deepEqual(semanaDe(dia), dias);
});

test("respeta el día de la cita sin desplazamiento de zona horaria", () => {
  assert.equal(sumarDias("2024-03-01", -1), "2024-02-29");
  assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  assert.match(fechaLegible("2026-12-21"), /Lunes.*21.*diciembre/);
  assert.equal(obtenerHoraTexto(convertirHora("00:05")), "00:05");
  assert.equal(obtenerHoraTexto(convertirHora("19:15")), "19:15");
});

test("rechaza fechas imposibles y horarios fuera de rango", () => {
  for (const valor of ["2026-02-29", "2026-06-31", "2026-2-1", null]) assert.equal(convertirFecha(valor), null);
  for (const valor of ["24:00", "12:60", "10:10:30", null]) assert.equal(convertirHora(valor), null);
});
