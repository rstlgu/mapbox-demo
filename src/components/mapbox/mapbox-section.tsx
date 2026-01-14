"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

const MapboxMap = dynamic(
  () => import("./mapbox-map").then((mod) => mod.MapboxMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-black text-sm text-zinc-400">
        Caricamento mappa...
      </div>
    ),
  },
);

export function MapboxSection() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center bg-black text-sm text-zinc-400">
          Caricamento mappa...
        </div>
      }
    >
      <MapboxMap />
    </Suspense>
  );
}
