
import { exigirPersonal } from "@/lib/dal";
import CitasClient from "./CitasClient";

export default async function CitasPage() {
  await exigirPersonal();

  return <CitasClient />;
}
