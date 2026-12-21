import { verificarAcceso } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { error } = await verificarAcceso(["ADMINISTRADOR"]);
  if (error) return error;
  await prisma.$queryRaw`SELECT 1`;
  return Response.json({ success: true, mensaje: "Conexión con Neon exitosa" });
}
