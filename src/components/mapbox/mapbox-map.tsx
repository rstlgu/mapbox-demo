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
      addRealTrafficLayers(map);
    });

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [mapboxToken]);

  // Add pulsing CSS
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      @keyframes pulse-danger {
        0% { transform: scale(0.8); opacity: 0.3; }
        50% { transform: scale(1.1); opacity: 0.1; }
        100% { transform: scale(0.8); opacity: 0.3; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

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

function addRealTrafficLayers(map: mapboxgl.Map) {
  map.addSource("mapbox-traffic", {
    type: "vector",
    url: "mapbox://mapbox.mapbox-traffic-v1",
  });

  // Glow Layer (Background)
  map.addLayer({
    id: "traffic-glow",
    type: "line",
    source: "mapbox-traffic",
    "source-layer": "traffic",
    filter: ["match", ["get", "congestion"], ["heavy", "severe"], true, false],
    layout: {
      "line-cap": "round",
      "line-join": "round",
    },
    paint: {
      "line-color": "#ff3b30",
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        12,
        6,
        16,
        14,
        18,
        22,
      ],
      "line-opacity": 0.6,
      "line-blur": 4,
    },
  });

  // Core Layer (Foreground)
  map.addLayer({
    id: "traffic-core",
    type: "line",
    source: "mapbox-traffic",
    "source-layer": "traffic",
    filter: ["match", ["get", "congestion"], ["heavy", "severe"], true, false],
    layout: {
      "line-cap": "round",
      "line-join": "round",
    },
    paint: {
      "line-color": "#ff3b30",
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        12,
        2,
        16,
        4,
        18,
        6,
      ],
      "line-opacity": 1,
    },
  });
}


function hideUnneededLayers(map: mapboxgl.Map) {
  const layers = map.getStyle().layers ?? [];
  const hiddenLayerMatches = [
    /road-number-shield/i,
    /road-shield/i,
    /motorway-shield/i,
    /highway-shield/i,
    /exit-shield/i,
    /road-number/i,
    /shield/i,
  ];

  layers.forEach((layer) => {
    if (!layer.id) return;
    if (!hiddenLayerMatches.some((matcher) => matcher.test(layer.id))) return;
    map.setLayoutProperty(layer.id, "visibility", "none");
  });
}

function applyAppleLikeTheme(map: mapboxgl.Map) {
  const layers = map.getStyle().layers ?? [];

  layers.forEach((layer) => {
    const id = layer.id ?? "";

    if (layer.type === "background") {
      map.setPaintProperty(id, "background-color", "#1c1c1e");
      return;
    }

    if (layer.type === "fill") {
      if (/water/i.test(id)) map.setPaintProperty(id, "fill-color", "#252527");
      if (/landcover|landuse|land/i.test(id))
        map.setPaintProperty(id, "fill-color", "#1c1c1e");
      if (/park|green|garden|cemetery|pitch/i.test(id))
        map.setPaintProperty(id, "fill-color", "#222824");
      if (/building/i.test(id)) map.setPaintProperty(id, "fill-color", "#262628");
      if (/building/i.test(id))
        map.setPaintProperty(id, "fill-opacity", 0.9);
    }

    if (layer.type === "fill-extrusion") {
      if (/building/i.test(id)) {
        map.setPaintProperty(id, "fill-extrusion-color", "#2c2c2e");
        map.setPaintProperty(id, "fill-extrusion-opacity", 0.85);
      }
    }

    if (layer.type === "line") {
      if (/waterway/i.test(id)) map.setPaintProperty(id, "line-color", "#252527");
      if (/road|street/i.test(id)) {
        const roadColor = /motorway|trunk/i.test(id)
          ? "#3a3a3c"
          : /primary|secondary/i.test(id)
            ? "#323234"
            : "#2c2c2e";
        map.setPaintProperty(id, "line-color", roadColor);
      }
      if (/bridge/i.test(id)) map.setPaintProperty(id, "line-color", "#3a3a3c");
      if (/traffic|congestion/i.test(id)) {
        map.setLayoutProperty(id, "visibility", "visible");
        map.setFilter(id, ["==", ["get", "congestion"], "severe"]);
        map.setPaintProperty(id, "line-color", getTrafficColorExpression());
        map.setPaintProperty(id, "line-width", [
          "interpolate",
          ["linear"],
          ["zoom"],
          12,
          1,
          16,
          2,
          18,
          3,
        ]);
        map.setPaintProperty(id, "line-opacity", 0.6);
        map.setPaintProperty(id, "line-blur", 0.2);
      }
    }

    if (layer.type === "symbol") {
      if (/poi|place|transit|airport|station/i.test(id)) {
        const poiColor = [
          "match",
          ["get", "maki"],
          ["restaurant", "cafe", "bar"],
          "#ff9f0a",
          ["shop", "grocery"],
          "#30d158",
          ["hospital", "pharmacy"],
          "#ff453a",
          ["park"],
          "#34c759",
          ["airport", "bus", "rail"],
          "#64d2ff",
          "#f2f2f7",
        ] as mapboxgl.Expression;

        map.setPaintProperty(id, "text-color", poiColor);
        map.setPaintProperty(id, "text-halo-color", "#0b0b0c");
        map.setPaintProperty(id, "text-halo-width", 1.2);
        map.setPaintProperty(id, "text-opacity", 1);
        map.setPaintProperty(id, "icon-color", poiColor);
        map.setPaintProperty(id, "icon-opacity", 0.95);
        map.setLayoutProperty(id, "text-allow-overlap", true);
        map.setLayoutProperty(id, "icon-allow-overlap", true);
        map.setLayoutProperty(id, "text-size", [
          "interpolate",
          ["linear"],
          ["zoom"],
          12,
          11,
          16,
          14,
          18,
          16,
        ]);
        map.setLayoutProperty(id, "icon-size", [
          "interpolate",
          ["linear"],
          ["zoom"],
          12,
          0.9,
          16,
          1.05,
          18,
          1.2,
        ]);
      }
      if (/road|street/i.test(id)) {
        map.setPaintProperty(id, "text-color", "#b0b0b6");
        map.setPaintProperty(id, "text-halo-color", "#0b0b0c");
        map.setPaintProperty(id, "text-halo-width", 1);
        map.setPaintProperty(id, "text-opacity", 0.95);
      }
    }
  });
}

function addTrafficGlowLayers(map: mapboxgl.Map) {
  const layers = map.getStyle().layers ?? [];

  layers.forEach((layer) => {
    if (layer.type !== "line") return;
    if (!/traffic|congestion/i.test(layer.id)) return;

    const glowId = `${layer.id}-glow`;
    if (map.getLayer(glowId)) return;

    const source = "source" in layer ? layer.source : undefined;
    if (!source) return;

    map.addLayer(
      {
        id: glowId,
        type: "line",
        source,
        "source-layer": "source-layer" in layer ? layer["source-layer"] : undefined,
        filter: ["==", ["get", "congestion"], "severe"],
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
        paint: {
          "line-color": "#ff453a",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            12,
            6,
            16,
            10,
            18,
            14,
          ],
          "line-opacity": 0.35,
          "line-blur": 3,
        },
      },
      layer.id,
    );
  });
}

function getTrafficColorExpression(): mapboxgl.Expression {
  return [
    "match",
    ["get", "congestion"],
    "low",
    "#facc15",
    "moderate",
    "#ffd60a",
    "heavy",
    "#ff9f0a",
    "severe",
    "#ff453a",
    "#34c759",
  ];
}
