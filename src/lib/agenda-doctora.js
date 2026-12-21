import "server-only";
import { prisma } from "@/lib/prisma";
import { relojBolivia, semanaDe } from "@/lib/fechas-agenda";
import { convertirFecha, convertirHora, obtenerFechaTexto, obtenerHoraTexto } from "@/lib/validaciones-citas";

const campos = {
  idCita: true, fecha: true, hora: true, estado: true, motivo: true,
  Paciente: { select: { nombre: true, paterno: true, materno: true } },
};

function resumir(cita) {
  const { nombre, paterno, materno } = cita.Paciente;
  return {
    idCita: cita.idCita, fecha: obtenerFechaTexto(cita.fecha), hora: obtenerHoraTexto(cita.hora),
    estado: cita.estado, motivo: cita.motivo, paciente: [nombre, paterno, materno].filter(Boolean).join(" "),
  };
}

export async function consultarAgenda(usuario, fecha) {
  if (usuario.rol !== "DOCTORA" || usuario.requiereCambio || !usuario.Doctora?.idDoctora) {
    throw new Error("Acceso a la agenda restringido");
  }
  const { hoy, hora } = relojBolivia();
  const dias = semanaDe(fecha || hoy);
  const actual = convertirFecha(hoy);
  const orderBy = [{ fecha: "asc" }, { hora: "asc" }, { idCita: "asc" }];
  // La identidad solo viene de la sesión validada. El navegador puede elegir una fecha.
  const propia = {
    idDoctora: usuario.Doctora.idDoctora,
    Doctora: { is: { estado: "ACTIVO", idUsuario: usuario.idUsuario } },
  };
  const [citas, siguiente] = await Promise.all([
    prisma.cita.findMany({
      where: { ...propia, fecha: { gte: convertirFecha(dias[0]), lte: convertirFecha(dias[6]) } },
      select: campos, orderBy,
    }),
    prisma.cita.findFirst({
      where: {
        ...propia, estado: { in: ["PROGRAMADA", "REPROGRAMADA"] },
        OR: [{ fecha: { gt: actual } }, { fecha: actual, hora: { gte: convertirHora(hora) } }],
      },
      select: campos, orderBy,
    }),
  ]);
  const { nombre, paterno, materno, numeroCelular } = usuario.Doctora;
  const perfil = { nombre, paterno, materno, numeroCelular, usuario: usuario.usuario };
  return { perfil, hoy, hora, inicio: dias[0], citas: citas.map(resumir), proxima: siguiente ? resumir(siguiente) : null };
}
