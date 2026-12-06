"use client";

import { useMemo, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { clusters } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { ClusterCard } from "./cluster-card";

export function ClustersGrid() {
  const [filter, setFilter] = useState("Todos");

  const environments = useMemo(
    () => ["Todos", ...Array.from(new Set(clusters.map((cluster) => cluster.environment)))],
    [],
  );

  const visible = useMemo(
    () =>
      filter === "Todos"
        ? clusters
        : clusters.filter((cluster) => cluster.environment === filter),
    [filter],
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">
          <LayoutGrid className="h-3 w-3" />
          Entornos
        </span>
        {environments.map((environment) => {
          const count =
            environment === "Todos"
              ? clusters.length
              : clusters.filter((cluster) => cluster.environment === environment).length;
          return (
            <button
              key={environment}
              type="button"
              onClick={() => setFilter(environment)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[10.5px] font-medium transition",
                filter === environment
                  ? "border-brand/25 bg-brand/[0.08] text-brand"
                  : "border-white/[0.07] bg-white/[0.025] text-slate-500 hover:border-white/15 hover:text-slate-300",
              )}
            >
              {environment}
              <span className="ml-1.5 font-mono text-[9px] opacity-60">{count}</span>
            </button>
          );
        })}
        <span className="ml-auto text-[10px] text-slate-600">
          {visible.length} de {clusters.length} clústeres
        </span>
      </div>

      <div className="grid animate-fade-up gap-4 lg:grid-cols-2">
        {visible.map((cluster) => (
          <ClusterCard key={cluster.id} cluster={cluster} />
        ))}
      </div>
    </div>
  );
}
