/**
 * Placement des centrales sur la carte.
 *
 * Le registre national s'arrête à la commune : il n'y a pas d'adresse de toit.
 * On construit donc la meilleure position possible, en descendant en qualité :
 *   1. `adresse`  — l'adresse d'un établissement du propriétaire situé dans la
 *                   même commune, géocodée par l'API Adresse ;
 *   2. `commune`  — le centre officiel de la commune, avec un léger décalage en
 *                   spirale pour que deux centrales de la même commune ne se
 *                   superposent pas.
 * Le niveau retenu est stocké dans chaque installation (`precisionPosition`)
 * et affiché à l'écran : l'utilisateur doit toujours savoir ce qu'il regarde.
 */
import { recupererJson } from './http.mjs';
import { normaliserNom } from './transform.mjs';

const GEO_API = process.env.GEO_API_BASE ?? 'https://geo.api.gouv.fr';
const BAN_API = process.env.BAN_API_BASE ?? 'https://api-adresse.data.gouv.fr';

/** Communes d'une région, indexées par code INSEE et par nom normalisé. */
export async function chargerCommunes(codeRegion) {
  const url =
    `${GEO_API}/communes?codeRegion=${codeRegion}` +
    '&fields=nom,code,codeDepartement,codesPostaux,centre&format=json&geometry=centre';
  const brut = await recupererJson(url);

  const parCode = new Map();
  const parNom = new Map();

  for (const commune of brut) {
    const coordonnees = commune.centre?.coordinates;
    if (!coordonnees) continue;
    const entree = {
      code: commune.code,
      nom: commune.nom,
      departement: commune.codeDepartement,
      codePostal: commune.codesPostaux?.[0] ?? null,
      lon: coordonnees[0],
      lat: coordonnees[1],
    };
    parCode.set(entree.code, entree);
    const cle = normaliserNom(entree.nom);
    // Plusieurs communes peuvent partager un nom normalisé : on garde la première
    // et le rattachement par nom reste un secours, jamais la voie principale.
    if (!parNom.has(cle)) parNom.set(cle, entree);
  }

  return { parCode, parNom, total: brut.length };
}

/**
 * Décalage déterministe en spirale autour d'un point, en degrés.
 * `rang` = numéro de la centrale dans sa commune. Le rang 0 reste au centre.
 */
export function decalerEnSpirale(lat, lon, rang) {
  if (rang === 0) return { lat, lon };

  // Spirale de Vogel : répartition régulière, sans amas ni alignement visible.
  const angle = rang * 2.399963; // angle d'or, en radians
  const rayonMetres = 130 * Math.sqrt(rang);
  const dLat = (rayonMetres * Math.cos(angle)) / 111_320;
  const dLon = (rayonMetres * Math.sin(angle)) / (111_320 * Math.cos((lat * Math.PI) / 180));

  return { lat: lat + dLat, lon: lon + dLon };
}

/** Géocode une adresse en la contraignant à une commune (code INSEE). */
export async function geocoderAdresse(adresse, codeCommune) {
  if (!adresse) return null;

  const url =
    `${BAN_API}/search/?q=${encodeURIComponent(adresse)}` +
    `&citycode=${encodeURIComponent(codeCommune)}&limit=1&autocomplete=0`;

  try {
    const reponse = await recupererJson(url, { essais: 2 });
    const trouve = reponse?.features?.[0];
    if (!trouve) return null;
    // En dessous de 0,4, l'API renvoie surtout du bruit : mieux vaut le centre
    // de la commune, affiché comme approximatif, qu'une fausse précision.
    if ((trouve.properties?.score ?? 0) < 0.4) return null;
    if (trouve.properties?.citycode !== codeCommune) return null;

    return {
      lat: trouve.geometry.coordinates[1],
      lon: trouve.geometry.coordinates[0],
      libelle: trouve.properties.label,
    };
  } catch {
    return null;
  }
}

export const arrondirCoord = (n) => Math.round(n * 1e6) / 1e6;
