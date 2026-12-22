import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  color: string;
  radius?: number;
  label: string;
  sub?: string;
  kind?: "incident" | "volunteer";
};

// Free CARTO key goes in frontend/.env.local. Without a key the map uses OpenStreetMap.
const CARTO_KEY = import.meta.env["VITE_CARTO_KEY"] as string | undefined;
const TILE_URL = CARTO_KEY
  ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`
  : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_CREDIT = CARTO_KEY ? "&copy; OpenStreetMap &copy; CARTO" : "&copy; OpenStreetMap contributors";

// The map is limited to Bogura district (an approximate rectangle around it).
const BOGURA_CENTER: [number, number] = [24.8465, 89.3773];
const BOGURA_BOUNDS: [[number, number], [number, number]] = [[24.52, 88.95], [25.15, 89.8]];

const pinIcon = L.divIcon({
  className: "",
  html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#e11d2e;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

function Picker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e: L.LeafletMouseEvent) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}
function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

export default function MapView({
  points = [],
  pin,
  onPick,
  center = BOGURA_CENTER,
  zoom = 12,
  className = "h-80",
}: {
  points?: MapPoint[];
  pin?: { lat: number; lng: number } | null;
  onPick?: (lat: number, lng: number) => void;
  center?: [number, number];
  zoom?: number;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-lg border border-border ${className}`}>
      <MapContainer center={pin ? [pin.lat, pin.lng] : center} zoom={Math.max(zoom, 10)} minZoom={10} maxBounds={BOGURA_BOUNDS} maxBoundsViscosity={1} className="h-full w-full">
        <TileLayer
          attribution={TILE_CREDIT}
          url={TILE_URL}
        />
        {onPick && <Picker onPick={onPick} />}
        {pin && (
          <>
            <Marker position={[pin.lat, pin.lng]} icon={pinIcon} />
            <Recenter lat={pin.lat} lng={pin.lng} />
          </>
        )}
        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={p.radius ?? (p.kind === "volunteer" ? 6 : 10)}
            pathOptions={{
              color: p.kind === "volunteer" ? "#fff" : p.color,
              weight: p.kind === "volunteer" ? 2 : 3,
              fillColor: p.color,
              fillOpacity: p.kind === "volunteer" ? 0.9 : 0.55,
            }}
          >
            <Popup>
              <strong>{p.label}</strong>
              {p.sub && <div>{p.sub}</div>}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}