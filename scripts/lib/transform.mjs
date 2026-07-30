const TYPES_HABITABLES = new Set(['Maison', 'Appartement']);

export function normaliserNom(nom) {
  return (nom ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

const nombre = (valeur) => {
  const n = Number.parseFloat(valeur);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Accumulates the CSV rows of a single mutation. One real-world sale spans several
 * rows (one per local and per parcelle), so rows must be grouped before any
 * price-per-m² is computed against a combined sale price.
 */
export function creerAccumulateur(row) {
  return {
    id: row.id_mutation,
    date: row.date_mutation,
    prix: nombre(row.valeur_fonciere),
    communeNom: row.nom_commune,
    communeCode: row.code_commune,
    codePostal: row.code_postal,
    adresseNumero: row.adresse_numero ?? '',
    adresseSuffixe: row.adresse_suffixe ?? '',
    adresseVoie: row.adresse_nom_voie ?? '',
    lat: null,
    lon: null,
    surfaceBati: 0,
    pieces: 0,
    surfaceTerrain: 0,
    aMaison: false,
    aAppartement: false,
    aAutreBati: false,
    parcellesVues: new Set(),
    locauxVus: new Set(),
  };
}

export function ajouterLigne(acc, row) {
  if (acc.lat === null && row.latitude && row.longitude) {
    acc.lat = nombre(row.latitude);
    acc.lon = nombre(row.longitude);
  }

  const typeLocal = row.type_local ?? '';
  if (typeLocal) {
    // Identical locals repeated across parcelle rows must not inflate the surface.
    const cleLocal = `${typeLocal}|${row.surface_reelle_bati}|${row.nombre_pieces_principales}|${row.id_parcelle}`;
    if (!acc.locauxVus.has(cleLocal)) {
      acc.locauxVus.add(cleLocal);
      if (TYPES_HABITABLES.has(typeLocal)) {
        acc.surfaceBati += nombre(row.surface_reelle_bati);
        acc.pieces += nombre(row.nombre_pieces_principales);
        if (typeLocal === 'Maison') acc.aMaison = true;
        else acc.aAppartement = true;
      } else {
        acc.aAutreBati = true;
      }
    }
  }

  if (row.id_parcelle && !acc.parcellesVues.has(row.id_parcelle)) {
    acc.parcellesVues.add(row.id_parcelle);
    acc.surfaceTerrain += nombre(row.surface_terrain);
  }
}

function determinerType(acc) {
  if (acc.aMaison) return 'maison';
  if (acc.aAppartement) return 'appartement';
  if (!acc.aAutreBati && acc.surfaceTerrain > 0) return 'terrain';
  return 'autre';
}

const arrondir = (n, decimales) => {
  const facteur = 10 ** decimales;
  return Math.round(n * facteur) / facteur;
};

export function finaliserVente(acc) {
  if (acc.lat === null || acc.lon === null) return null;

  const type = determinerType(acc);
  const surface = acc.surfaceBati > 0 ? acc.surfaceBati : null;
  const surfaceTerrain = acc.surfaceTerrain > 0 ? acc.surfaceTerrain : null;

  const adresse = [
    [acc.adresseNumero, acc.adresseSuffixe].filter(Boolean).join(''),
    acc.adresseVoie,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    id: acc.id,
    communeCode: acc.communeCode,
    communeNom: acc.communeNom,
    date: acc.date,
    prix: Math.round(acc.prix),
    type,
    surface,
    surfaceTerrain,
    pieces: acc.pieces > 0 ? acc.pieces : null,
    // Bâti et terrain ne sont pas comparables : deux champs distincts, jamais fusionnés.
    prixM2: surface ? Math.round(acc.prix / surface) : null,
    prixM2Terrain: !surface && surfaceTerrain ? Math.round(acc.prix / surfaceTerrain) : null,
    adresse: adresse || null,
    codePostal: acc.codePostal || null,
    lat: arrondir(acc.lat, 6),
    lon: arrondir(acc.lon, 6),
  };
}

export function mediane(valeurs) {
  const tri = valeurs.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (tri.length === 0) return null;
  const milieu = Math.floor(tri.length / 2);
  return tri.length % 2 === 0 ? Math.round((tri[milieu - 1] + tri[milieu]) / 2) : tri[milieu];
}
