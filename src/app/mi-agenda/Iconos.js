export { Icono } from "@/components/Icono";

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
