import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';
import type { Vente } from '../types';
import { SaleMarker } from './SaleMarker';
import { Legend } from './Legend';

const CENTRE_DEFAUT: [number, number] = [43.48, 3.82];
const ZOOM_DEFAUT = 11;

function AjusterVue({ ventes, cle }: { ventes: Vente[]; cle: string }) {
  const carte = useMap();

  useEffect(() => {
    if (ventes.length === 0) return;
    const bornes: LatLngBoundsExpression = ventes.map((v) => [v.lat, v.lon] as [number, number]);
    carte.flyToBounds(bornes, { padding: [40, 40], maxZoom: 15, duration: 0.8 });
    // `cle` change à chaque changement de ville : c'est ce qui déclenche le recadrage.
  }, [cle, carte, ventes]);

  return null;
}

export function MapView({ ventes, cle }: { ventes: Vente[]; cle: string }) {
  return (
    <div className="carte-conteneur">
      <MapContainer
        center={CENTRE_DEFAUT}
        zoom={ZOOM_DEFAUT}
        scrollWheelZoom
        className="carte"
        preferCanvas
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {ventes.map((vente) => (
          <SaleMarker key={vente.id} vente={vente} />
        ))}
        <AjusterVue ventes={ventes} cle={cle} />
      </MapContainer>
      <Legend />
    </div>
  );
}
