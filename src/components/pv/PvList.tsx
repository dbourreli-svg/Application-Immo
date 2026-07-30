import type { Installation } from '../../types';
import { formaterNombre } from '../../utils/format';
import { COULEURS_TYPE_PV, COULEUR_PROJET, formaterPuissance } from '../../utils/pv';

/** Au-delà, le navigateur rame pour rien : la recherche est là pour affiner. */
const MAX_AFFICHEES = 200;

interface Props {
  installations: Installation[];
  recherche: string;
  onRechercheChange: (valeur: string) => void;
  selectionnee: string | null;
  onSelectionner: (id: string) => void;
}

export function PvList({
  installations,
  recherche,
  onRechercheChange,
  selectionnee,
  onSelectionner,
}: Props) {
  const affichees = installations.slice(0, MAX_AFFICHEES);
  const reste = installations.length - affichees.length;

  return (
    <div className="pv-liste">
      <label className="pv-recherche">
        <span className="pv-recherche-icone" aria-hidden="true">
          🔍
        </span>
        <input
          type="search"
          value={recherche}
          onChange={(evenement) => onRechercheChange(evenement.target.value)}
          placeholder="Nom, commune ou propriétaire…"
          aria-label="Rechercher une centrale"
        />
      </label>

      <p className="pv-liste-compte">
        {formaterNombre(installations.length)} centrale
        {installations.length > 1 ? 's' : ''} · la plus puissante en premier
      </p>

      <nav aria-label="Centrales photovoltaïques">
        {affichees.map((installation) => (
          <button
            key={installation.id}
            type="button"
            className={`pv-ligne ${selectionnee === installation.id ? 'pv-ligne--active' : ''}`}
            onClick={() => onSelectionner(installation.id)}
          >
            <span
              className="pastille"
              style={{
                backgroundColor:
                  installation.statut === 'projet'
                    ? COULEUR_PROJET
                    : COULEURS_TYPE_PV[installation.type],
              }}
            />
            <span className="pv-ligne-puissance">{formaterPuissance(installation.puissanceKwc)}</span>
            <span className="pv-ligne-commune">{installation.communeNom}</span>
            <span className="pv-ligne-nom">
              {installation.proprietaire?.nom ?? installation.nom ?? 'Propriétaire non identifié'}
            </span>
          </button>
        ))}
      </nav>

      {reste > 0 && (
        <p className="pv-liste-reste">
          … et {formaterNombre(reste)} autres. Utilisez la recherche pour affiner, ou le bouton
          « Exporter » pour tout récupérer.
        </p>
      )}

      {installations.length === 0 && (
        <p className="pv-liste-reste">Aucune centrale ne correspond à cette recherche.</p>
      )}
    </div>
  );
}
