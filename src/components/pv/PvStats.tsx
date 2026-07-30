import type { Installation, StatsPv } from '../../types';
import { formaterNombre } from '../../utils/format';
import { formaterPuissance, telechargerCsv } from '../../utils/pv';

interface Props {
  stats: StatsPv;
  /** La sélection en cours : c'est elle qui part dans l'export, pas tout le fichier. */
  installationsAffichees: Installation[];
}

export function PvStats({ stats, installationsAffichees }: Props) {
  const partIdentifiee = Math.round(
    (stats.nombreProprietairesIdentifies / Math.max(stats.nombre, 1)) * 100,
  );

  return (
    <div className="pv-stats">
      <div className="pv-chiffres">
        <div className="pv-chiffre">
          <strong>{formaterNombre(stats.nombre)}</strong>
          <span>centrales</span>
        </div>
        <div className="pv-chiffre">
          <strong>{formaterPuissance(stats.puissanceTotaleKwc)}</strong>
          <span>puissance totale</span>
        </div>
        <div className="pv-chiffre">
          <strong>{formaterNombre(stats.nombreProjets)}</strong>
          <span>projets à venir</span>
        </div>
        <div className="pv-chiffre">
          <strong>{partIdentifiee} %</strong>
          <span>propriétaires identifiés</span>
        </div>
      </div>

      <button
        type="button"
        className="pv-export"
        onClick={() => telechargerCsv(installationsAffichees, 'centrales-photovoltaiques-hdf.csv')}
        disabled={installationsAffichees.length === 0}
      >
        ⬇ Exporter {formaterNombre(installationsAffichees.length)} centrale
        {installationsAffichees.length > 1 ? 's' : ''} vers Excel
      </button>

      <details className="pv-details">
        <summary>Par département</summary>
        <ul className="pv-repartition">
          {stats.parDepartement.map((departement) => (
            <li key={departement.code}>
              <span>{departement.nom}</span>
              <span>
                {formaterNombre(departement.nombre)} ·{' '}
                {formaterPuissance(departement.puissanceKwc)}
              </span>
            </li>
          ))}
        </ul>
      </details>

      <details className="pv-details">
        <summary>Les plus gros propriétaires</summary>
        <ul className="pv-repartition">
          {stats.topProprietaires.map((proprietaire) => (
            <li key={proprietaire.siren}>
              <span title={proprietaire.nom}>{proprietaire.nom}</span>
              <span>
                {formaterNombre(proprietaire.nombre)} ·{' '}
                {formaterPuissance(proprietaire.puissanceKwc)}
              </span>
            </li>
          ))}
          {stats.topProprietaires.length === 0 && <li>Aucun propriétaire identifié.</li>}
        </ul>
      </details>
    </div>
  );
}
