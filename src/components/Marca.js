import Image from "next/image";
import s from "./Marca.module.css";

export default function Marca({ completa = false }) {
  return (
    <span className={completa ? s.completa : s.compacta}>
      <Image src="/rehabimed.webp" width={720} height={382} alt="REHABIMED" unoptimized loading="eager" />
    </span>
  );
}
