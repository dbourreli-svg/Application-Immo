import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { Installation } from '../../types';
import { PvMarker } from './PvMarker';
import { PvLegend } from './PvLegend';

/** Centre approximatif des Hauts-de-France, le temps que les données arrivent. */
const CENTRE_DEFAUT: [number, number] = [49.85, 2.85];
const ZOOM_DEFAUT = 8;

function AjusterVue({
  installations,
  selectionnee,
}: {
  installations: Installation[];
  selectionnee: Installation | null;
}) {
  const carte = useMap();

  // Premier cadrage : toute la région, une seule fois. La recherche ne doit pas
  // recadrer la carte à chaque lettre tapée, d'où le drapeau.
  const cadrageFait = useRef(false);
  useEffect(() => {
    if (cadrageFait.current || installations.length === 0) return;
    cadrageFait.current = true;
    carte.fitBounds(
      installations.map((i) => [i.lat, i.lon] as [number, number]),
      { padding: [40, 40] },
    );
  }, [carte, installations]);

  // Sélection d'une centrale : on va la voir de près.
  useEffect(() => {
    if (!selectionnee) return;
    carte.flyTo([selectionnee.lat, selectionnee.lon], Math.max(carte.getZoom(), 13), {
      duration: 0.7,
    });
  }, [carte, selectionnee]);

  return null;
}

interface Props {
  installations: Installation[];
  selectionnee: Installation | null;
  onSelectionner: (id: string) => void;
}

export function PvMap({ installations, selectionnee, onSelectionner }: Props) {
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
        {installations.map((installation) => (
          <PvMarker
            key={installation.id}
            installation={installation}
            selectionnee={selectionnee?.id === installation.id}
            onSelectionner={onSelectionner}
          />
        ))}
        <AjusterVue installations={installations} selectionnee={selectionnee} />
      </MapContainer>
      <PvLegend />
    </div>
  );
}
