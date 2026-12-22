import { Confirmaciones } from "./Ventana";

import { exigirPersonal } from "@/lib/dal";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

export default async function DashboardLayout({ children }) {
  const usuario = await exigirPersonal();

  return (
    <div className={styles.aplicacion}>
      <Navbar usuario={usuario} />

      <main className={styles.contenido}>
        <Confirmaciones>{children}</Confirmaciones>
      </main>
    </div>
  );
}
