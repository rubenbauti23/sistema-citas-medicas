
"use client";

import { Icono } from "@/components/Icono";
import Marca from "@/components/Marca";
import { useState } from "react";
import s from "./page.module.css";

export default function LoginPage() {
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function manejarLogin(event) {
    event.preventDefault();

    setMensaje("");

    const formulario = new FormData(event.currentTarget);

    const datos = {
      usuario: formulario.get("usuario"),
      password: formulario.get("password"),
    };

    if (!datos.usuario.trim()) return setMensaje("Escribe tu nombre de usuario.");
    if (new TextEncoder().encode(datos.password).length > 72) {
      return setMensaje("La contraseña supera el límite de 72 bytes.");
    }
    setCargando(true);
    try {
      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datos),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        setMensaje(resultado.mensaje || "No se pudo iniciar sesión.");
        return;
      }

      // La cookie ya fue creada por el servidor.
      window.location.replace(resultado.destino);
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      setMensaje("No se pudo conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className={s.acceso}>
      <div className={s.marco}>
        <section className={s.panel}>
          <div className={s.logo}><Marca completa /></div>
          <div className={s.encabezado}>
            <h1>Iniciar sesión</h1>
            <p>Accede al sistema de citas médicas.</p>
          </div>
          <form onSubmit={manejarLogin}>
            <div className={s.campo}>
              <label htmlFor="usuario">Usuario</label>
              <div className={s.control}>
                <Icono nombre="persona" />
                <input id="usuario" name="usuario" type="text" placeholder="Ingresa tu usuario"
                  maxLength={50} autoComplete="username" autoCapitalize="none" spellCheck={false} required disabled={cargando} />
              </div>
            </div>
            <div className={s.campo}>
              <label htmlFor="password">Contraseña</label>
              <div className={s.control}>
                <Icono nombre="candado" />
                <input id="password" name="password" type={mostrarPassword ? "text" : "password"}
                  placeholder="Ingresa tu contraseña" autoComplete="current-password" required disabled={cargando} />
                <button type="button" aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setMostrarPassword(!mostrarPassword)} disabled={cargando}>
                  <Icono nombre={mostrarPassword ? "ocultar" : "ver"} />
                </button>
              </div>
            </div>
            {mensaje && <p className={s.mensaje} role="alert">{mensaje}</p>}
            <button type="submit" className={s.botonLogin} disabled={cargando}>
              {cargando ? "Verificando…" : "Ingresar al sistema"}
              {!cargando && <Icono nombre="flecha" />}
            </button>
          </form>
        </section>
        <aside className={s.visual}>
          <h2>Cada cita, un paso<br /> hacia el bienestar.</h2>
        </aside>
      </div>
    </main>
  );
}
