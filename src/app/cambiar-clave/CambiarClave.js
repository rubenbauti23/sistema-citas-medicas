"use client";

import { claveValida } from "@/lib/validar";
import Marca from "@/components/Marca";
import { useState } from "react";
import s from "../login/page.module.css";

export default function CambiarClave({ obligatorio, usuario, doctora }) {
  const destino = doctora ? "/mi-agenda" : "/dashboard";
  const [mostrar, setMostrar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function enviar(evento) {
    evento.preventDefault();
    const { actual, nueva, repetir } = Object.fromEntries(new FormData(evento.currentTarget));
    if (nueva !== repetir) return setError("Las contraseñas nuevas no coinciden.");
    if (!claveValida(nueva)) return setError("Usa al menos 8 caracteres sin contar espacios en los extremos y hasta 72 bytes.");
    if (actual === nueva) return setError("Elige una contraseña diferente de la actual.");
    setOcupado(true);
    setError("");
    try {
      const r = await fetch("/api/auth/cambiar-clave", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actual, nueva }),
      });
      if (r.status === 401) return window.location.replace("/login");
      if (!r.ok) return setError((await r.json()).mensaje);
      window.location.replace(destino);
    } catch {
      setError("No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  async function salir() {
    if (!obligatorio) return window.location.replace(destino);
    setOcupado(true);
    try {
      const r = await fetch("/api/auth/logout", { method: "POST" });
      if (!r.ok) throw new Error();
      window.location.replace("/login");
    } catch {
      setError("No se pudo cerrar la sesión. Vuelve a intentarlo.");
      setOcupado(false);
    }
  }

  return (
    <main className={s.acceso}>
      <div className={s.tarjeta}>
        <div className={s.logo}><Marca /></div>
        <div className={s.encabezado}>
          <h1>{obligatorio ? "Crea tu contraseña" : "Cambiar contraseña"}</h1>
          <p>{obligatorio ? "Para acceder a tu agenda, escribe la contraseña con la que ingresaste y elige una nueva." :
            "Usa una contraseña distinta de la actual."} Elige al menos 8 caracteres.</p>
        </div>
        <form onSubmit={enviar}>
          <input type="hidden" name="usuario" autoComplete="username" value={usuario} />
          {[
            ["actual", obligatorio ? "Contraseña inicial" : "Contraseña actual"],
            ["nueva", "Nueva contraseña"], ["repetir", "Repite la nueva contraseña"],
          ].map(([nombre, etiqueta]) => (
            <div key={nombre} className={s.campo}>
              <label htmlFor={nombre}>{etiqueta}</label>
              <input id={nombre} name={nombre} type={mostrar ? "text" : "password"}
                autoComplete={nombre === "actual" ? "current-password" : "new-password"}
                minLength={nombre === "actual" ? 1 : 8} maxLength={72} required disabled={ocupado} />
            </div>
          ))}
          <label className={s.verClaves}><input type="checkbox" checked={mostrar}
            onChange={e => setMostrar(e.target.checked)} /> Mostrar contraseñas</label>
          {error && <p role="alert" className={s.mensaje}>{error}</p>}
          <button className={s.botonLogin} disabled={ocupado}>{ocupado ? "Un momento…" : doctora ? "Guardar y ver mi agenda" : "Guardar y volver al inicio"}</button>
        </form>
        <button className={s.volver} onClick={salir} disabled={ocupado}>{obligatorio ? "Cerrar sesión" : "Volver sin cambiar"}</button>
      </div>
    </main>
  );
}
