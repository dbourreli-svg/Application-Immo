import type { Commune } from '../types';
import { formaterNombre, formaterPrixM2 } from '../utils/format';

interface Props {
  communes: Commune[];
  communeSelectionnee: string | null;
  onSelectionner: (code: string | null) => void;
  totalVentes: number;
}

export function CityList({ communes, communeSelectionnee, onSelectionner, totalVentes }: Props) {
  return (
    <nav className="liste-villes" aria-label="Villes">
      <button
        type="button"
        className={`ville ville--toutes ${communeSelectionnee === null ? 'ville--active' : ''}`}
        onClick={() => onSelectionner(null)}
      >
        <span className="ville-nom">Toutes les villes</span>
        <span className="ville-compte">{formaterNombre(totalVentes)} ventes</span>
      </button>

      {communes.map((commune) => (
        <button
          key={commune.code}
          type="button"
          className={`ville ${communeSelectionnee === commune.code ? 'ville--active' : ''}`}
          onClick={() => onSelectionner(commune.code)}
        >
          <span className="ville-nom">{commune.nom}</span>
          <span className="ville-compte">{formaterNombre(commune.nombreVentes)} ventes</span>
          <span className="ville-mediane">
            {commune.medianePrixM2 ? `médiane ${formaterPrixM2(commune.medianePrixM2)}` : '—'}
          </span>
        </button>
      ))}
    </nav>
  );
}
