"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapMemory = { id: string; title: string; location: string | null; mood: string | null; latitude: number; longitude: number; happenedAt: string; note?: string | null };

const pinIcon = L.divIcon({ className: "lumo-map-pin-wrap", html: '<span class="lumo-map-pin"></span>', iconSize: [24, 24], iconAnchor: [12, 12] });

function MapClick({ onPick }: { onPick?: (point: { latitude: number; longitude: number }) => void }) {
  useMapEvents({ click(event) { onPick?.({ latitude: Number(event.latlng.lat.toFixed(6)), longitude: Number(event.latlng.lng.toFixed(6)) }); } });
  return null;
}
function Recenter({ point }: { point: [number, number] | null }) {
  const map = useMap();
  useEffect(() => { if (point) map.flyTo(point, Math.max(map.getZoom(), 15), { duration: .7 }); }, [map, point]);
  return null;
}

export default function MemoryMap({ memories, selected, onSelect, onPick, center, draftPoint }: {
  memories: MapMemory[]; selected?: string | null; onSelect?: (id: string) => void;
  onPick?: (point: { latitude: number; longitude: number }) => void; center?: [number, number] | null; draftPoint?: { latitude: number; longitude: number } | null;
}) {
  const start = useMemo<[number, number]>(() => center ?? (memories[0] ? [memories[0].latitude, memories[0].longitude] : [20.5937, 78.9629]), []);
  return <MapContainer center={start} zoom={memories.length ? 5 : 4} scrollWheelZoom className="lumo-leaflet-map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
    <MapClick onPick={onPick}/><Recenter point={center ?? null}/>{draftPoint && <Marker position={[draftPoint.latitude, draftPoint.longitude]} icon={pinIcon}><Popup>Selected memory location</Popup></Marker>}
    {memories.map((memory) => <Marker key={memory.id} position={[memory.latitude, memory.longitude]} icon={pinIcon} eventHandlers={{ click: () => onSelect?.(memory.id) }}>
      <Popup><strong>{memory.title}</strong><br/>{memory.location ?? "Saved place"}<br/>{new Date(memory.happenedAt).toLocaleDateString()}</Popup>
    </Marker>)}
  </MapContainer>;
}
