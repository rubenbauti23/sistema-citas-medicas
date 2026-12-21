"use client";

import Marca from "@/components/Marca";
import { useCallback, useEffect, useRef, useState } from "react";
import { fechaLegible, semanaDe, sumarDias } from "../../lib/fechas-agenda.js";
import { Icono, Estetoscopio } from "./Iconos";
import s from "./agenda.module.css";

const estados = {
  PROGRAMADA: "Programada", REPROGRAMADA: "Reprogramada",
  ATENDIDA: "Atendida", CANCELADA: "Cancelada",
};
const nombresDias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function Estado({ valor }) {
  return <span className={s.estado} data-estado={valor}>{estados[valor] || valor}</span>;
}

function Proxima({ cita, hoy, abrir }) {
  const cuando = !cita ? "" : cita.fecha === hoy ? "Hoy" :
    cita.fecha === sumarDias(hoy, 1) ? "Mañana" :
      fechaLegible(cita.fecha, { day: "numeric", month: "short", ...(cita.fecha.slice(0,4) !== hoy.slice(0,4) && { year: "numeric" }) });
  const contenido = (
    <>
      <span className={s.ilustracion}><Estetoscopio /></span>
      <span className={s.etiqueta}><Icono nombre="reloj" tam={16} /> Próxima cita</span>
      {cita ? (
        <>
          <span className={s.horaProxima}>{cita.hora}<span>{cuando}</span></span>
          <strong>{cita.paciente}</strong>
          <span className={s.motivo}>{cita.motivo}</span>
        </>
      ) : (
        <strong className={s.libre}>No tienes citas pendientes desde ahora.</strong>
      )}
    </>
  );
  return cita ? <button className={s.destacada} onClick={() => abrir(cita)}>{contenido}</button> :
    <div className={s.destacada}>{contenido}</div>;
}

function Calendario({ fecha, datos, elegir }) {
  const dias = semanaDe(fecha);
  const fechas = new Set(datos.citas.map(c => c.fecha));
  const mover = n => elegir(sumarDias(fecha, n));
  const selector = useRef(null);
  function abrirCalendario() {
    const input = selector.current;
    try {
      if (input.showPicker) return input.showPicker();
    } catch { /* Un iframe puede limitar showPicker. */ }
    input.focus();
    input.click();
  }
  return (
    <section className={s.calendario} aria-label="Calendario semanal">
      <div className={s.controles}>
        <div className={s.selector}>
          <button onClick={abrirCalendario} aria-label="Elegir fecha">
            {fechaLegible(fecha, { month: "long", year: "numeric" })} <Icono nombre="abajo" tam={16} />
          </button>
          <input type="date" aria-label="Fecha de la agenda" tabIndex={-1}
            min="0101-01-01" max="9998-12-31" ref={selector} value={fecha}
            onChange={e => { if (e.target.value && e.target.validity.valid) elegir(e.target.value); }} />
        </div>
        <button className={s.hoy} onClick={() => elegir(datos.hoy)}>Hoy</button>
        <button className={s.icono} aria-label="Semana anterior" disabled={fecha < "0101-01-08"} onClick={() => mover(-7)}><Icono nombre="anterior" /></button>
        <button className={s.icono} aria-label="Semana siguiente" disabled={fecha > "9998-12-24"} onClick={() => mover(7)}><Icono nombre="siguiente" /></button>
      </div>
      <div className={s.dias}>
        {dias.map((dia, i) => (
          <button key={dia} aria-label={fechaLegible(dia) + (fechas.has(dia) ? ", con citas" : "")}
            aria-current={dia === datos.hoy ? "date" : undefined} aria-pressed={dia === fecha}
            disabled={dia < "0101-01-01" || dia > "9998-12-31"} onClick={() => elegir(dia)}>
            {nombresDias[i]}<strong>{Number(dia.slice(-2))}</strong>
            <span className={fechas.has(dia) ? s.marca : undefined} />
          </button>
        ))}
      </div>
    </section>
  );
}

function Ventana({ titulo, cerrar, children }) {
  const dialogo = useRef(null);
  useEffect(() => {
    const el = dialogo.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialogo} className={s.dialogo} aria-label={titulo}
      onCancel={cerrar} onClick={e => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className={s.panel}>
        <div className={s.fila}>
          <strong>{titulo}</strong>
          <button className={s.icono} aria-label="Cerrar" onClick={cerrar}><Icono nombre="cerrar" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function Detalle({ cita, cerrar, elegir }) {
  return (
    <Ventana titulo="Detalle de la cita" cerrar={cerrar}>
      <Estado valor={cita.estado} />
      <h2>{cita.paciente}</h2>
      <p className={s.dato}><Icono nombre="calendario" />
        {fechaLegible(cita.fecha, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
      <p className={s.dato}><Icono nombre="reloj" />{cita.hora} · Hora de Bolivia</p>
      <div className={s.razon}><strong>Motivo de consulta</strong><p>{cita.motivo}</p></div>
      <button className={s.principal} onClick={() => { cerrar(); elegir(cita.fecha); }}>Ver agenda del día <Icono nombre="flecha" /></button>
    </Ventana>
  );
}

function Cuenta({ perfil, cerrar }) {
  const [error, setError] = useState("");
  const [saliendo, setSaliendo] = useState(false);
  async function salir() {
    setSaliendo(true);
    try {
      const respuesta = await fetch("/api/auth/logout", { method: "POST" });
      if (!respuesta.ok) throw new Error();
      window.location.replace("/login");
    } catch {
      setError("No se pudo cerrar la sesión. Intenta de nuevo.");
      setSaliendo(false);
    }
  }
  return (
    <Ventana titulo="Mi cuenta" cerrar={cerrar}>
      <div className={s.identidad}>
        <span aria-hidden="true">{(perfil.nombre[0] + perfil.paterno[0]).toUpperCase()}</span>
        <div>
          <h2>Dra. {perfil.nombre} {perfil.paterno} {perfil.materno}</h2>
          <p>REHABIMED · Doctora</p>
        </div>
      </div>
      <dl className={s.fichaPerfil}>
        <dt>Usuario</dt><dd>@{perfil.usuario}</dd>
        <dt>Celular registrado</dt><dd>{perfil.numeroCelular}</dd>
      </dl>
      <p className={s.ayuda}>Para corregir tus datos, comunícate con secretaría.</p>
      <a className={s.opcion} href="/cambiar-clave"><Icono nombre="candado" />Cambiar contraseña</a>
      <button className={s.opcion} disabled={saliendo} onClick={salir}><Icono nombre="salir" />Cerrar sesión</button>
      {error && <p role="alert">{error}</p>}
    </Ventana>
  );
}

export default function Agenda({ inicial }) {
  const [datos, setDatos] = useState(inicial);
  const { perfil } = datos;
  const [fecha, setFecha] = useState(inicial.hoy);
  const [filtro, setFiltro] = useState("");
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const peticion = useRef(null);
  const dias = semanaDe(fecha);
  const mismaSemana = datos.inicio === dias[0];
  const citas = mismaSemana ? datos.citas.filter(c => c.fecha === fecha) : [];
  const visibles = citas.filter(c => !filtro || c.estado === filtro);
  const proxima = datos.proxima;
  const detalle = modal && modal !== "perfil" && (datos.citas.find(c => c.idCita === modal) ||
    (proxima?.idCita === modal ? proxima : null));

  const actualizar = useCallback(async (dia, seguirHoy = false) => {
    peticion.current?.abort();
    const control = new AbortController();
    peticion.current = control;
    setCargando(true);
    setError("");
    try {
      const r = await fetch("/api/mi-agenda" + (seguirHoy ? "" : "?fecha=" + dia),
        { signal: control.signal, cache: "no-store" });
      if (r.status === 401 || r.status === 403) return window.location.replace("/");
      if (!r.ok) throw new Error();
      const nuevos = await r.json();
      if (control.signal.aborted) return;
      // Otra pestaña pudo iniciar sesión con una cuenta diferente.
      if (nuevos.perfil.usuario !== inicial.perfil.usuario) return window.location.replace("/");
      setDatos(nuevos);
      if (seguirHoy) setFecha(nuevos.hoy);
    } catch {
      if (!control.signal.aborted) setError("No se pudo actualizar la agenda. Revisa tu conexión.");
    } finally {
      if (!control.signal.aborted) setCargando(false);
    }
  }, [inicial.perfil.usuario]);

  function elegir(dia) {
    setFiltro("");
    setFecha(dia);
    if (semanaDe(dia)[0] !== datos.inicio || cargando || error) actualizar(dia);
  }

  useEffect(() => {
    const refrescar = () => {
      if (!document.hidden) actualizar(fecha, fecha === datos.hoy);
    };
    const restaurar = (e) => { if (e.persisted) window.location.reload(); };
    const timer = setInterval(refrescar, 60000);
    document.addEventListener("visibilitychange", refrescar);
    window.addEventListener("pageshow", restaurar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refrescar);
      window.removeEventListener("pageshow", restaurar);
    };
  }, [actualizar, datos.hoy, fecha]);

  return (
    <main className={s.agenda}>
      <header className={s.cabecera}>
        <div className={s.barra}>
          <div className={s.marcaApp}><Marca /></div>
          <button className={s.icono} disabled={cargando} aria-label="Actualizar agenda"
            onClick={() => actualizar(fecha, fecha === datos.hoy)}><Icono nombre="actualizar" /></button>
          <button className={s.avatar} aria-label="Mi cuenta" onClick={() => setModal("perfil")}>
            {(perfil.nombre.charAt(0) + perfil.paterno.charAt(0)).toUpperCase()}
          </button>
        </div>
      </header>
      <div className={s.cuerpo}>
        <div className={s.titulo}>
          <h1>Mi agenda</h1>
          <p>Dra. {perfil.nombre} {perfil.paterno}</p>
        </div>
        {error && <div className={s.error} role="alert">{error}
          <button onClick={() => actualizar(fecha)}>Reintentar</button></div>}
        <div className={s.columnas}>
          <div className={s.resumen}>
            <Proxima cita={proxima} hoy={datos.hoy} abrir={c => setModal(c.idCita)} />
            <Calendario datos={datos} fecha={fecha} elegir={elegir} />
          </div>
          <section className={s.listado} aria-label="Citas del día" aria-busy={cargando}>
            <div className={s.fila}>
              <h2>{fecha === datos.hoy ? "Citas de hoy" : fechaLegible(fecha, { weekday: "long", day: "numeric" })}
                {mismaSemana && <span>{visibles.length}</span>}</h2>
              <label className={s.filtro}>
                <Icono nombre="filtro" tam={17} />{filtro ? estados[filtro] : "Todas"}
                <select aria-label="Filtrar por estado" value={filtro} onChange={e => setFiltro(e.target.value)}>
                  <option value="">Todas</option>
                  {Object.entries(estados).map(([id, etiqueta]) => <option key={id} value={id}>{etiqueta}</option>)}
                </select>
              </label>
            </div>
            {!mismaSemana ? <p className={s.vacio} role="status">{cargando ? "Cargando semana…" : "Semana sin actualizar"}</p>
              : !visibles.length ? (
                <div className={s.vacio} role="status">
                  <Icono nombre="calendario" tam={30} />
                  <strong>{filtro ? "No hay citas con este estado" : "Sin citas para este día"}</strong>
                  {filtro ? <button onClick={() => setFiltro("")}>Mostrar todas</button> : <span>{fechaLegible(fecha)}</span>}
                </div>
              ) : (
                <ol className={s.lista}>
                  {visibles.map(cita => (
                    <li key={cita.idCita} data-proxima={cita.idCita === proxima?.idCita}>
                      <button className={s.cita} onClick={() => setModal(cita.idCita)}>
                        <time dateTime={cita.hora}>{cita.hora}</time>
                        <span className={s.punto} />
                        <span className={s.ficha}>
                          <strong>{cita.paciente}</strong>
                          <span className={s.motivo}>{cita.motivo}</span>
                          <Estado valor={cita.estado} />
                          <Icono nombre="siguiente" tam={18}/>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            <p className={s.pie} role="status">{cargando ? "Actualizando…" : "Actualizada a las " + datos.hora + " · Hora de Bolivia"}</p>
          </section>
        </div>
      </div>
      {modal === "perfil" && <Cuenta perfil={perfil} cerrar={() => setModal(null)} />}
      {detalle && <Detalle cita={detalle} cerrar={() => setModal(null)} elegir={elegir} />}
    </main>
  );
}
