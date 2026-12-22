"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Icono } from "@/components/Icono";
import s from "./gestion.module.css";

export function Ventana({ cerrar, icono, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby="titulo-modal" className={s.ventana}
      onCancel={e => { e.preventDefault(); cerrar(); }}
      onClick={e => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className={s.modal}>
        <span className={s.emblema}><Icono nombre={icono} tam={24} /></span>
        {children}
      </div>
    </dialog>
  );
}

const Pregunta = createContext(null);

export function useConfirmar() {
  return useContext(Pregunta);
}

export function Confirmaciones({ children }) {
  const [pregunta, solicitar] = useState(null);

  function confirmar(texto) {
    return new Promise(resolver => solicitar({ texto, resolver }));
  }

  function responder(valor) {
    pregunta.resolver(valor);
    solicitar(null);
  }

  return (
    <Pregunta.Provider value={confirmar}>
      {children}
      {pregunta && (
        <Ventana icono="listo" cerrar={() => responder(false)}>
          <div className={s.modalEncabezado}>
            <h2 id="titulo-modal">Confirmar acción</h2>
          </div>
          <p className={s.pregunta}>{pregunta.texto}</p>
          <div className={s.modalAcciones}>
            <button className={s.botonSecundario} onClick={() => responder(false)}>Volver</button>
            <button className={s.botonPrincipal} onClick={() => responder(true)}>Confirmar</button>
          </div>
        </Ventana>
      )}
    </Pregunta.Provider>
  );
}
