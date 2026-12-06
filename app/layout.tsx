import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: {
    default: "KubePulse — Kubernetes Fleet Intelligence",
    template: "%s · KubePulse",
  },
  description:
    "Monitoriza todos tus clústeres de Kubernetes desde un único panel. Métricas en tiempo real, salud de workloads y un copiloto SRE llamado Hermes.",
  applicationName: "KubePulse",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#05080F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="dark">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
