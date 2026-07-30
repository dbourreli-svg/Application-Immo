#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse';
import { openDeptCsvStream } from './lib/download.mjs';
import {
  ajouterLigne,
  creerAccumulateur,
  finaliserVente,
  mediane,
  normaliserNom,
} from './lib/transform.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER_SORTIE = path.join(racine, 'public', 'data', 'ventes.json');
const NATURES_RETENUES = new Set(['Vente', "Vente en l'état futur d'achèvement"]);

const config = JSON.parse(await fs.readFile(path.join(racine, 'scripts', 'communes.json'), 'utf8'));
const nomsCibles = new Map(config.communes.map((c) => [normaliserNom(c.nom), c.nom]));

const aujourdHui = new Date();
const debutFenetre = new Date(aujourdHui);
debutFenetre.setFullYear(debutFenetre.getFullYear() - 1);
const isoJour = (d) => d.toISOString().slice(0, 10);
const dateMin = isoJour(debutFenetre);
const dateMax = isoJour(aujourdHui);

const annees = [aujourdHui.getUTCFullYear() - 1, aujourdHui.getUTCFullYear()];
const mutations = new Map();
const sourcesUtilisees = [];

for (const annee of annees) {
  const { url, stream, status } = await openDeptCsvStream(annee, config.departement);
  if (!stream) {
    console.log(`[${annee}] fichier non publié (HTTP ${status}) — ignoré : ${url}`);
    continue;
  }
  console.log(`[${annee}] téléchargement et analyse en cours…`);

  let lignesLues = 0;
  let lignesRetenues = 0;
  const parseur = stream.pipe(parse({ columns: true, skip_empty_lines: true, relax_column_count: true }));

  for await (const row of parseur) {
    lignesLues += 1;
    if (!NATURES_RETENUES.has(row.nature_mutation)) continue;
    if (row.date_mutation < dateMin || row.date_mutation > dateMax) continue;
    if (!(Number.parseFloat(row.valeur_fonciere) > 0)) continue;
    if (!nomsCibles.has(normaliserNom(row.nom_commune))) continue;

    lignesRetenues += 1;
    let acc = mutations.get(row.id_mutation);
    if (!acc) {
      acc = creerAccumulateur(row);
      mutations.set(row.id_mutation, acc);
    }
    ajouterLigne(acc, row);
  }

  console.log(`[${annee}] ${lignesLues} lignes lues, ${lignesRetenues} lignes retenues`);
  sourcesUtilisees.push(url);
}

if (sourcesUtilisees.length === 0) {
  throw new Error("Aucun fichier de données n'a pu être téléchargé — abandon sans écriture.");
}

const ventes = [...mutations.values()]
  .map(finaliserVente)
  .filter(Boolean)
  .sort((a, b) => b.date.localeCompare(a.date));

const parCommune = new Map();
for (const vente of ventes) {
  let entree = parCommune.get(vente.communeCode);
  if (!entree) {
    entree = { code: vente.communeCode, nom: vente.communeNom, ventes: [], lats: [], lons: [] };
    parCommune.set(vente.communeCode, entree);
  }
  entree.ventes.push(vente);
  entree.lats.push(vente.lat);
  entree.lons.push(vente.lon);
}

const communes = [...parCommune.values()]
  .map((entree) => ({
    code: entree.code,
    nom: entree.nom,
    nombreVentes: entree.ventes.length,
    medianePrixM2: mediane(entree.ventes.map((v) => v.prixM2).filter(Boolean)),
    medianePrix: mediane(entree.ventes.map((v) => v.prix)),
    lat: entree.lats.reduce((a, b) => a + b, 0) / entree.lats.length,
    lon: entree.lons.reduce((a, b) => a + b, 0) / entree.lons.length,
  }))
  .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

const sortie = {
  genereLe: aujourdHui.toISOString(),
  fenetreDebut: dateMin,
  fenetreFin: dateMax,
  donneesDisponiblesJusquAu: ventes.length > 0 ? ventes[0].date : null,
  sources: sourcesUtilisees,
  communes,
  ventes,
};

await fs.mkdir(path.dirname(FICHIER_SORTIE), { recursive: true });
await fs.writeFile(FICHIER_SORTIE, JSON.stringify(sortie));

console.log(`\n${ventes.length} ventes écrites dans ${path.relative(racine, FICHIER_SORTIE)}`);
console.log(`Données disponibles jusqu'au : ${sortie.donneesDisponiblesJusquAu ?? 'aucune'}`);
for (const commune of communes) {
  console.log(
    `  ${commune.nom.padEnd(28)} ${String(commune.nombreVentes).padStart(5)} ventes` +
      `   médiane ${commune.medianePrixM2 ?? '—'} €/m²   (INSEE ${commune.code})`,
  );
}

const communesSansVente = [...nomsCibles.values()].filter(
  (nom) => !communes.some((c) => normaliserNom(c.nom) === normaliserNom(nom)),
);
if (communesSansVente.length > 0) {
  console.log(`\nCommunes sans aucune vente sur la période : ${communesSansVente.join(', ')}`);
}
