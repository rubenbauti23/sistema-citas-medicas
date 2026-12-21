import { exigirDoctora } from "@/lib/dal";
import { eliminarSesion } from "@/lib/session";
import { redirect } from "next/navigation";
import styles from "./acceso.module.css";

export const metadata = { title: "Mi agenda · REHABIMED" };

async function salir() {
  "use server";
  await eliminarSesion();
  redirect("/login");
}

export default async function MiAgendaPage() {
  const usuario = await exigirDoctora();
  const { nombre, paterno } = usuario.Doctora;

  return (
    <main className={styles.pagina}>
      <section className={styles.panel}>
        <span>REHABIMED</span>
        <h1>Dra. {nombre} {paterno}</h1>
        <p>Tu cuenta está activa. La agenda de citas estará disponible próximamente.</p>
        {usuario.requiereCambio && (
          <p>Tienes pendiente cambiar tu contraseña. Podrás hacerlo cuando se habilite esta opción.</p>
        )}
        <form action={salir}>
          <button type="submit">Cerrar sesión</button>
        </form>
      </section>
    </main>
  );
}
