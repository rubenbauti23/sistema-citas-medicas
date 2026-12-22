const trazos = {
  inicio: "M3 10 12 3l9 7v10H15v-7H9v7H3Z",
  persona: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0",
  grupo: "M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21a8 6 0 0 1 16 0M17 5a3 3 0 0 1 0 6m1 4q4 1 4 5",
  doctora: "M4 4v6a5 5 0 1 0 10 0V4M4 4h2m8 0h-2M9 15v1a5 5 0 0 0 10 0v-4m2-2a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  cuenta: "M5 5h14q2 0 2 2v12H3V7q0-2 2-2ZM11 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM6 16q3-3 6 0M15 10h3m-3 4h2",
  campana: "M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 2 4 0",
  menu: "M3 6h18M3 12h18M3 18h18",
  listo: "m4 12 5 5L20 6",
  pausa: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12",
  tabla: "M3 5h18v14H3ZM3 10h18M3 14h18M9 5v14",
  buscar: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  ver: "M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  ocultar: "M2 2l20 20M9 5Q16 3 22 12l-3 4M5 8l-3 4q6 9 13 6",
  mas: "M12 4v16M4 12h16",
  editar: "M4 16 16 4q1-1 2 0l2 2q1 1 0 2L8 20H4ZM14 6l4 4",
  actualizar: "M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6M4 14a8 8 0 0 0 14 3l3-3m0 6v-6h-6",
  anterior: "m14.5 6-6 6 6 6", siguiente: "m9.5 6 6 6-6 6",
  abajo: "m6 9 6 6 6-6", cerrar: "M6 6l12 12M6 18 18 6",
  reloj: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3.5 2",
  calendario: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-13 5h.1m3.9 0h.1m3.9 0h.1",
  filtro: "M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  salir: "M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5",
  candado: "M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 0 1 10 0v3m-5 4v3",
  flecha: "M5 12h14m-6-6 6 6-6 6",
};

export function Icono({ nombre, tam = 20 }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={trazos[nombre]} />
    </svg>
  );
}
