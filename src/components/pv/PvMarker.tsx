import { CircleMarker } from 'react-leaflet';
import type { Installation } from '../../types';
import { COULEURS_TYPE_PV, COULEUR_PROJET, rayonMarqueur } from '../../utils/pv';

interface Props {
  installation: Installation;
  selectionnee: boolean;
  onSelectionner: (id: string) => void;
}

export function PvMarker({ installation, selectionnee, onSelectionner }: Props) {
  const couleur =
    installation.statut === 'projet' ? COULEUR_PROJET : COULEURS_TYPE_PV[installation.type];

  return (
    <CircleMarker
      center={[installation.lat, installation.lon]}
      radius={rayonMarqueur(installation.puissanceKwc) + (selectionnee ? 4 : 0)}
      pathOptions={{
        color: selectionnee ? '#111827' : '#ffffff',
        weight: selectionnee ? 3 : 1.25,
        fillColor: couleur,
        fillOpacity: installation.statut === 'projet' ? 0.55 : 0.85,
        // Les projets sont en pointillés : ils n'existent pas encore sur le terrain.
        dashArray: installation.statut === 'projet' ? '3 3' : undefined,
      }}
      eventHandlers={{ click: () => onSelectionner(installation.id) }}
    />
  );
}
