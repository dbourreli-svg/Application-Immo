/**
 * Projets pas encore en service : lauréats des appels d'offres de l'État
 * (jeu de données « Données sur les appels d'offres relatifs aux énergies
 * renouvelables », publié sur data.gouv.fr).
 *
 * C'est la seule source publique qui nomme le porteur d'un projet solaire avant
 * sa mise en service. En contrepartie, sa structure change à chaque période
 * d'appel d'offres : les colonnes sont donc reconnues par mot-clé, et **tout
 * échec ici est non bloquant**. Si cette source devient illisible, la carte
 * affiche les centrales en service et le journal explique ce qui manque —
 * mieux vaut une carte incomplète et honnête qu'une collecte qui tombe.
 */
import { parse } from 'csv-parse/sync';
import { recupererJson, recupererTexte } from './http.mjs';
import { normaliserNom } from './transform.mjs';

const DATA_GOUV = process.env.DATA_GOUV_BASE ?? 'https://www.data.gouv.fr/api/1';
const JEU_DE_DONNEES =
  process.env.DATA_GOUV_AO_DATASET ?? 'donnees-sur-les-appels-doffres-relatifs-aux-energies-renouvelables';

const reduire = (nom) => (nom ?? '').normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

/** Motifs cherchés dans les en-têtes, par ordre de préférence. */
const COLONNES = {
  nom: ['candidat', 'laureat', 'lauréat', 'denomination', 'raisonsociale', 'societe', 'porteur'],
  commune: ['commune', 'ville', 'lieudimplantation', 'localisation'],
  departement: ['departement', 'dept'],
  puissance: ['puissance'],
  famille: ['famille', 'filiere', 'technologie', 'segment'],
  periode: ['periode', 'session', 'trancheperiode'],
};

function reconnaitreColonnes(entetes) {
  const reduits = entetes.map((e) => ({ brut: e, reduit: reduire(e) }));
  const resultat = {};

  for (const [cle, motifs] of Object.entries(COLONNES)) {
    const trouve = motifs
      .map((motif) => reduits.find((e) => e.reduit.includes(reduire(motif))))
      .find(Boolean);
    resultat[cle] = trouve?.brut ?? null;
  }

  return resultat;
}

const nombreFr = (valeur) => {
  const n = Number.parseFloat(String(valeur ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/**
 * Les fichiers expriment la puissance tantôt en MW, tantôt en kW, et l'unité
 * n'est pas toujours dans l'en-tête. On se fie à l'en-tête quand elle le dit,
 * sinon à l'ordre de grandeur : au-delà de 50, c'est forcément des kW.
 */
function puissanceEnKwc(valeur, entete) {
  const brut = nombreFr(valeur);
  if (brut === null || brut <= 0) return null;
  const e = reduire(entete);
  if (e.includes('mw')) return Math.round(brut * 1000);
  if (e.includes('kw')) return Math.round(brut);
  return brut < 50 ? Math.round(brut * 1000) : Math.round(brut);
}

function detecterSeparateur(texte) {
  const premiere = texte.split(/\r?\n/, 1)[0] ?? '';
  const points = premiere.split(';').length;
  const virgules = premiere.split(',').length;
  return points >= virgules ? ';' : ',';
}

async function listerRessourcesCsv(journal) {
  const jeu = await recupererJson(`${DATA_GOUV}/datasets/${JEU_DE_DONNEES}/`);
  const ressources = jeu?.resources ?? [];

  // Les titres de fichiers varient trop d'une publication à l'autre pour servir de
  // filtre — un premier essai trop restrictif n'en retenait aucun. On prend tous
  // les CSV et on laisse la reconnaissance des colonnes, puis les filtres
  // filière / puissance / commune, faire le tri : c'est la partie fiable.
  const retenues = ressources.filter(
    (r) => (r.format ?? '').toLowerCase() === 'csv' || /\.csv($|\?)/i.test(r.url ?? ''),
  );

  journal(
    `   ${ressources.length} fichiers dans le jeu de données, ${retenues.length} au format CSV.`,
  );
  return retenues;
}

export async function chargerProjets({ departements, puissanceMinKwc, communes, journal = console.log }) {
  journal('Projets à venir (lauréats des appels d’offres de l’État) :');

  let ressources;
  try {
    ressources = await listerRessourcesCsv(journal);
  } catch (erreur) {
    journal(`   ⚠ source indisponible (${erreur.message}) — la carte n'aura que les centrales en service.`);
    return { projets: [], sources: [] };
  }

  const projets = [];
  const sources = [];

  for (const ressource of ressources) {
    try {
      const brut = await recupererTexte(ressource.url, { essais: 2 });
      const lignes = parse(brut, {
        columns: true,
        skip_empty_lines: true,
        relax_column_count: true,
        bom: true,
        delimiter: detecterSeparateur(brut),
        trim: true,
      });
      if (lignes.length === 0) continue;

      const colonnes = reconnaitreColonnes(Object.keys(lignes[0]));
      if (!colonnes.nom || !colonnes.commune || !colonnes.puissance) {
        journal(`   ⚠ « ${ressource.title} » ignoré : colonnes nom/commune/puissance introuvables.`);
        continue;
      }

      let retenus = 0;
      for (const ligne of lignes) {
        // Le fichier est déjà un appel d'offres solaire ; la colonne « famille »
        // y désigne le segment (« Centrales au sol », « Bâtiment », « Innovation »…),
        // pas la filière. On ne s'en sert donc que pour écarter l'intrus non solaire.
        const famille = colonnes.famille ? String(ligne[colonnes.famille] ?? '') : '';
        if (/eolien|biomasse|methan|biogaz|hydro|geotherm|thermodynamique/i.test(famille)) continue;

        const puissanceKwc = puissanceEnKwc(ligne[colonnes.puissance], colonnes.puissance);
        if (puissanceKwc === null || puissanceKwc < puissanceMinKwc) continue;

        const commune = communes.parNom.get(normaliserNom(ligne[colonnes.commune]));
        if (!commune || !departements.includes(commune.departement)) continue;

        projets.push({
          nom: String(ligne[colonnes.nom] ?? '').trim() || null,
          puissanceKwc,
          codeCommune: commune.code,
          nomCommune: commune.nom,
          departement: commune.departement,
          nomDepartement: null,
          codeIris: null,
          technologie: famille.trim() || null,
          dateMiseEnService: null,
          dateRaccordement: null,
          energieAnnuelleMwh: null,
          gestionnaire: null,
          regime: colonnes.periode ? `Lauréat appel d'offres ${ligne[colonnes.periode]}` : "Lauréat appel d'offres",
          tension: null,
        });
        retenus += 1;
      }

      if (retenus > 0) {
        sources.push(ressource.url);
        journal(`   ${retenus} projets retenus dans « ${ressource.title} ».`);
      }
    } catch (erreur) {
      journal(`   ⚠ « ${ressource.title} » illisible (${erreur.message}) — ignoré.`);
    }
  }

  // Un même projet peut apparaître dans plusieurs fichiers (période initiale puis
  // consolidée) : on ne garde qu'une occurrence par porteur, commune et puissance.
  const vus = new Set();
  const uniques = projets.filter((p) => {
    const cle = `${normaliserNom(p.nom)}|${p.codeCommune}|${p.puissanceKwc}`;
    if (vus.has(cle)) return false;
    vus.add(cle);
    return true;
  });

  journal(`   ${uniques.length} projets distincts retenus dans la région.`);
  return { projets: uniques, sources };
}
