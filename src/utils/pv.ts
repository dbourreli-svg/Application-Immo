import type { Installation, TypePv } from '../types';
import { formaterNombre } from './format';

export const LIBELLES_TYPE_PV: Record<TypePv, string> = {
  toiture: 'Sur toiture',
  ombriere: 'Ombrière de parking',
  sol: 'Centrale au sol',
  inconnu: 'Type inconnu',
};

export const COULEURS_TYPE_PV: Record<TypePv, string> = {
  toiture: '#2563eb',
  ombriere: '#7c3aed',
  sol: '#ca8a04',
  inconnu: '#6b7280',
};

export const COULEUR_PROJET = '#dc2626';

export const formaterPuissance = (kwc: number) =>
  kwc >= 1000
    ? `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(kwc / 1000)} MWc`
    : `${formaterNombre(kwc)} kWc`;

export const formaterEnergie = (mwh: number) => `${formaterNombre(mwh)} MWh/an`;

/** Rayon du rond sur la carte : proportionnel à la racine de la puissance. */
export const rayonMarqueur = (kwc: number) =>
  Math.max(4, Math.min(18, 4 + 14 * Math.sqrt(Math.min(kwc, 12000) / 12000)));

export function ageEnAnnees(dateIso: string | null): number | null {
  if (!dateIso) return null;
  const annees = (Date.now() - new Date(`${dateIso}T12:00:00`).getTime()) / (365.25 * 24 * 3600e3);
  return annees >= 0 ? Math.floor(annees) : null;
}

/** Lien de secours quand la société n'a pas pu être identifiée automatiquement. */
export const lienRechercheAnnuaire = (installation: Installation) =>
  `https://annuaire-entreprises.data.gouv.fr/rechercher?terme=${encodeURIComponent(
    installation.nom ?? installation.communeNom,
  )}`;

const COLONNES_EXPORT: { entete: string; valeur: (i: Installation) => string | number }[] = [
  { entete: 'Nom installation', valeur: (i) => i.nom ?? '' },
  { entete: 'Statut', valeur: (i) => (i.statut === 'projet' ? 'Projet à venir' : 'En service') },
  { entete: 'Type (estimé)', valeur: (i) => LIBELLES_TYPE_PV[i.type] },
  { entete: 'Puissance (kWc)', valeur: (i) => i.puissanceKwc },
  { entete: 'Panneaux (estimation)', valeur: (i) => i.panneauxEstimes },
  { entete: 'Surface panneaux (m², estimation)', valeur: (i) => i.surfaceEstimeeM2 },
  { entete: 'Commune', valeur: (i) => i.communeNom },
  { entete: 'Code postal', valeur: (i) => i.codePostal ?? '' },
  { entete: 'Département', valeur: (i) => i.nomDepartement ?? i.departement },
  { entete: 'Mise en service', valeur: (i) => i.dateMiseEnService ?? '' },
  { entete: 'Raccordement', valeur: (i) => i.dateRaccordement ?? '' },
  { entete: 'Production annuelle (MWh)', valeur: (i) => i.energieAnnuelleMwh ?? '' },
  { entete: 'Régime', valeur: (i) => i.regime ?? '' },
  { entete: 'Gestionnaire réseau', valeur: (i) => i.gestionnaire ?? '' },
  { entete: 'Propriétaire', valeur: (i) => i.proprietaire?.nom ?? '' },
  { entete: 'SIREN', valeur: (i) => i.proprietaire?.siren ?? '' },
  { entete: 'Forme juridique', valeur: (i) => i.proprietaire?.formeJuridique ?? '' },
  { entete: 'Adresse du siège', valeur: (i) => i.proprietaire?.adresseSiege ?? '' },
  { entete: 'Dirigeant', valeur: (i) => i.proprietaire?.dirigeant?.nom ?? '' },
  { entete: 'Qualité du dirigeant', valeur: (i) => i.proprietaire?.dirigeant?.qualite ?? '' },
  { entete: 'Fiche entreprise', valeur: (i) => i.proprietaire?.lienAnnuaire ?? '' },
  { entete: 'Fiabilité du rattachement', valeur: (i) => i.proprietaire?.confiance ?? 'non identifié' },
  {
    entete: 'Précision de la position',
    valeur: (i) => (i.precisionPosition === 'adresse' ? 'adresse' : 'centre de la commune'),
  },
  { entete: 'Latitude', valeur: (i) => i.lat },
  { entete: 'Longitude', valeur: (i) => i.lon },
];

const echapperCsv = (valeur: string | number) => {
  const texte = String(valeur);
  return /[";\n\r]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte;
};

/**
 * Construit un CSV lisible directement par Excel en français : séparateur
 * point-virgule et BOM UTF-8, sinon les accents arrivent cassés.
 */
export function construireCsv(installations: Installation[]): string {
  const lignes = [
    COLONNES_EXPORT.map((c) => c.entete).join(';'),
    ...installations.map((i) => COLONNES_EXPORT.map((c) => echapperCsv(c.valeur(i))).join(';')),
  ];
  return `﻿${lignes.join('\r\n')}`;
}

export function telechargerCsv(installations: Installation[], nomFichier: string) {
  const blob = new Blob([construireCsv(installations)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  URL.revokeObjectURL(url);
}
