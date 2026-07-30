import type { ReactNode } from 'react';
import type { Installation } from '../../types';
import { formaterDate, formaterNombre } from '../../utils/format';
import {
  COULEURS_TYPE_PV,
  COULEUR_PROJET,
  LIBELLES_TYPE_PV,
  ageEnAnnees,
  formaterEnergie,
  formaterPuissance,
  lienRechercheAnnuaire,
} from '../../utils/pv';

function Ligne({ intitule, children }: { intitule: string; children: ReactNode }) {
  return (
    <div className="fiche-ligne">
      <span className="fiche-intitule">{intitule}</span>
      <span className="fiche-valeur">{children}</span>
    </div>
  );
}

export function PvFiche({
  installation,
  onFermer,
}: {
  installation: Installation;
  onFermer: () => void;
}) {
  const couleur =
    installation.statut === 'projet' ? COULEUR_PROJET : COULEURS_TYPE_PV[installation.type];
  const proprietaire = installation.proprietaire;
  const age = ageEnAnnees(installation.dateMiseEnService);

  return (
    <aside className="fiche" aria-label="Détail de la centrale">
      <button type="button" className="fiche-fermer" onClick={onFermer} aria-label="Fermer">
        ×
      </button>

      <p className="fiche-puissance">{formaterPuissance(installation.puissanceKwc)}</p>
      <h2 className="fiche-titre">{installation.nom ?? 'Installation sans nom déclaré'}</h2>
      <p className="fiche-lieu">
        {installation.codePostal} {installation.communeNom}
        {installation.nomDepartement ? ` · ${installation.nomDepartement}` : ''}
      </p>

      <p className="fiche-etiquettes">
        <span className="etiquette" style={{ backgroundColor: couleur }}>
          {installation.statut === 'projet' ? 'Projet à venir' : 'En service'}
        </span>
        <span className="etiquette etiquette--claire">
          {LIBELLES_TYPE_PV[installation.type]}
          {installation.type !== 'inconnu' ? ' (estimé)' : ''}
        </span>
        <span
          className={`etiquette etiquette--${
            installation.precisionPosition === 'adresse' ? 'verte' : 'orange'
          }`}
        >
          {installation.precisionPosition === 'adresse'
            ? 'Position : adresse'
            : 'Position approx. (commune)'}
        </span>
      </p>

      {installation.adresseAffichee && (
        <p className="fiche-adresse">📍 {installation.adresseAffichee}</p>
      )}

      <section className="fiche-bloc">
        <h3>Le propriétaire</h3>
        {proprietaire ? (
          <>
            <p className="fiche-societe">{proprietaire.nom}</p>
            {proprietaire.confiance === 'probable' && (
              <p className="fiche-avertissement">
                Rattachement <strong>probable</strong> : le nom concorde fortement, sans être
                identique. À confirmer avant démarchage.
              </p>
            )}
            <Ligne intitule="SIREN">{proprietaire.siren}</Ligne>
            {proprietaire.formeJuridique && (
              <Ligne intitule="Forme">{proprietaire.formeJuridique}</Ligne>
            )}
            {proprietaire.adresseSiege && (
              <Ligne intitule="Siège">{proprietaire.adresseSiege}</Ligne>
            )}
            {proprietaire.dirigeant?.nom && (
              <Ligne intitule="Dirigeant">
                {proprietaire.dirigeant.nom}
                {proprietaire.dirigeant.qualite ? ` — ${proprietaire.dirigeant.qualite}` : ''}
              </Ligne>
            )}
            {proprietaire.activite && <Ligne intitule="Activité">{proprietaire.activite}</Ligne>}
            {proprietaire.dateCreation && (
              <Ligne intitule="Créée le">{formaterDate(proprietaire.dateCreation)}</Ligne>
            )}
            {proprietaire.effectif && <Ligne intitule="Effectif">{proprietaire.effectif}</Ligne>}
            <p className="fiche-liens">
              <a href={proprietaire.lienAnnuaire} target="_blank" rel="noreferrer">
                Fiche officielle de l&apos;entreprise ↗
              </a>
            </p>
            <p className="fiche-note">
              Ni téléphone ni email : ces informations ne sont pas publiées par
              l&apos;administration.
            </p>
          </>
        ) : (
          <>
            <p className="fiche-societe fiche-societe--absent">Propriétaire non identifié</p>
            <p className="fiche-note">
              Le nom déclaré au registre ne correspond à aucune société trouvée dans cette commune.
              C&apos;est le cas des installations détenues par un particulier (dont le nom
              n&apos;est jamais publié) et de celles enregistrées sous un nom de site.
            </p>
            <p className="fiche-liens">
              <a href={lienRechercheAnnuaire(installation)} target="_blank" rel="noreferrer">
                Chercher moi-même dans l&apos;annuaire des entreprises ↗
              </a>
            </p>
          </>
        )}
      </section>

      <section className="fiche-bloc">
        <h3>La centrale</h3>
        {installation.dateMiseEnService && (
          <Ligne intitule="Mise en service">
            {formaterDate(installation.dateMiseEnService)}
            {age !== null ? ` (il y a ${age} an${age > 1 ? 's' : ''})` : ''}
          </Ligne>
        )}
        {installation.dateRaccordement && (
          <Ligne intitule="Raccordement">{formaterDate(installation.dateRaccordement)}</Ligne>
        )}
        {installation.energieAnnuelleMwh !== null && (
          <Ligne intitule="Production">{formaterEnergie(installation.energieAnnuelleMwh)}</Ligne>
        )}
        {installation.regime && <Ligne intitule="Régime">{installation.regime}</Ligne>}
        {installation.gestionnaire && (
          <Ligne intitule="Réseau">{installation.gestionnaire}</Ligne>
        )}
        {installation.tension && <Ligne intitule="Tension">{installation.tension}</Ligne>}
      </section>

      <section className="fiche-bloc">
        <h3>Estimations</h3>
        <Ligne intitule="Panneaux">≈ {formaterNombre(installation.panneauxEstimes)}</Ligne>
        <Ligne intitule="Surface">≈ {formaterNombre(installation.surfaceEstimeeM2)} m²</Ligne>
        <p className="fiche-note">
          Calculé à partir de la puissance (panneau de 500 W, 2,3 m²). Aucune base publique ne
          publie le nombre réel de panneaux : ce sont des ordres de grandeur, pas des chiffres
          officiels.
        </p>
      </section>
    </aside>
  );
}
