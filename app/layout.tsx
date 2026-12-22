import "./estilo.css";
export const metadata = {
  title: "Análisis de mercado | Sistemas UMSS",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
