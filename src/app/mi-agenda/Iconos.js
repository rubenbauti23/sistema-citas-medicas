const trazos = {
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

export function Estetoscopio() {
  return (
    <svg viewBox="0 0 160 160" fill="none" aria-hidden="true" height="100%">
      <defs>
        <linearGradient id="tubo" x1="20%" y1="5%" x2="70%" y2="100%">
          <stop stopColor="#e5fff1"/><stop offset="1" stopColor="#60d9c6"/>
        </linearGradient>
      </defs>
      <g stroke="#b5f6d9" opacity=".16">
        {[58, 70, 82, 94].map(r => <circle key={r} cx="93" cy="80" r={r}/>)}
      </g>
      <g transform="rotate(14 83 80)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M40 38q-11 0-9 13l5 20c8 27 38 27 46 0l5-20q2-13-9-13"
          stroke="#d4ffeb" strokeWidth="4"/>
        <path d="M37 73c7 24 37 24 44 0M59 92v6c0 37 53 37 53 0V76"
          stroke="#002f37" strokeWidth="11" opacity=".25" transform="translate(2 4)"/>
        <path d="M37 73c7 24 37 24 44 0M59 92v6c0 37 53 37 53 0V76"
          stroke="url(#tubo)" strokeWidth="8"/>
        <path d="M41 38h3m30 0h3" stroke="#94eed1" strokeWidth="10"/>
        <circle cx="112" cy="65" r="16" fill="#95eaca" stroke="#e2fff0" strokeWidth="3"/>
        <circle cx="112" cy="65" r="11" fill="#167974"/>
        <circle cx="112" cy="65" r="6" fill="#b5f7d9"/>
      </g>
      <path d="M32 107v12m-6-6h12m82-82v10m-5-5h10" stroke="#b8f6ce" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="125" cy="123" r="3" fill="#8ee5c8"/>
    </svg>
  );
}
