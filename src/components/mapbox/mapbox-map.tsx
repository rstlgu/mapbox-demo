"use client";

import mapboxgl from "mapbox-gl";
import { useEffect, useRef } from "react";

interface MapboxMapProps {
  className?: string;
}

function getMapboxToken(): string {
  return process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
}

export function MapboxMap({ className }: MapboxMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapboxToken = getMapboxToken();
  const mapCenter: [number, number] = [12.5284, 41.9126];

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/rosscript/cmkemrwpt00aj01sddaau5qgr",
      center: mapCenter,
      zoom: 16,
      pitch: 0,
      bearing: 0,
      antialias: true,
      attributionControl: false,
      cooperativeGestures: true,
    });

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);

    mapRef.current = map;

    map.on("style.load", () => {
      map.setConfigProperty("basemap", "lightPreset", "dusk");
    });

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [mapboxToken]);


  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      {!mapboxToken && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black text-center text-sm text-zinc-400">
          Imposta `NEXT_PUBLIC_MAPBOX_TOKEN` per mostrare la mappa.
        </div>
      )}
      <div
        ref={containerRef}
        className="h-full w-full"
      />
    </div>
  );
}



