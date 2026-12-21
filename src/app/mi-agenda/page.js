import { exigirDoctora } from "@/lib/dal";
import { consultarAgenda } from "@/lib/agenda-doctora";
import Agenda from "./Agenda";

export const metadata = { title: "Mi agenda" };

export default async function MiAgendaPage() {
  const usuario = await exigirDoctora();
  const inicial = await consultarAgenda(usuario);
  return <Agenda inicial={inicial} />;
}
