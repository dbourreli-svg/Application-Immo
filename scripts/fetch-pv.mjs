#!/usr/bin/env node
/**
 * Fabrique `public/data/photovoltaique.json` : toutes les centrales solaires de
 * plus de 50 kWc des Hauts-de-France, leurs propriétaires quand ils sont
 * identifiables, et leur position sur la carte.
 *
 * Comme `fetch-data.mjs`, ce script tourne sur les serveurs de GitHub avant
 * chaque mise en ligne. En cas d'échec d'une source obligatoire, il s'arrête
 * **sans rien écrire** : le site déjà en ligne reste intact.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { telechargerRegistre, lireLigne } from './lib/registre.mjs';
import { chargerProjets } from './lib/projets.mjs';
import { rattacherProprietaires } from './lib/entreprises.mjs';
import { chargerCommunes, decalerEnSpirale, geocoderAdresse, arrondirCoord } from './lib/geo.mjs';
import { enrichirEstimations, PUISSANCE_PANNEAU_WC, SURFACE_PANNEAU_M2 } from './lib/pv.mjs';
import { enFileLimitee } from './lib/http.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER_SORTIE = path.join(racine, 'public', 'data', 'photovoltaique.json');
const CACHE_ENTREPRISES = path.join(racine, '.cache', 'entreprises.json');

const REGION = { code: '32', nom: 'Hauts-de-France' };
const DEPARTEMENTS = ['02', '59', '60', '62', '80'];
const NOMS_DEPARTEMENTS = {
  '02': 'Aisne',
  59: 'Nord',
  60: 'Oise',
  62: 'Pas-de-Calais',
  80: 'Somme',
};
const PUISSANCE_MIN_KWC = 50;

const journal = console.log;
const sources = [];

// ---------------------------------------------------------------- 1. Communes

journal(`Communes de ${REGION.nom} :`);
const communes = await chargerCommunes(REGION.code);
journal(`   ${communes.total} communes chargées (centres officiels).`);

// ------------------------------------------------- 2. Centrales en service

const { lignes, correspondance, source } = await telechargerRegistre({
  departements: DEPARTEMENTS,
  journal,
});
sources.push(source);

const rejets = new Map();
const enService = [];

for (const ligne of lignes) {
  const resultat = lireLigne(ligne, correspondance, {
    departements: DEPARTEMENTS,
    puissanceMinKwc: PUISSANCE_MIN_KWC,
  });
  if (resultat.centrale) enService.push({ ...resultat.centrale, statut: 'en-service' });
  else rejets.set(resultat.rejet, (rejets.get(resultat.rejet) ?? 0) + 1);
}

journal(`   ${enService.length} centrales solaires ≥ ${PUISSANCE_MIN_KWC} kWc retenues.`);
for (const [motif, nombre] of [...rejets].sort((a, b) => b[1] - a[1])) {
  journal(`   écartées — ${motif} : ${nombre}`);
}

if (enService.length === 0) {
  throw new Error(
    'Aucune centrale retenue : la structure du registre a probablement changé. ' +
      'Rien n’est écrit, le site en ligne reste inchangé.',
  );
}

// ------------------------------------------------------ 3. Projets à venir

const { projets, sources: sourcesProjets } = await chargerProjets({
  departements: DEPARTEMENTS,
  puissanceMinKwc: PUISSANCE_MIN_KWC,
  communes,
  journal,
});
sources.push(...sourcesProjets);

// --------------------------------- 4. Estimations puis identité du propriétaire

const toutes = [...enService, ...projets.map((p) => ({ ...p, statut: 'projet' }))].map(
  enrichirEstimations,
);

// L'annuaire des entreprises étrangle les gros volumes : identifier 2 900 sociétés
// d'un coup dépasse la durée d'un passage. On s'accorde un budget, on écrit le
// site avec ce qu'on a, et le reste est repris à la mise à jour suivante grâce au
// cache — la carte s'enrichit d'un mois sur l'autre au lieu de ne jamais sortir.
const { centrales } = await rattacherProprietaires(toutes, {
  cheminCache: CACHE_ENTREPRISES,
  budgetMs: Number.parseInt(process.env.BUDGET_ENTREPRISES_MIN ?? '30', 10) * 60_000,
  journal,
});

// ------------------------------------------------------------- 5. Positions

journal('Placement sur la carte :');

const aGeocoder = centrales.filter((c) => c.proprietaire?.adresseLocale);
journal(`   ${aGeocoder.length} adresses précises à géocoder…`);

const adressesTrouvees = new Map();
await enFileLimitee(
  aGeocoder,
  async (centrale) => {
    const trouve = await geocoderAdresse(centrale.proprietaire.adresseLocale, centrale.codeCommune);
    if (trouve) adressesTrouvees.set(centrale, trouve);
  },
  { concurrence: 5, parSeconde: 10 },
);

const rangParCommune = new Map();
const installations = [];
let sansCommune = 0;

for (const centrale of centrales) {
  const commune = communes.parCode.get(centrale.codeCommune);
  if (!commune) {
    sansCommune += 1;
    continue;
  }

  const adresse = adressesTrouvees.get(centrale);
  let position;
  let precisionPosition;

  if (adresse) {
    position = { lat: adresse.lat, lon: adresse.lon };
    precisionPosition = 'adresse';
  } else {
    const rang = rangParCommune.get(commune.code) ?? 0;
    rangParCommune.set(commune.code, rang + 1);
    position = decalerEnSpirale(commune.lat, commune.lon, rang);
    precisionPosition = 'commune';
  }

  installations.push({
    id: `pv-${installations.length + 1}`,
    nom: centrale.nom,
    statut: centrale.statut,
    type: centrale.type,
    puissanceKwc: centrale.puissanceKwc,
    panneauxEstimes: centrale.panneauxEstimes,
    surfaceEstimeeM2: centrale.surfaceEstimeeM2,
    communeCode: commune.code,
    communeNom: commune.nom,
    codePostal: commune.codePostal,
    departement: commune.departement,
    nomDepartement: NOMS_DEPARTEMENTS[commune.departement] ?? centrale.nomDepartement,
    dateMiseEnService: centrale.dateMiseEnService,
    dateRaccordement: centrale.dateRaccordement,
    energieAnnuelleMwh: centrale.energieAnnuelleMwh,
    gestionnaire: centrale.gestionnaire,
    regime: centrale.regime,
    tension: centrale.tension,
    technologie: centrale.technologie,
    lat: arrondirCoord(position.lat),
    lon: arrondirCoord(position.lon),
    precisionPosition,
    adresseAffichee: adresse?.libelle ?? null,
    proprietaire: centrale.proprietaire,
  });
}

if (sansCommune > 0) journal(`   ${sansCommune} centrales écartées : commune inconnue du référentiel.`);
journal(
  `   ${installations.filter((i) => i.precisionPosition === 'adresse').length} positions précises, ` +
    `${installations.filter((i) => i.precisionPosition === 'commune').length} au centre de la commune.`,
);

installations.sort((a, b) => b.puissanceKwc - a.puissanceKwc);

// --------------------------------------------------------- 6. Chiffres clés

const cumul = (liste) => liste.reduce((total, i) => total + i.puissanceKwc, 0);

const parDepartement = DEPARTEMENTS.map((code) => {
  const liste = installations.filter((i) => i.departement === code);
  return {
    code,
    nom: NOMS_DEPARTEMENTS[code],
    nombre: liste.length,
    puissanceKwc: cumul(liste),
  };
}).sort((a, b) => b.puissanceKwc - a.puissanceKwc);

const parProprietaire = new Map();
for (const installation of installations) {
  const proprietaire = installation.proprietaire;
  if (!proprietaire?.siren) continue;
  let entree = parProprietaire.get(proprietaire.siren);
  if (!entree) {
    entree = { siren: proprietaire.siren, nom: proprietaire.nom, nombre: 0, puissanceKwc: 0 };
    parProprietaire.set(proprietaire.siren, entree);
  }
  entree.nombre += 1;
  entree.puissanceKwc += installation.puissanceKwc;
}

const topProprietaires = [...parProprietaire.values()]
  .sort((a, b) => b.puissanceKwc - a.puissanceKwc)
  .slice(0, 20);

const parType = ['toiture', 'ombriere', 'sol', 'inconnu'].map((type) => {
  const liste = installations.filter((i) => i.type === type);
  return { type, nombre: liste.length, puissanceKwc: cumul(liste) };
});

const sortie = {
  genereLe: new Date().toISOString(),
  region: REGION,
  departements: DEPARTEMENTS.map((code) => ({ code, nom: NOMS_DEPARTEMENTS[code] })),
  puissanceMinKwc: PUISSANCE_MIN_KWC,
  hypotheses: { puissancePanneauWc: PUISSANCE_PANNEAU_WC, surfacePanneauM2: SURFACE_PANNEAU_M2 },
  sources,
  stats: {
    nombre: installations.length,
    nombreEnService: installations.filter((i) => i.statut === 'en-service').length,
    nombreProjets: installations.filter((i) => i.statut === 'projet').length,
    nombreProprietairesIdentifies: installations.filter((i) => i.proprietaire).length,
    puissanceTotaleKwc: cumul(installations),
    parDepartement,
    parType,
    topProprietaires,
  },
  installations,
};

await fs.mkdir(path.dirname(FICHIER_SORTIE), { recursive: true });
await fs.writeFile(FICHIER_SORTIE, JSON.stringify(sortie));

journal(`\n${installations.length} installations écrites dans ${path.relative(racine, FICHIER_SORTIE)}`);
journal(`Puissance totale : ${Math.round(sortie.stats.puissanceTotaleKwc / 1000)} MWc`);
journal(
  `Propriétaire identifié : ${sortie.stats.nombreProprietairesIdentifies}/${installations.length}`,
);
for (const departement of parDepartement) {
  journal(
    `  ${departement.nom.padEnd(16)} ${String(departement.nombre).padStart(5)} centrales` +
      `   ${String(Math.round(departement.puissanceKwc / 1000)).padStart(5)} MWc`,
  );
}
