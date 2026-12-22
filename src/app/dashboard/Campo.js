"use client";

import { useId, useState } from "react";
import { errorCampo } from "@/lib/validar";
import s from "./gestion.module.css";

export default function Campo({ as: Control = "input", ...props }) {
  const [revisado, revisar] = useState(false);
  const id = useId();
  const { name, value, required, disabled, maxLength } = props;
  const mensaje = disabled || (!required && value === "") ? "" : errorCampo(name, value, maxLength);
  const visible = revisado && Boolean(mensaje);

  return (
    <>
      <Control {...props}
        ref={el => el?.setCustomValidity(mensaje)}
        aria-invalid={visible}
        aria-describedby={visible ? id : undefined}
        onBlur={() => revisar(true)}
        onInvalid={e => {
          revisar(true);
          e.preventDefault();
          const primero = Array.from(e.target.form.elements).find(c => c.willValidate && !c.validity.valid);
          if (primero === e.target) primero.focus();
        }}
      />
      {visible && <span id={id} role="alert" className={s.avisoCampo}>{mensaje}</span>}
    </>
  );
}
