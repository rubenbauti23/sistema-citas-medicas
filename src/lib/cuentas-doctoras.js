import { celularValido } from "./validar";
import "server-only";
import { hash } from "bcryptjs";

function normalizar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

export async function crearCuentaDoctora(tx, doctora) {
  const { nombre, paterno } = doctora;
  const base = (normalizar(nombre).slice(0, 1) + normalizar(paterno)).slice(0, 50) || "doctora";
  let usuario = base;
  let numero = 1;
  while (await tx.usuario.findFirst({
    where: { usuario: { equals: usuario, mode: "insensitive" } },
    select: { idUsuario: true },
  })) {
    const sufijo = String(numero++);
    usuario = base.slice(0, 50 - sufijo.length) + sufijo;
  }
  const passwordHash = await generarHashInicial(usuario, doctora.numeroCelular);
  return tx.usuario.create({
    data: {
      nombre: [nombre, paterno].join(" ").slice(0, 100), usuario,
      passwordHash, rol: "DOCTORA", estado: "ACTIVO", requiereCambio: true,
    },
    select: { idUsuario: true, usuario: true, nombre: true, rol: true, estado: true },
  });
}

export class CelularInvalido extends Error {}

export class ClaveDemasiadoLarga extends Error {}

export async function generarHashInicial(usuario, celular) {
  if (!celularValido(celular)) throw new CelularInvalido();
  const digitos = celular.replace(/\D/g, "");
  const clave = usuario + digitos;
  if (Buffer.byteLength(clave, "utf8") > 72) throw new ClaveDemasiadoLarga();
  return hash(clave, 12);
}
