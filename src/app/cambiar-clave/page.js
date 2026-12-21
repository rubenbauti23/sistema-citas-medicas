import { exigirDoctora } from "@/lib/dal";
import CambiarClave from "./CambiarClave";

export const metadata = { title: "Cambiar contraseña" };

export default async function CambiarClavePage() {
  const usuario = await exigirDoctora({ permitirCambio: true });
  return <CambiarClave obligatorio={usuario.requiereCambio} usuario={usuario.usuario} />;
}
