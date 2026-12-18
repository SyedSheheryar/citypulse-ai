"use client";
import { useEffect, useRef, useState } from "react";
import { SAHIWAL, categoryById } from "@/lib/constants";
import { bandColor } from "@/lib/priority";

export interface MapPin { id: string; lat: number; lng: number; title: string;
  category: string; band?: string; href?: string; sub?: string; weight?: number }

declare global { interface Window { L?: any } }
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] as string));
let leafletPromise: Promise<any> | null = null;
function loadLeaflet(): Promise<any> {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletPromise) leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    s.onload = () => resolve(window.L);
    s.onerror = () => reject(new Error("map failed to load"));
    document.head.appendChild(s);
  });
  return leafletPromise;
}

/** Leaflet + OpenStreetMap. If tiles/CDN are unavailable the issue list
 *  beside the map still works — the map is an enhancement, not a dependency. */
export default function MapView({ pins, height = 380, pick, onPick, center, heatToggle = false }:
  { pins: MapPin[]; height?: number; pick?: { lat: number; lng: number } | null;
    onPick?: (lat: number, lng: number) => void; center?: { lat: number; lng: number };
    heatToggle?: boolean }) {
  const [heat, setHeat] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const pickRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || !ref.current) return;
      if (!mapRef.current) {
        mapRef.current = L.map(ref.current).setView(
          [center?.lat ?? SAHIWAL.lat, center?.lng ?? SAHIWAL.lng], 13);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          { attribution: "© OpenStreetMap contributors", maxZoom: 19 }).addTo(mapRef.current);
        layerRef.current = L.layerGroup().addTo(mapRef.current);
        if (onPick) mapRef.current.on("click", (e: any) => onPick(e.latlng.lat, e.latlng.lng));
      }
      const L2 = window.L;
      layerRef.current.clearLayers();
      if (heat) {
        // Simple heat layer: soft overlapping circles weighted by priority
        // score (or forecast), so clusters glow where faults concentrate.
        for (const p of pins) {
          const w = Math.min(1, Math.max(0.15, (p.weight ?? 50) / 100));
          for (const [r, o] of [[70, 0.10], [46, 0.16], [26, 0.24]] as const) {
            L2.circleMarker([p.lat, p.lng], { radius: r * (0.5 + w), stroke: false,
              fillColor: w > 0.7 ? "#dc2626" : w > 0.45 ? "#ea580c" : "#f59e0b",
              fillOpacity: o }).addTo(layerRef.current);
          }
        }
      }
      for (const p of pins) {
        const c = categoryById(p.category);
        const marker = L2.circleMarker([p.lat, p.lng], {
          radius: 10, color: "#fff", weight: 2,
          fillColor: p.band ? bandColor(p.band) : c.color, fillOpacity: 0.9 });
        marker.bindPopup(`<b>${c.icon} ${esc(p.title)}</b><br/>${esc(p.sub || "")}` +
          (p.href ? `<br/><a href="${p.href}">Open issue →</a>` : ""));
        marker.addTo(layerRef.current);
      }
      if (pickRef.current) { pickRef.current.remove(); pickRef.current = null; }
      if (pick) {
        pickRef.current = L2.marker([pick.lat, pick.lng]).addTo(mapRef.current)
          .bindPopup("Reported location").openPopup();
      }
    }).catch(() => { if (ref.current) ref.current.innerHTML =
      '<div style="padding:1rem" class="text-sm text-slate-500">Map could not load (needs internet). The issue list below still works.</div>'; });
    return () => { cancelled = true; };
  }, [pins, pick, heat]);

  return (
    <div className="relative">
      <div ref={ref} style={{ height }} role="img" aria-label={onPick ? "Map of Sahiwal — tap to drop the report pin" : `Map of Sahiwal with ${pins.length} issue pin${pins.length === 1 ? "" : "s"}`} className="w-full overflow-hidden rounded-2xl border border-line bg-pulse-50 shadow-calm" />
      {heatToggle && (
        <button type="button" onClick={() => setHeat((h) => !h)} aria-pressed={heat}
          aria-label={heat ? "Turn heatmap off" : "Turn heatmap on — shows where faults concentrate"}
          className={"absolute right-3 top-3 z-[500] min-h-[44px] rounded-full px-3.5 py-2 text-[13px] font-bold shadow-calm ring-1 transition " +
            (heat ? "bg-pulse-900 text-white ring-pulse-900" : "bg-white text-pulse-800 ring-line hover:bg-pulse-50")}>
          Heatmap {heat ? "on" : "off"}
        </button>)}
      {heatToggle && heat && (
        <p className="absolute bottom-3 left-3 z-[500] rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-calm ring-1 ring-line">
          Glow = priority concentration (red highest)
        </p>)}
    </div>);
}
