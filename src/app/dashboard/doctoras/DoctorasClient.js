
"use client";

import { Icono } from "@/components/Icono";

import { useCallback, useEffect, useMemo, useState } from "react";
import { celularValido } from "@/lib/validar";
import Campo from "../Campo";
import { Ventana, useConfirmar } from "../Ventana";
import styles from "../gestion.module.css";

const FORMULARIO_INICIAL = {
  nombre: "",
  paterno: "",
  materno: "",
  numeroCelular: "",
};

export default function DoctorasClient() {
  const confirmar = useConfirmar();
  const [doctoras, setDoctoras] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("TODOS");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [doctoraEditar, setDoctoraEditar] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);

  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("");

  const mostrarMensaje = (texto, tipo = "error") => {
    setMensaje(texto);
    setTipoMensaje(tipo);
  };

  const cargarDoctoras = useCallback(async () => {
    setCargando(true);

    try {
      const respuesta = await fetch("/api/doctoras");
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.mensaje || "No se pudieron cargar las doctoras."
        );
      }

      setDoctoras(datos.doctoras || []);
    } catch (error) {
      mostrarMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const inicio = window.setTimeout(cargarDoctoras, 0);
    return () => window.clearTimeout(inicio);
  }, [cargarDoctoras]);

  // Estadísticas.
  const estadisticas = useMemo(
    () => ({
      total: doctoras.length,
      activas: doctoras.filter((d) => d.estado === "ACTIVO").length,
      inactivas: doctoras.filter((d) => d.estado === "INACTIVO").length,
    }),
    [doctoras]
  );

  // Filtrado.
  const doctorasFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return doctoras.filter((d) => {
      const nombreCompleto =
        `${d.nombre} ${d.paterno} ${d.materno}`.toLowerCase();

      const usuario = d.Usuario?.usuario?.toLowerCase() || "";

      const coincideBusqueda =
        !termino ||
        nombreCompleto.includes(termino) ||
        d.numeroCelular.toLowerCase().includes(termino) ||
        usuario.includes(termino);

      const coincideEstado =
        filtroEstado === "TODOS" || d.estado === filtroEstado;

      return coincideBusqueda && coincideEstado;
    });
  }, [doctoras, busqueda, filtroEstado]);

  // Abrir formulario de creación.
  function abrirCrear() {
    setDoctoraEditar(null);
    setFormulario(FORMULARIO_INICIAL);
    setMensaje("");
    setModalAbierto(true);
  }

  // Abrir formulario de edición.
  function abrirEditar(doctora) {
    setDoctoraEditar(doctora);

    setFormulario({
      nombre: doctora.nombre,
      paterno: doctora.paterno,
      materno: doctora.materno,
      numeroCelular: doctora.numeroCelular,
    });

    setMensaje("");
    setModalAbierto(true);
  }

  // Cerrar formulario.
  function cerrarModal() {
    if (guardando) return;

    setModalAbierto(false);
    setDoctoraEditar(null);
    setFormulario(FORMULARIO_INICIAL);
  }

  // Manejar cambios del formulario.
  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  // Guardar doctora.
  async function guardarDoctora(evento) {
    evento.preventDefault();

    setGuardando(true);
    setMensaje("");

    try {
      const esEdicion = Boolean(doctoraEditar);

      const respuesta = await fetch(
        esEdicion
          ? `/api/doctoras/${doctoraEditar.idDoctora}`
          : "/api/doctoras",
        {
          method: esEdicion ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formulario),
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.mensaje || "No se pudo guardar la doctora."
        );
      }

      setModalAbierto(false);
      setDoctoraEditar(null);
      setFormulario(FORMULARIO_INICIAL);

      mostrarMensaje(resultado.mensaje, "exito");

      await cargarDoctoras();
    } catch (error) {
      setMensaje(error.message);
      setTipoMensaje("error");
    } finally {
      setGuardando(false);
    }
  }

  // Activar o desactivar doctora.
  async function cambiarEstado(doctora) {
    const nuevoEstado =
      doctora.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO";

    const accion =
      nuevoEstado === "ACTIVO" ? "activar" : "desactivar";

    const confirmado = await confirmar(
      `¿Deseas ${accion} a la Dra. ${doctora.nombre} ${doctora.paterno} ${doctora.materno}?`
    );

    if (!confirmado) return;

    try {
      const respuesta = await fetch(
        `/api/doctoras/${doctora.idDoctora}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ estado: nuevoEstado }),
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.mensaje || "No se pudo cambiar el estado."
        );
      }

      mostrarMensaje(resultado.mensaje, "exito");

      await cargarDoctoras();
    } catch (error) {
      mostrarMensaje(error.message, "error");
    }
  }

  async function gestionarAcceso(doctora, accion) {
    if (guardando) return;
    if (!celularValido(doctora.numeroCelular)) {
      abrirEditar(doctora);
      mostrarMensaje("Revisa el celular de esta doctora. Guarda un número válido, por ejemplo 70123456, y vuelve a intentar la acción.");
      return;
    }
    const nombre = [doctora.nombre, doctora.paterno, doctora.materno].join(" ");
    const pregunta = accion === "restablecer"
      ? `¿Restablecer la contraseña de la Dra. ${nombre} (@${doctora.Usuario.usuario})?\n\nSe invalidarán sus sesiones y deberá cambiar la clave al volver a ingresar.`
      : `¿Crear una cuenta para la Dra. ${nombre}?`;
    if (!(await confirmar(pregunta))) return;
    setGuardando(true);
    setMensaje("");
    try {
      const respuesta = await fetch(`/api/doctoras/${doctora.idDoctora}/acceso`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        if (respuesta.status === 409) await cargarDoctoras();
        throw new Error(datos.mensaje);
      }
      mostrarMensaje(datos.mensaje, "exito");
      await cargarDoctoras();
    } catch (error) {
      mostrarMensaje(error.message || "No se pudo gestionar el acceso.");
    } finally {
      setGuardando(false);
    }
  }

  // Obtener nombre del rol.
  function obtenerNombreRol(rol) {
    const roles = {
      ADMINISTRADOR: "Administrador",
      SECRETARIA: "Secretaria",
      DOCTORA: "Doctora",
    };

    return roles[rol] || "Sin rol";
  }

  return (
    <section className={styles.contenedor}>
      {/* ENCABEZADO */}
      <div className={styles.encabezado}>
        <div>
          <span className={styles.etiqueta}>
            GESTIÓN DEL CONSULTORIO
          </span>

          <h1>Doctoras</h1>

          <p>
            Administra la información y los datos de contacto de las doctoras.
          </p>
        </div>

        <button
          type="button"
          className={styles.botonPrincipal}
          disabled={guardando}
          onClick={abrirCrear}
        >
          <span>＋</span> Nueva doctora
        </button>
      </div>

      {/* MENSAJES */}
      {mensaje && !modalAbierto && (
        <div
          className={`${styles.alerta} ${
            tipoMensaje === "exito"
              ? styles.alertaExito
              : styles.alertaError
          }`}
          role="status"
        >
          <span>{tipoMensaje === "exito" ? "✓" : "!"}</span>

          {mensaje}

          <button
            type="button"
            onClick={() => setMensaje("")}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      {/* ESTADÍSTICAS */}
      <div className={styles.estadisticas}>
        <div className={styles.tarjetaEstadistica}>
          <div className={styles.iconoEstadistica}><Icono nombre="doctora" tam={18} /></div>

          <div>
            <span>Total de doctoras</span>
            <strong>{estadisticas.total}</strong>
          </div>
        </div>

        <div className={styles.tarjetaEstadistica}>
          <div className={styles.iconoEstadistica}><Icono nombre="listo" /></div>

          <div>
            <span>Doctoras activas</span>
            <strong>{estadisticas.activas}</strong>
          </div>
        </div>

        <div className={styles.tarjetaEstadistica}>
          <div className={styles.iconoEstadistica}><Icono nombre="pausa" /></div>

          <div>
            <span>Doctoras inactivas</span>
            <strong>{estadisticas.inactivas}</strong>
          </div>
        </div>
      </div>

      {/* DIRECTORIO */}
      <div className={styles.panel}>
        <div className={styles.panelEncabezado}>
          <div>
            <h2>Directorio de doctoras</h2>

            <p>
              {doctorasFiltradas.length}{" "}
              {doctorasFiltradas.length === 1
                ? "doctora encontrada"
                : "doctoras encontradas"}
            </p>
          </div>
        </div>

        {/* FILTROS */}
        <div className={styles.filtros}>
          <div className={styles.busqueda}>
            <span><Icono nombre="buscar" tam={18} /></span>

            <input
              type="search"
              placeholder="Buscar por nombre, celular o usuario..."
              aria-label="Buscar en doctoras"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            aria-label="Filtrar por estado"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="ACTIVO">Activas</option>
            <option value="INACTIVO">Inactivas</option>
          </select>
        </div>

        {/* TABLA */}
        <div className={styles.tablaContenedor}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th>Nombre(s)</th>
                <th>Apellido paterno</th>
                <th>Apellido materno</th>
                <th>Celular</th>
                <th>Cuenta de acceso</th>
                <th>Estado</th>
                <th className={styles.columnaAcciones}>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="7" className={styles.estadoVacio}>
                    Cargando doctoras...
                  </td>
                </tr>
              ) : doctorasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan="7" className={styles.estadoVacio}>
                    No se encontraron doctoras.
                  </td>
                </tr>
              ) : (
                doctorasFiltradas.map((doctora) => (
                  <tr key={doctora.idDoctora}>
                    <td>
                      <div className={styles.usuarioCelda}>
                        <div className={styles.avatar}>
                          {doctora.nombre.trim().charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{doctora.nombre}</strong>
                        </div>
                      </div>
                    </td>

                    <td>{doctora.paterno}</td>

                    <td>{doctora.materno}</td>

                    <td>
                      <span className={styles.celular}>
                        <span>☎</span>
                        {doctora.numeroCelular}
                      </span>
                    </td>

                    {/* CUENTA VINCULADA */}
                    <td>
                      {doctora.Usuario ? (
                        <div className={styles.usuarioCelda}>
                          <div>
                            <strong>
                              {obtenerNombreRol(doctora.Usuario.rol)}
                            </strong>

                            <small>
                              @{doctora.Usuario.usuario}
                              {doctora.Usuario.estado !== "ACTIVO" ? " · Inactiva" :
                                doctora.Usuario.requiereCambio ? " · Cambio pendiente" : ""}
                            </small>
                          </div>
                        </div>
                      ) : (
                        <span>Sin cuenta vinculada</span>
                      )}
                    </td>

                    {/* ESTADO */}
                    <td>
                      <span
                        className={`${styles.insigniaEstado} ${
                          doctora.estado === "ACTIVO"
                            ? styles.estadoActivo
                            : styles.estadoInactivo
                        }`}
                      >
                        <span />

                        {doctora.estado === "ACTIVO"
                          ? "Activa"
                          : "Inactiva"}
                      </span>
                    </td>

                    {/* ACCIONES */}
                    <td>
                      <div className={styles.acciones}>
                        {doctora.estado === "ACTIVO" && doctora.Usuario?.rol === "DOCTORA" &&
                          doctora.Usuario.estado === "ACTIVO" && (
                            <button type="button" className={styles.crearCuenta}
                              disabled={guardando} onClick={() => gestionarAcceso(doctora, "restablecer")}>
                              Restablecer contraseña
                            </button>
                          )}
                        {doctora.estado === "ACTIVO" && !doctora.Usuario && (
                          <button type="button" className={styles.crearCuenta}
                            disabled={guardando} onClick={() => gestionarAcceso(doctora, "crear")}>
                            Crear cuenta
                          </button>
                        )}
                        <button
                          type="button"
                          className={styles.botonAccion}
                          disabled={guardando}
                          onClick={() => abrirEditar(doctora)}
                          title="Editar doctora"
                          aria-label={`Editar ${doctora.nombre}`}
                        >
                          <Icono nombre="editar" tam={18} />
                        </button>

                        <button
                          type="button"
                          className={`${styles.botonAccion} ${
                            doctora.estado === "ACTIVO"
                              ? styles.botonDesactivar
                              : styles.botonActivar
                          }`}
                          disabled={guardando}
                          onClick={() => cambiarEstado(doctora)}
                          title={
                            doctora.estado === "ACTIVO"
                              ? "Desactivar doctora"
                              : "Activar doctora"
                          }
                          aria-label={
                            doctora.estado === "ACTIVO"
                              ? "Desactivar doctora"
                              : "Activar doctora"
                          }
                        >
                          {doctora.estado === "ACTIVO" ? "⊘" : "✓"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL CREAR / EDITAR */}
      {modalAbierto && (
        <Ventana cerrar={cerrarModal} icono="doctora">
            <div className={styles.modalEncabezado}>
              <div>
                <span className={styles.etiqueta}>
                  {doctoraEditar ? "ACTUALIZACIÓN" : "NUEVO REGISTRO"}
                </span>

                <h2 id="titulo-modal">
                  {doctoraEditar
                    ? "Editar doctora"
                    : "Registrar doctora"}
                </h2>

                <p>
                  {doctoraEditar
                    ? "Actualiza los datos personales y de contacto."
                    : "Completa los datos para registrar una nueva doctora."}
                </p>
              </div>

              <button
                type="button"
                className={styles.cerrarModal}
                onClick={cerrarModal}
                disabled={guardando}
                aria-label="Cerrar ventana"
              >
                <Icono nombre="cerrar" />
              </button>
            </div>

            <form onSubmit={guardarDoctora}>
              <div className={styles.campos}>
                <label>
                  Nombre(s)

                  <Campo
                    type="text"
                    name="nombre"
                    value={formulario.nombre}
                    onChange={manejarCambio}
                    placeholder="Ej. María Fernanda"
                    maxLength={50}
                    required
                  />
                </label>

                <label>
                  Apellido paterno

                  <Campo
                    type="text"
                    name="paterno"
                    value={formulario.paterno}
                    onChange={manejarCambio}
                    placeholder="Ej. López"
                    maxLength={50}
                    required
                  />
                </label>

                <label>
                  Apellido materno

                  <Campo
                    type="text"
                    name="materno"
                    value={formulario.materno}
                    onChange={manejarCambio}
                    placeholder="Ej. García"
                    maxLength={50}
                    required
                  />
                </label>

                <label>
                  Número de celular

                  <Campo
                    type="tel"
                    name="numeroCelular"
                    value={formulario.numeroCelular}
                    onChange={manejarCambio}
                    placeholder="Ej. 70123456"
                    maxLength={20}
                    autoComplete="tel"
                    required
                  />

                  <small>
                    Registra el número de contacto de la doctora.
                  </small>
                </label>
              </div>

              {mensaje && modalAbierto && (
                <div className={styles.errorModal} role="alert">
                  {mensaje}
                </div>
              )}

              <div className={styles.modalAcciones}>
                <button
                  type="button"
                  className={styles.botonSecundario}
                  onClick={cerrarModal}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={styles.botonPrincipal}
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : doctoraEditar
                      ? "Guardar cambios"
                      : "Registrar doctora"}
                </button>
              </div>
            </form>
        </Ventana>
      )}

    </section>
  );
}
