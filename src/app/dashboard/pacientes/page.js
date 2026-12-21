
import { exigirPersonal } from "@/lib/dal";
import PacientesClient from "./PacientesClient";

export default async function PacientesPage() {
  await exigirPersonal();

  return <PacientesClient />;
}
