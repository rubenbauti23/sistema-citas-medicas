import test from "node:test";
import assert from "node:assert/strict";
import { errorCampo, validarFicha, celularValido, claveValida, identificador } from "../src/lib/validar.js";

test("una ficha admite nombres compuestos, tildes y apóstrofes", () => {
  const ficha = { nombre: " María José ", paterno: "O’Neill", materno: "Pérez-León" };
  assert.equal(validarFicha(ficha, false).data.nombre, "María José");
  for (const nombre of ["  ", "1234", "Ana2", "a".repeat(51), null]) {
    assert.ok(validarFicha({ ...ficha, nombre }, false).mensaje);
  }
  assert.ok(validarFicha(ficha, true).mensaje);
  assert.ok(validarFicha({ ...ficha, numeroCelular: "+591 70123456" }, true).data);
});

test("una actualización parcial solo incluye campos editables", () => {
  assert.deepEqual(validarFicha({ nombre: " Inés ", idUsuario: 77 }, true, true).data, { nombre: "Inés" });
  assert.ok(validarFicha({ materno: " " }, false, true).mensaje);
  assert.ok(validarFicha({ numeroCelular: "300" }, true, true).mensaje);
  assert.equal(errorCampo("nombre", "A".repeat(100), 100), "");
});

test("el celular puede incluir prefijo, guiones y espacios", () => {
  for (const valor of ["70123456", "+591 70-123456", "+34 650 123 456"]) assert.ok(celularValido(valor));
  for (const valor of ["hola123", "+591 1234567", "71234567x", "123", true, "1".repeat(16)]) {
    assert.equal(celularValido(valor), false);
  }
});

test("los usuarios y las contraseñas nuevas respetan longitud y formato", () => {
  assert.ok(errorCampo("usuario", "a b"));
  assert.equal(errorCampo("usuario", "ana.pérez_1"), "");
  assert.ok(claveValida("12345678"));
  assert.ok(claveValida("á".repeat(36)));
  for (const clave of ["        ", "       a", "á".repeat(37), "a".repeat(73), "😀".repeat(4), {}]) {
    assert.ok(!claveValida(clave));
  }
});

test("la cita exige una fecha y una hora reales, motivo e identificadores enteros", () => {
  for (const valor of [true, [1], 1.2, "1e2", "0", 2147483648, {}]) assert.equal(identificador(valor), null);
  assert.equal(identificador("23"), 23);
  assert.equal(errorCampo("fecha", "2028-02-29"), "");
  assert.ok(errorCampo("fecha", "2027-02-29"));
  assert.ok(errorCampo("hora", "24:01"));
  assert.ok(errorCampo("motivo", 1));
  assert.ok(errorCampo("motivo", "  \n"));
  assert.ok(errorCampo("idPaciente", false));
  assert.ok(errorCampo("idDoctora", null));
});

test("el restablecimiento admite formatos anteriores sin alterar los dígitos", () => {
  for (const numero of ["(+591) 70 123 456", "(591) 70123456", "+591 70‑123456", "70.123.456", "(70) 123456"]) {
    assert.ok(celularValido(numero), numero);
    assert.equal(errorCampo("numeroCelular", numero), "");
  }
  for (const numero of ["", "7012", "(591 70123456", "70123456 / 71234567", "abc70123456"]) {
    assert.equal(celularValido(numero), false);
  }
});
