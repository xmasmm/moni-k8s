"use client";

import { useEffect, useState } from "react";
import { HermesProvider } from "@/components/hermes/hermes-provider";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandPalette } from "./command-palette";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <HermesProvider>
      <div className="relative z-10 min-h-dvh">
        <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-h-dvh flex-col lg:pl-[264px]">
          <Topbar
            onMenu={() => setSidebarOpen(true)}
            onSearch={() => setPaletteOpen(true)}
          />

          <main className="mx-auto w-full max-w-[1560px] flex-1 px-4 pb-12 pt-6 sm:px-6 lg:px-8 lg:pt-8">
            {children}
          </main>

          <footer className="mx-auto flex w-full max-w-[1560px] flex-col items-center justify-between gap-2 border-t border-white/[0.05] px-4 py-4 text-[10px] text-slate-600 sm:flex-row sm:px-6 lg:px-8">
            <span>
              KubePulse · entorno de demostración con datos simulados
            </span>
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-mint" />
                Todos los servicios operativos
              </span>
              <span className="text-slate-700">·</span>
              <span className="font-mono">v0.1.0</span>
            </span>
          </footer>
        </div>

        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      </div>
    </HermesProvider>
  );
}
