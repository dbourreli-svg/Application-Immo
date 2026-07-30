export type TypeBien = 'maison' | 'appartement' | 'terrain' | 'autre';

export interface Vente {
  id: string;
  communeCode: string;
  communeNom: string;
  date: string;
  prix: number;
  type: TypeBien;
  surface: number | null;
  surfaceTerrain: number | null;
  pieces: number | null;
  prixM2: number | null;
  prixM2Terrain: number | null;
  adresse: string | null;
  codePostal: string | null;
  lat: number;
  lon: number;
}

export interface Commune {
  code: string;
  nom: string;
  nombreVentes: number;
  medianePrixM2: number | null;
  medianePrix: number | null;
  lat: number;
  lon: number;
}

export interface DonneesVentes {
  genereLe: string;
  fenetreDebut: string;
  fenetreFin: string;
  donneesDisponiblesJusquAu: string | null;
  sources: string[];
  communes: Commune[];
  ventes: Vente[];
}

/* ---------- Centrales photovoltaïques (Hauts-de-France) ---------- */

export type TypePv = 'toiture' | 'ombriere' | 'sol' | 'inconnu';
export type StatutPv = 'en-service' | 'projet';
/** Ce qu'on sait vraiment du point affiché : une adresse, ou juste une commune. */
export type PrecisionPosition = 'adresse' | 'commune';

export interface Dirigeant {
  nom: string | null;
  qualite: string | null;
}

export interface Proprietaire {
  nom: string;
  siren: string;
  formeJuridique: string | null;
  activite: string | null;
  adresseSiege: string | null;
  adresseLocale: string | null;
  dirigeant: Dirigeant | null;
  dateCreation: string | null;
  effectif: string | null;
  /** `exacte` : le nom concorde au caractère près. `probable` : forte ressemblance. */
  confiance: 'exacte' | 'probable';
  lienAnnuaire: string;
}

export interface Installation {
  id: string;
  nom: string | null;
  statut: StatutPv;
  /** Déduit du nom et de la puissance — jamais une donnée officielle. */
  type: TypePv;
  puissanceKwc: number;
  panneauxEstimes: number;
  surfaceEstimeeM2: number;
  communeCode: string;
  communeNom: string;
  codePostal: string | null;
  departement: string;
  nomDepartement: string | null;
  dateMiseEnService: string | null;
  dateRaccordement: string | null;
  energieAnnuelleMwh: number | null;
  gestionnaire: string | null;
  regime: string | null;
  tension: string | null;
  technologie: string | null;
  lat: number;
  lon: number;
  precisionPosition: PrecisionPosition;
  adresseAffichee: string | null;
  proprietaire: Proprietaire | null;
}

export interface StatsPv {
  nombre: number;
  nombreEnService: number;
  nombreProjets: number;
  nombreProprietairesIdentifies: number;
  puissanceTotaleKwc: number;
  parDepartement: { code: string; nom: string; nombre: number; puissanceKwc: number }[];
  parType: { type: TypePv; nombre: number; puissanceKwc: number }[];
  topProprietaires: { siren: string; nom: string; nombre: number; puissanceKwc: number }[];
}

export interface DonneesPv {
  genereLe: string;
  region: { code: string; nom: string };
  departements: { code: string; nom: string }[];
  puissanceMinKwc: number;
  hypotheses: { puissancePanneauWc: number; surfacePanneauM2: number };
  sources: string[];
  stats: StatsPv;
  installations: Installation[];
}
