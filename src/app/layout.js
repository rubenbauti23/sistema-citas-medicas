import "./globals.css";

export const metadata = {
  title: { default: "REHABIMED", template: "%s · REHABIMED" },
  description: "Centro de Rehabilitación Integral para la Familia",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return <html lang="es"><body>{children}</body></html>;
}
