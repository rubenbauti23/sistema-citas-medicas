import { verificarAcceso } from "@/lib/dal";
import { consultarAgenda } from "@/lib/agenda-doctora";
import { convertirFecha } from "@/lib/validaciones-citas";

export const runtime = "nodejs";

export async function GET(request) {
  try {
    const { error, usuario } = await verificarAcceso(["DOCTORA"]);
    if (error) return error;
    const params = new URL(request.url).searchParams;
    const fecha = params.get("fecha");
    if (params.getAll("fecha").length > 1 || [...params.keys()].some((k) => k !== "fecha") ||
        (fecha !== null && (!convertirFecha(fecha) || fecha < "0101-01-01" || fecha > "9998-12-31"))) {
      return Response.json({ mensaje: "Indica solo una fecha válida." }, { status: 400 });
    }
    return Response.json(await consultarAgenda(usuario, fecha), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ mensaje: "No se pudo consultar la agenda." }, { status: 500 });
  }
}
