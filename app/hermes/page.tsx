import type { Metadata } from "next";
import { HermesWorkspace } from "@/components/hermes/hermes-workspace";

export const metadata: Metadata = {
  title: "Hermes AI",
};

export default function HermesPage() {
  return <HermesWorkspace />;
}
