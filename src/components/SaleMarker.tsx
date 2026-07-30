import { CircleMarker, Popup } from 'react-leaflet';
import type { Vente } from '../types';
import {
  LIBELLES_TYPE,
  formaterDate,
  formaterPrix,
  formaterPrixM2,
  formaterSurface,
} from '../utils/format';
import { COULEURS_TYPE } from '../utils/couleurs';

export function SaleMarker({ vente }: { vente: Vente }) {
  const couleur = COULEURS_TYPE[vente.type] ?? COULEURS_TYPE.autre;

  return (
    <CircleMarker
      center={[vente.lat, vente.lon]}
      radius={6}
      pathOptions={{ color: '#ffffff', weight: 1.5, fillColor: couleur, fillOpacity: 0.85 }}
    >
      <Popup>
        <div className="popup">
          <p className="popup-prix">{formaterPrix(vente.prix)}</p>
          <p className="popup-type">
            <span className="pastille" style={{ backgroundColor: couleur }} />
            {LIBELLES_TYPE[vente.type]}
            {vente.pieces ? ` · ${vente.pieces} pièce${vente.pieces > 1 ? 's' : ''}` : ''}
            {vente.surface ? ` · ${formaterSurface(vente.surface)}` : ''}
          </p>
          {vente.prixM2 && <p className="popup-ligne">{formaterPrixM2(vente.prixM2)} habitable</p>}
          {vente.prixM2Terrain && (
            <p className="popup-ligne">{formaterPrixM2(vente.prixM2Terrain)} de terrain</p>
          )}
          {vente.surfaceTerrain && (
            <p className="popup-ligne">Terrain : {formaterSurface(vente.surfaceTerrain)}</p>
          )}
          <p className="popup-adresse">
            {vente.adresse ?? 'Adresse non communiquée'}
            <br />
            {vente.codePostal} {vente.communeNom}
          </p>
          <p className="popup-date">Vendu le {formaterDate(vente.date)}</p>
        </div>
      </Popup>
    </CircleMarker>
  );
}
