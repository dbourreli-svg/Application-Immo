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
