
"use client";

import Marca from "@/components/Marca";
import { Icono } from "./Icono";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./Navbar.module.css";

export default function Navbar({ usuario }) {
  const pathname = usePathname();
  const router = useRouter();

  const [menuMovil, setMenuMovil] = useState(false);
  const [menuPerfil, setMenuPerfil] = useState(false);
  const [notificaciones, setNotificaciones] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  const barra = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    function fuera(e) {
      if (!barra.current?.contains(e.target)) cerrarMenus();
    }
    function tecla(e) {
      if (e.key === "Escape") cerrarMenus();
    }
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("focusin", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("focusin", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, []);

  const esAdministrador = usuario.rol === "ADMINISTRADOR";

  const nombreRol = esAdministrador
    ? "Administrador"
    : "Secretaria";

  const inicial = usuario.nombre
    ?.trim()
    .charAt(0)
    .toUpperCase() || "U";

  const enlaces = [
    {
      nombre: "Inicio",
      ruta: "/dashboard",
      icono: "inicio",
    },
    {
      nombre: "Citas",
      ruta: "/dashboard/citas",
      icono: "calendario",
    },
    {
      nombre: "Doctoras",
      ruta: "/dashboard/doctoras",
      icono: "doctora",
    },
    {
      nombre: "Pacientes",
      ruta: "/dashboard/pacientes",
      icono: "grupo",
    },
  ];

  if (esAdministrador) {
    enlaces.push({
      nombre: "Usuarios",
      ruta: "/dashboard/usuarios",
      icono: "cuenta",
    });
  }

  function esActivo(ruta) {
    if (ruta === "/dashboard") {
      return pathname === ruta;
    }

    return pathname.startsWith(ruta);
  }

  function cerrarMenus() {
    setMenuMovil(false);
    setMenuPerfil(false);
    setNotificaciones(false);
  }

  async function manejarCerrarSesion() {
    setError("");
    setCerrandoSesion(true);

    try {
      const respuesta = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo cerrar la sesión.");
      }

      cerrarMenus();

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      setError("No se pudo cerrar la sesión. Vuelve a intentarlo.");
      setCerrandoSesion(false);
    }
  }

  return (
    <header ref={barra} className={styles.navbar}>
      <div className={styles.contenedor}>
        <Link
          href="/dashboard"
          className={styles.logo}
          onClick={cerrarMenus}
        >
          <Marca />
        </Link>

        <nav aria-label="Secciones" id="secciones"
          className={`${styles.navegacion} ${
            menuMovil ? styles.navegacionAbierta : ""
          }`}
        >
          {enlaces.map((enlace) => (
            <Link
              key={enlace.ruta}
              aria-current={esActivo(enlace.ruta) ? "page" : undefined}
              href={enlace.ruta}
              onClick={cerrarMenus}
              className={`${styles.enlace} ${
                esActivo(enlace.ruta)
                  ? styles.enlaceActivo
                  : ""
              }`}
            >
              <Icono nombre={enlace.icono} tam={18} />
              {enlace.nombre}
            </Link>
          ))}
        </nav>

        <div className={styles.acciones}>
          <div className={styles.accionContenedor}>
            <button
              type="button"
              className={styles.botonIcono}
              aria-label="Notificaciones" aria-expanded={notificaciones}
              onClick={() => {
                setMenuMovil(false);
                setNotificaciones(!notificaciones);
                setMenuPerfil(false);
              }}
            >
              <Icono nombre="campana" />
            </button>

            {notificaciones && (
              <div className={styles.panelFlotante}>
                <strong>Notificaciones</strong>
                <p>No tienes notificaciones nuevas.</p>
              </div>
            )}
          </div>

          <div className={styles.accionContenedor}>
            <button
              type="button"
              className={styles.perfil}
              aria-label="Mi perfil" aria-expanded={menuPerfil}
              onClick={() => {
                setMenuMovil(false);
                setMenuPerfil(!menuPerfil);
                setNotificaciones(false);
              }}
            >
              <div className={styles.avatar}>
                {inicial}
              </div>

              <div className={styles.infoPerfil}>
                <strong>{usuario.nombre}</strong>
                <span>{nombreRol}</span>
              </div>

              <Icono nombre="abajo" tam={16} />
            </button>

            {menuPerfil && (
              <div className={styles.panelPerfil}>
                <strong>{usuario.nombre}</strong>
                <span>@{usuario.usuario}</span>
                <span className={styles.rol}>{nombreRol}</span>
                <Link href="/cambiar-clave" className={styles.clave} onClick={cerrarMenus}>
                  <Icono nombre="candado" tam={18} /> Cambiar contraseña
                </Link>
                {error && <p role="alert">{error}</p>}

                <button
                  type="button"
                  onClick={manejarCerrarSesion}
                  disabled={cerrandoSesion}
                >
                  <Icono nombre="salir" tam={18} />
                  {cerrandoSesion
                    ? "Cerrando sesión..."
                    : "Cerrar sesión"}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className={styles.botonMovil}
            aria-controls="secciones" aria-label={menuMovil ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuMovil}
            onClick={() => { cerrarMenus(); setMenuMovil(!menuMovil); }}
          >
            <Icono nombre={menuMovil ? "cerrar" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}
