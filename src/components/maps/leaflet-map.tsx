"use client";

import React, { useEffect, useRef } from "react";

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  color?: "purple" | "critical" | "warning" | "success" | "pink" | "blue";
  isSimulated?: boolean;
}

export interface MapCircleItem {
  id: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  color: string;
  label?: string;
}

export interface MapPolylineItem {
  id: string;
  points: Array<[number, number]>;
  color?: string;
  dashed?: boolean;
  label?: string;
}

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarkerItem[];
  circles?: MapCircleItem[];
  polylines?: MapPolylineItem[];
  interactivePin?: boolean;
  onPinMove?: (lat: number, lng: number) => void;
  heightClassName?: string;
  ariaLabel?: string;
}

const COLOR_HEX: Record<NonNullable<MapMarkerItem["color"]>, string> = {
  purple: "#6F45A8",
  critical: "#B91C1C",
  warning: "#B45309",
  success: "#146C43",
  pink: "#DB2777",
  blue: "#2563EB",
};

export function LeafletMap({
  center = [16.9891, 82.2475],
  zoom = 9,
  markers = [],
  circles = [],
  polylines = [],
  interactivePin = false,
  onPinMove,
  heightClassName = "h-[360px]",
  ariaLabel = "Interactive humanitarian logistics map",
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);
  const onPinMoveRef = useRef(onPinMove);

  useEffect(() => {
    onPinMoveRef.current = onPinMove;
  }, [onPinMove]);

  useEffect(() => {
    let active = true;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!active || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      if (interactivePin) {
        map.on("click", (e) => {
          onPinMoveRef.current?.(
            Number(e.latlng.lat.toFixed(6)),
            Number(e.latlng.lng.toFixed(6))
          );
        });
      }
    }

    init();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    async function renderLayers() {
      if (!mapRef.current || !layerGroupRef.current) return;
      const L = await import("leaflet");
      const group = layerGroupRef.current;
      group.clearLayers();

      for (const c of circles) {
        const circle = L.circle([c.lat, c.lng], {
          radius: c.radiusMeters,
          color: c.color,
          fillColor: c.color,
          fillOpacity: 0.14,
          weight: 2,
        });
        if (c.label) {
          circle.bindPopup(`<strong>${escapeHtml(c.label)}</strong>`);
        }
        circle.addTo(group);
      }

      for (const line of polylines) {
        if (line.points.length < 2) continue;
        const poly = L.polyline(line.points, {
          color: line.color ?? "#6F45A8",
          weight: 4,
          opacity: 0.88,
          dashArray: line.dashed ? "8 6" : undefined,
        });
        if (line.label) {
          poly.bindPopup(`<strong>${escapeHtml(line.label)}</strong>`);
        }
        poly.addTo(group);
      }

      for (const m of markers) {
        const fill = COLOR_HEX[m.color ?? "purple"];
        const circleMarker = L.circleMarker([m.lat, m.lng], {
          radius: 9,
          color: "#ffffff",
          weight: 2.5,
          fillColor: fill,
          fillOpacity: 0.95,
        });
        const simTag = m.isSimulated
          ? `<div style="margin-top:4px;font-size:11px;color:#6F45A8;font-weight:600;">[SIMULATED DEMO]</div>`
          : "";
        circleMarker.bindPopup(
          `<div style="font-family:sans-serif;min-width:150px;">
            <strong style="color:#292235;">${escapeHtml(m.title)}</strong>
            ${m.subtitle ? `<div style="font-size:12px;color:#665B72;margin-top:2px;">${escapeHtml(m.subtitle)}</div>` : ""}
            ${simTag}
          </div>`
        );
        circleMarker.addTo(group);
      }
    }

    renderLayers();
  }, [markers, circles, polylines]);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, zoom, { animate: false });
    }
  }, [center, zoom]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className={`w-full rounded-2xl border border-[#DCC8FA] overflow-hidden bg-[#EDE1FF]/30 ${heightClassName}`}
    />
  );
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
