"use client";
import { useEffect, useRef } from "react";
import { SAHIWAL, categoryById } from "@/lib/constants";
import { bandColor } from "@/lib/priority";

export interface MapPin { id: string; lat: number; lng: number; title: string;
  category: string; band?: string; href?: string; sub?: string }

declare global { interface Window { L?: any } }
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
export default function MapView({ pins, height = 380, pick, onPick, center }:
  { pins: MapPin[]; height?: number; pick?: { lat: number; lng: number } | null;
    onPick?: (lat: number, lng: number) => void; center?: { lat: number; lng: number } }) {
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
      for (const p of pins) {
        const c = categoryById(p.category);
        const marker = L2.circleMarker([p.lat, p.lng], {
          radius: 10, color: "#fff", weight: 2,
          fillColor: p.band ? bandColor(p.band) : c.color, fillOpacity: 0.9 });
        marker.bindPopup(`<b>${c.icon} ${p.title}</b><br/>${p.sub || ""}` +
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
  }, [pins, pick]);

  return <div ref={ref} style={{ height }} className="w-full overflow-hidden rounded-2xl border border-pulse-100 bg-pulse-100" />;
}
