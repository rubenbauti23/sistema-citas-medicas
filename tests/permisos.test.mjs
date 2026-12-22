import test from "node:test";
import assert from "node:assert/strict";
import { tieneAcceso, destino, permiteAccion } from "../src/lib/permisos.js";

const doctora = { rol: "DOCTORA", estado: "ACTIVO", Doctora: { estado: "ACTIVO" }, requiereCambio: false };
const personal = ["ADMINISTRADOR", "SECRETARIA"];

test("rechaza sesiones sin cuenta, roles desconocidos y cuentas inactivas", () => {
  for (const u of [null, { estado: "ACTIVO", rol: "OTRO" }, { ...doctora, estado: "INACTIVO" }]) {
    assert.equal(tieneAcceso(u), false);
  }
});
test("la ficha debe existir y estar activa", () => {
  for (const Doctora of [null, { estado: "INACTIVO" }]) {
    assert.equal(tieneAcceso({ ...doctora, Doctora }), false);
  }
});
test("una clave temporal permite cambiarla pero bloquea la agenda", () => {
  const u = { ...doctora, requiereCambio: true };
  assert.equal(destino(u), "/cambiar-clave");
  assert.equal(permiteAccion(u, ["DOCTORA"]), false);
  assert.equal(permiteAccion(u, ["DOCTORA"], true), true);
});
test("una doctora puede consultar su agenda sin acceder a gestión", () => {
  assert.equal(destino(doctora), "/mi-agenda");
  assert.equal(permiteAccion(doctora, ["DOCTORA"]), true);
  assert.equal(permiteAccion(doctora, personal), false);
});
test("solo administración gestiona usuarios", () => {
  for (const rol of personal) {
    const u = { rol, estado: "ACTIVO" };
    assert.equal(destino(u), "/dashboard");
    assert.equal(permiteAccion(u, ["ADMINISTRADOR"]), rol === "ADMINISTRADOR");
    assert.equal(permiteAccion(u, ["DOCTORA"]), false);
    assert.equal(permiteAccion(u, personal), true);
    assert.equal(tieneAcceso({ ...u, Doctora: doctora.Doctora }), false);
  }
});
