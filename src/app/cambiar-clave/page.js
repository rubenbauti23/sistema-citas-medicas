import { exigirUsuario } from "@/lib/dal";
import CambiarClave from "./CambiarClave";

export const metadata = { title: "Cambiar contraseña" };

export default async function CambiarClavePage() {
  const usuario = await exigirUsuario();
  const doctora = usuario.rol === "DOCTORA";
  return <CambiarClave doctora={doctora} obligatorio={doctora && usuario.requiereCambio} usuario={usuario.usuario} />;
}
