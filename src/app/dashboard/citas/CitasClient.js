
"use client";

import { Icono } from "@/components/Icono";

import { useCallback, useEffect, useMemo, useState } from "react";
import Campo from "../Campo";
import { Ventana, useConfirmar } from "../Ventana";
import styles from "../gestion.module.css";

const formularioInicial = {
  fecha: new Date().toLocaleDateString("en-CA"),
  hora: "09:00",
  motivo: "",
  idDoctora: "",
  idPaciente: "",
};

const pacienteInicial = {
  nombre: "",
  paterno: "",
  materno: "",
};

function fechaTexto(fecha) {
  return new Date(fecha).toISOString().slice(0, 10);
}

function horaTexto(hora) {
  const fecha = new Date(hora);
  return `${String(fecha.getUTCHours()).padStart(2, "0")}:${String(
    fecha.getUTCMinutes()
  ).padStart(2, "0")}`;
}

function nombreCompleto(persona) {
  return `${persona.nombre} ${persona.paterno} ${persona.materno}`.trim();
}

function fechaLegible(fecha) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function obtenerEstado(estado) {
  const estados = {
    PROGRAMADA: "Programada",
    REPROGRAMADA: "Reprogramada",
    CANCELADA: "Cancelada",
    ATENDIDA: "Atendida",
  };

  return estados[estado] || estado;
}

export default function CitasClient() {
  const confirmar = useConfirmar();
  const [citas, setCitas] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [doctoras, setDoctoras] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [vista, setVista] = useState("calendario");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroDoctora, setFiltroDoctora] = useState("");

  const [fechaSeleccionada, setFechaSeleccionada] = useState(
    new Date().toLocaleDateString("en-CA")
  );

  const [mesActual, setMesActual] = useState(() => {
    const fecha = new Date();
    return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
  });

  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarPacienteNuevo, setMostrarPacienteNuevo] = useState(false);
  const [citaEditando, setCitaEditando] = useState(null);

  const [formulario, setFormulario] = useState(formularioInicial);
  const [nuevoPaciente, setNuevoPaciente] = useState(pacienteInicial);

  const [cargandoGuardar, setCargandoGuardar] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);

      const [respuestaCitas, respuestaPacientes, respuestaDoctoras] =
        await Promise.all([
          fetch("/api/citas"),
          fetch("/api/pacientes"),
          fetch("/api/doctoras"),
        ]);

      if (
        !respuestaCitas.ok ||
        !respuestaPacientes.ok ||
        !respuestaDoctoras.ok
      ) {
        throw new Error("No se pudieron cargar los datos de la agenda.");
      }

      const [datosCitas, datosPacientes, datosDoctoras] =
        await Promise.all([
          respuestaCitas.json(),
          respuestaPacientes.json(),
          respuestaDoctoras.json(),
        ]);

      setCitas(datosCitas.citas || []);
      setPacientes(datosPacientes.pacientes || []);
      setDoctoras(datosDoctoras.doctoras || []);
    } catch (error) {
      setError(error.message || "Ocurrió un error al cargar los datos.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const inicio = window.setTimeout(cargarDatos, 0);
    return () => window.clearTimeout(inicio);
  }, [cargarDatos]);

  const citasFiltradas = useMemo(() => {
    return citas.filter((cita) => {
      const texto = busqueda.toLowerCase();

      const coincideBusqueda =
        !texto ||
        nombreCompleto(cita.Paciente).toLowerCase().includes(texto) ||
        nombreCompleto(cita.Doctora).toLowerCase().includes(texto) ||
        cita.motivo.toLowerCase().includes(texto);

      const coincideEstado =
        !filtroEstado || cita.estado === filtroEstado;

      const coincideDoctora =
        !filtroDoctora ||
        String(cita.idDoctora) === filtroDoctora;

      return coincideBusqueda && coincideEstado && coincideDoctora;
    });
  }, [citas, busqueda, filtroEstado, filtroDoctora]);

  const citasDelDia = useMemo(() => {
    return citasFiltradas.filter(
      (cita) => fechaTexto(cita.fecha) === fechaSeleccionada
    );
  }, [citasFiltradas, fechaSeleccionada]);

  const estadisticas = useMemo(() => ({
    total: citas.length,
    programadas: citas.filter(
      (cita) => cita.estado === "PROGRAMADA" ||
                cita.estado === "REPROGRAMADA"
    ).length,
    atendidas: citas.filter(
      (cita) => cita.estado === "ATENDIDA"
    ).length,
    canceladas: citas.filter(
      (cita) => cita.estado === "CANCELADA"
    ).length,
  }), [citas]);

  function abrirNuevaCita() {
    setCitaEditando(null);
    setFormulario({
      ...formularioInicial,
      fecha: fechaSeleccionada,
    });
    setNuevoPaciente(pacienteInicial);
    setMostrarPacienteNuevo(false);
    setError("");
    setMostrarModal(true);
  }

  function abrirEdicion(cita) {
    setCitaEditando(cita);

    setFormulario({
      fecha: fechaTexto(cita.fecha),
      hora: horaTexto(cita.hora),
      motivo: cita.motivo,
      idDoctora: String(cita.idDoctora),
      idPaciente: String(cita.idPaciente),
    });

    setMostrarPacienteNuevo(false);
    setError("");
    setMostrarModal(true);
  }

  function cerrarModal() {
    if (cargandoGuardar) return;

    setMostrarModal(false);
    setMostrarPacienteNuevo(false);
    setCitaEditando(null);
    setError("");
  }

  function cambiarCampo(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  function cambiarPaciente(evento) {
    const { name, value } = evento.target;

    setNuevoPaciente((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  async function registrarPacienteRapido(evento) {
    evento.preventDefault();
    if (cargandoGuardar) return;
    setCargandoGuardar(true);
    setError("");

    try {
      const respuesta = await fetch("/api/pacientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevoPaciente),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "No se pudo registrar el paciente.");
      }

      const pacienteCreado = resultado.paciente;

      if (!pacienteCreado?.idPaciente) {
        throw new Error("El paciente se registró, pero no se recibió su identificador.");
      }

      setPacientes((anteriores) => [...anteriores, pacienteCreado]);

      setFormulario((anterior) => ({
        ...anterior,
        idPaciente: String(pacienteCreado.idPaciente),
      }));

      setNuevoPaciente(pacienteInicial);
      setMostrarPacienteNuevo(false);
      setExito("Paciente registrado y seleccionado correctamente.");

    } catch (error) {
      setError(error.message);
    } finally {
      setCargandoGuardar(false);
    }
  }

  async function guardarCita(evento) {
    evento.preventDefault();
    setError("");
    setExito("");
    if (mostrarPacienteNuevo || cargandoGuardar) return;

    if (
      !formulario.fecha ||
      !formulario.hora ||
      !formulario.motivo.trim() ||
      !formulario.idDoctora ||
      !formulario.idPaciente
    ) {
      setError("Completa todos los campos de la cita.");
      return;
    }

    try {
      setCargandoGuardar(true);

      const url = citaEditando
        ? `/api/citas/${citaEditando.idCita}`
        : "/api/citas";

      const respuesta = await fetch(url, {
        method: citaEditando ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formulario,
          idDoctora: Number(formulario.idDoctora),
          idPaciente: Number(formulario.idPaciente),
        }),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "No se pudo guardar la cita.");
      }

      await cargarDatos();

      setFechaSeleccionada(formulario.fecha);
      setMesActual(
        new Date(
          Number(formulario.fecha.slice(0, 4)),
          Number(formulario.fecha.slice(5, 7)) - 1,
          1
        )
      );

      setMostrarModal(false);
      setCitaEditando(null);
      setExito(resultado.mensaje);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargandoGuardar(false);
    }
  }

  async function cambiarEstado(cita, nuevoEstado) {
    const acciones = {
      CANCELADA: "cancelar esta cita",
      ATENDIDA: "marcar esta cita como atendida",
    };

    if (!(await confirmar(`¿Deseas ${acciones[nuevoEstado]}?`))) return;

    setError("");
    setExito("");

    try {
      const respuesta = await fetch(`/api/citas/${cita.idCita}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado }),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || "No se pudo actualizar la cita.");
      }

      await cargarDatos();
      setExito(resultado.mensaje);
    } catch (error) {
      setError(error.message);
    }
  }

  function cambiarMes(direccion) {
    setMesActual((anterior) =>
      new Date(
        anterior.getFullYear(),
        anterior.getMonth() + direccion,
        1
      )
    );
  }

  const calendario = useMemo(() => {
    const anio = mesActual.getFullYear();
    const mes = mesActual.getMonth();

    const primerDia = new Date(anio, mes, 1);
    const desplazamiento = (primerDia.getDay() + 6) % 7;
    const cantidadDias = new Date(anio, mes + 1, 0).getDate();

    return Array.from(
      { length: Math.ceil((desplazamiento + cantidadDias) / 7) * 7 },
      (_, indice) => {
        const dia = indice - desplazamiento + 1;

        if (dia < 1 || dia > cantidadDias) return null;

        const fecha = [
          anio,
          String(mes + 1).padStart(2, "0"),
          String(dia).padStart(2, "0"),
        ].join("-");

        const cantidad = citasFiltradas.filter(
          (cita) => fechaTexto(cita.fecha) === fecha
        ).length;

        return { dia, fecha, cantidad };
      }
    );
  }, [mesActual, citasFiltradas]);

  const pacientesActivos = pacientes.filter(
    (paciente) => paciente.estado === "ACTIVO"
  );

  const doctorasActivas = doctoras.filter(
    (doctora) => doctora.estado === "ACTIVO"
  );

  return (
    <div className={styles.contenedor}>
      <div className={styles.encabezado}>
        <div>
          <span className={styles.etiqueta}>GESTIÓN MÉDICA</span>
          <h1>Agenda de citas</h1>
          <p>Administra y organiza las consultas del consultorio.</p>
        </div>

        <button
          className={styles.botonPrincipal}
          onClick={abrirNuevaCita}
        >
          + Nueva cita
        </button>
      </div>

      {error && !mostrarModal && (
        <div className={`${styles.alerta} ${styles.alertaError}`} role="alert">{error}</div>
      )}

      {exito && (
        <div className={`${styles.alerta} ${styles.alertaExito}`} role="status">
          {exito}
          <button onClick={() => setExito("")}>×</button>
        </div>
      )}

      <div className={styles.estadisticas}>
        <TarjetaEstadistica icono="calendario" titulo="Total de citas" valor={estadisticas.total} />
        <TarjetaEstadistica icono="reloj" titulo="Pendientes" valor={estadisticas.programadas} />
        <TarjetaEstadistica icono="listo" titulo="Atendidas" valor={estadisticas.atendidas} />
        <TarjetaEstadistica icono="cerrar" titulo="Canceladas" valor={estadisticas.canceladas} />
      </div>

      <section className={styles.panel}>
        <div className={styles.panelEncabezado}>
          <div>
            <h2>Agenda del consultorio</h2>
            <p>Consulta y administra las citas registradas.</p>
          </div>

          <div className={styles.selectorVistas}>
            <button
              className={vista === "calendario" ? styles.vistaActiva : ""}
              onClick={() => setVista("calendario")}
            >
              <Icono nombre="calendario" tam={18} /> Calendario
            </button>
            <button
              className={vista === "tabla" ? styles.vistaActiva : ""}
              onClick={() => setVista("tabla")}
            >
              <Icono nombre="tabla" tam={18} /> Tabla
            </button>
          </div>
        </div>

        <div className={styles.filtrosCitas}>
          <input
            className={styles.busqueda}
            placeholder="Buscar paciente, doctora o motivo..."
            aria-label="Buscar en citas"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

          <select
            aria-label="Doctora"
            value={filtroDoctora}
            onChange={(e) => setFiltroDoctora(e.target.value)}
          >
            <option value="">Todas las doctoras</option>
            {doctoras.map((doctora) => (
              <option key={doctora.idDoctora} value={doctora.idDoctora}>
                {nombreCompleto(doctora)}
              </option>
            ))}
          </select>

          <select
            aria-label="Estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="PROGRAMADA">Programada</option>
            <option value="REPROGRAMADA">Reprogramada</option>
            <option value="ATENDIDA">Atendida</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </div>

        {cargando ? (
          <div className={styles.estadoVacio}>Cargando agenda...</div>
        ) : vista === "calendario" ? (
          <div className={styles.calendario}>
            <div className={styles.calendarioEncabezado}>
              <button aria-label="Mes anterior" onClick={() => cambiarMes(-1)}><Icono nombre="anterior" /></button>
              <h3>
                {mesActual.toLocaleDateString("es-BO", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>
              <button aria-label="Mes siguiente" onClick={() => cambiarMes(1)}><Icono nombre="siguiente" /></button>
            </div>

            <div className={styles.diasSemana}>
              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((dia) => (
                <div key={dia}>{dia}</div>
              ))}
            </div>

            <div className={styles.diasCalendario}>
              {calendario.map((dia, indice) => (
                <button
                  key={indice}
                  disabled={!dia}
                  aria-pressed={dia?.fecha === fechaSeleccionada}
                  aria-label={dia ? `${fechaLegible(dia.fecha)}, ${dia.cantidad} citas` : undefined}
                  className={`${styles.diaCalendario} ${
                    dia?.fecha === fechaSeleccionada ? styles.diaSeleccionado : ""
                  }`}
                  onClick={() => dia && setFechaSeleccionada(dia.fecha)}
                >
                  {dia && (
                    <>
                      <span>{dia.dia}</span>
                      {dia.cantidad > 0 && (
                        <small>{dia.cantidad}<span> cita{dia.cantidad !== 1 ? "s" : ""}</span></small>
                      )}
                    </>
                  )}
                </button>
              ))}
            </div>

            <div className={styles.citasDia}>
              <div className={styles.citasDiaEncabezado}>
                <div>
                  <h3>Citas del día</h3>
                  <p>{fechaLegible(fechaSeleccionada)}</p>
                </div>
                <button
                  className={styles.botonSecundario}
                  onClick={abrirNuevaCita}
                >
                  + Agregar cita
                </button>
              </div>

              {citasDelDia.length === 0 ? (
                <div className={styles.estadoVacio}>
                  No hay citas registradas para este día.
                </div>
              ) : (
                <div className={styles.listaCitas}>
                  {citasDelDia
                    .slice()
                    .sort((a, b) => horaTexto(a.hora).localeCompare(horaTexto(b.hora)))
                    .map((cita) => (
                      <TarjetaCita
                        key={cita.idCita}
                        cita={cita}
                        onEditar={abrirEdicion}
                        onEstado={cambiarEstado}
                      />
                    ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className={styles.tablaContenedor}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Paciente</th>
                  <th>Doctora</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {citasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan="6" className={styles.estadoVacio}>
                      No se encontraron citas.
                    </td>
                  </tr>
                ) : (
                  citasFiltradas.map((cita) => (
                    <tr key={cita.idCita}>
                      <td>
                        <strong>{fechaLegible(fechaTexto(cita.fecha))}</strong>
                        <small className={styles.horaTabla}>{horaTexto(cita.hora)}</small>
                      </td>
                      <td>{nombreCompleto(cita.Paciente)}</td>
                      <td>{nombreCompleto(cita.Doctora)}</td>
                      <td>{cita.motivo}</td>
                      <td>
                        <InsigniaEstado estado={cita.estado} />
                      </td>
                      <td>
                        <div className={styles.accionesCita}>
                          {cita.estado !== "CANCELADA" &&
                           cita.estado !== "ATENDIDA" && (
                            <>
                              <button onClick={() => abrirEdicion(cita)}>
                                Editar
                              </button>
                              <button onClick={() => cambiarEstado(cita, "ATENDIDA")}>
                                Atendida
                              </button>
                              <button
                                className={styles.accionCancelar}
                                onClick={() => cambiarEstado(cita, "CANCELADA")}
                              >
                                Cancelar
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {mostrarModal && (
        <Ventana cerrar={cerrarModal} icono="calendario">
            <div className={styles.modalEncabezado}>
              <div>
                <span className={styles.etiqueta}>AGENDA</span>
                <h2 id="titulo-modal">{citaEditando ? "Editar cita" : "Nueva cita médica"}</h2>
                <p>Completa la información de la consulta.</p>
              </div>
              <button aria-label="Cerrar ventana" className={styles.cerrarModal} onClick={cerrarModal}>
                <Icono nombre="cerrar" />
              </button>
            </div>

            {mostrarPacienteNuevo && (
              <form id="alta-rapida" onSubmit={registrarPacienteRapido} />
            )}
            <form onSubmit={guardarCita}>
              <div className={styles.campos}>
                <label>
                  Paciente
                  <Campo as="select"
                    name="idPaciente"
                    disabled={mostrarPacienteNuevo}
                    value={formulario.idPaciente}
                    onChange={cambiarCampo}
                    required
                  >
                    <option value="">Seleccionar paciente</option>
                    {pacientesActivos.map((paciente) => (
                      <option key={paciente.idPaciente} value={paciente.idPaciente}>
                        {nombreCompleto(paciente)}
                      </option>
                    ))}
                  </Campo>
                </label>

                {!mostrarPacienteNuevo && (
                  <button
                    type="button"
                    className={styles.botonAgregarPaciente}
                    onClick={() => {
                      setError("");
                      setMostrarPacienteNuevo(true);
                    }}
                  >
                    + Registrar paciente nuevo
                  </button>
                )}

                {mostrarPacienteNuevo && (
                  <div className={styles.nuevoPaciente}>
                    <div className={styles.nuevoPacienteEncabezado}>
                      <strong>Registro rápido de paciente</strong>
                      <button
                        type="button"
                        disabled={cargandoGuardar}
                        onClick={() => { setMostrarPacienteNuevo(false); setError(""); }}
                      >
                        Cerrar
                      </button>
                    </div>

                    {error && <div className={styles.errorModal} role="alert">{error}</div>}
                    <label>
                      Nombre
                      <Campo form="alta-rapida"
                        disabled={cargandoGuardar}
                        name="nombre"
                        value={nuevoPaciente.nombre}
                        onChange={cambiarPaciente}
                        maxLength={50}
                        required
                      />
                    </label>

                    <label>
                      Apellido paterno
                      <Campo form="alta-rapida"
                        disabled={cargandoGuardar}
                        name="paterno"
                        value={nuevoPaciente.paterno}
                        onChange={cambiarPaciente}
                        maxLength={50}
                        required
                      />
                    </label>

                    <label>
                      Apellido materno
                      <Campo form="alta-rapida"
                        disabled={cargandoGuardar}
                        name="materno"
                        value={nuevoPaciente.materno}
                        onChange={cambiarPaciente}
                        maxLength={50}
                        required
                      />
                    </label>

                    <button
                      type="submit"
                      form="alta-rapida"
                      disabled={cargandoGuardar}
                      className={styles.botonPrincipal}
                    >
                      {cargandoGuardar ? "Guardando…" : "Guardar y seleccionar paciente"}
                    </button>
                  </div>
                )}

                <label>
                  Doctora
                  <Campo as="select"
                    name="idDoctora"
                    value={formulario.idDoctora}
                    onChange={cambiarCampo}
                    required
                  >
                    <option value="">Seleccionar doctora</option>
                    {doctorasActivas.map((doctora) => (
                      <option key={doctora.idDoctora} value={doctora.idDoctora}>
                        {nombreCompleto(doctora)}
                      </option>
                    ))}
                  </Campo>
                </label>

                <div className={styles.camposFechaHora}>
                  <label>
                    Fecha
                    <Campo
                      type="date"
                      name="fecha"
                      value={formulario.fecha}
                      onChange={cambiarCampo}
                      required
                    />
                  </label>

                  <label>
                    Hora
                    <Campo
                      type="time"
                      name="hora"
                      value={formulario.hora}
                      onChange={cambiarCampo}
                      required
                    />
                  </label>
                </div>

                <label>
                  Motivo de consulta
                  <Campo as="textarea"
                    name="motivo"
                    value={formulario.motivo}
                    onChange={cambiarCampo}
                    rows={3}
                    placeholder="Describe brevemente el motivo de la consulta..."
                    required
                  />
                </label>
              </div>

              {error && !mostrarPacienteNuevo && <div className={styles.errorModal} role="alert">{error}</div>}

              <div className={styles.modalAcciones}>
                <button
                  type="button"
                  className={styles.botonSecundario}
                  onClick={cerrarModal}
                  disabled={cargandoGuardar}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={styles.botonPrincipal}
                  disabled={cargandoGuardar || mostrarPacienteNuevo}
                >
                  {cargandoGuardar
                    ? "Guardando..."
                    : citaEditando
                      ? "Guardar cambios"
                      : "Registrar cita"}
                </button>
              </div>
            </form>
        </Ventana>
      )}
    </div>
  );
}

function TarjetaEstadistica({ titulo, valor, icono }) {
  return (
    <div className={styles.tarjetaEstadistica}>
      <div className={styles.iconoEstadistica}><Icono nombre={icono} /></div>
      <div><span>{titulo}</span><strong>{valor}</strong></div>
    </div>
  );
}

function InsigniaEstado({ estado }) {
  const clase = {
    PROGRAMADA: styles.estadoProgramada,
    REPROGRAMADA: styles.estadoReprogramada,
    CANCELADA: styles.estadoCancelada,
    ATENDIDA: styles.estadoAtendida,
  }[estado];

  return (
    <span className={`${styles.insigniaEstado} ${clase || ""}`}>
      {obtenerEstado(estado)}
    </span>
  );
}

function TarjetaCita({ cita, onEditar, onEstado }) {
  const finalizada =
    cita.estado === "CANCELADA" || cita.estado === "ATENDIDA";

  return (
    <div className={styles.tarjetaCita}>
      <div className={styles.horaCita}>
        {horaTexto(cita.hora)}
      </div>

      <div className={styles.detalleCita}>
        <strong>Paciente: {nombreCompleto(cita.Paciente)}</strong>
        <span>Dra. {nombreCompleto(cita.Doctora)}</span>
        <small>Motivo: {cita.motivo}</small>
      </div>

      <InsigniaEstado estado={cita.estado} />

      {!finalizada && (
        <div className={styles.accionesCita}>
          <button onClick={() => onEditar(cita)}>Editar</button>
          <button onClick={() => onEstado(cita, "ATENDIDA")}>Atendida</button>
          <button
            className={styles.accionCancelar}
            onClick={() => onEstado(cita, "CANCELADA")}
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
