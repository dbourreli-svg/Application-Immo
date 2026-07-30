import type { TypePv } from '../../types';
import { COULEURS_TYPE_PV, COULEUR_PROJET, LIBELLES_TYPE_PV } from '../../utils/pv';

const ORDRE: TypePv[] = ['toiture', 'ombriere', 'sol', 'inconnu'];

export function PvLegend() {
  return (
    <div className="legende">
      {ORDRE.map((type) => (
        <span key={type} className="legende-item">
          <span className="pastille" style={{ backgroundColor: COULEURS_TYPE_PV[type] }} />
          {LIBELLES_TYPE_PV[type]}
        </span>
      ))}
      <span className="legende-item">
        <span className="pastille pastille--projet" style={{ backgroundColor: COULEUR_PROJET }} />
        Projet à venir
      </span>
      <span className="legende-item legende-note">Taille du rond = puissance</span>
    </div>
  );
}
