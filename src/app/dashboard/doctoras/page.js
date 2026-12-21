
import { exigirPersonal } from "@/lib/dal";
import DoctorasClient from "./DoctorasClient";

export default async function DoctorasPage() {
  await exigirPersonal();

  return <DoctorasClient />;
}
