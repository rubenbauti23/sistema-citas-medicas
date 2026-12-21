import { redirect } from "next/navigation";
import { exigirUsuario, destino } from "@/lib/dal";

export default async function Home() {
  redirect(destino(await exigirUsuario()));
}
