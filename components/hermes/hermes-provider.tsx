"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { HermesSettings } from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/hermes/config";
import { HermesPanel } from "./hermes-panel";
import { HermesSettingsDialog } from "./hermes-settings";

interface HermesContextValue {
  open: boolean;
  clusterId: string;
  settings: HermesSettings;
  settingsOpen: boolean;
  openHermes: (clusterId?: string) => void;
  closeHermes: () => void;
  setClusterId: (clusterId: string) => void;
  setSettings: (settings: HermesSettings) => void;
  setSettingsOpen: (open: boolean) => void;
}

const HermesContext = createContext<HermesContextValue | null>(null);

const STORAGE_KEY = "kubepulse.hermes.settings.v1";

export function HermesProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [clusterId, setClusterId] = useState("fleet");
  const [settings, setSettingsState] = useState<HermesSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<HermesSettings>;
        setSettingsState((current) => ({ ...current, ...parsed }));
      }
    } catch {
      /* ignore malformed settings */
    }
  }, []);

  const setSettings = useCallback((next: HermesSettings) => {
    setSettingsState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage may be unavailable */
    }
  }, []);

  const openHermes = useCallback((nextClusterId?: string) => {
    if (nextClusterId) setClusterId(nextClusterId);
    setOpen(true);
  }, []);

  const closeHermes = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const value = useMemo(
    () => ({
      open,
      clusterId,
      settings,
      settingsOpen,
      openHermes,
      closeHermes,
      setClusterId,
      setSettings,
      setSettingsOpen,
    }),
    [
      open,
      clusterId,
      settings,
      settingsOpen,
      openHermes,
      closeHermes,
      setSettings,
    ],
  );

  return (
    <HermesContext.Provider value={value}>
      {children}
      <HermesPanel />
      <HermesSettingsDialog />
    </HermesContext.Provider>
  );
}

export function useHermes() {
  const context = useContext(HermesContext);
  if (!context) {
    throw new Error("useHermes debe usarse dentro de HermesProvider");
  }
  return context;
}
