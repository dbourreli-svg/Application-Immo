/**
 * Lecture du Registre national des installations de production et de stockage
 * d'électricité (produit par RTE à partir de ses données et de celles des
 * gestionnaires de distribution — Enedis en tête), publié sur ODRÉ.
 *
 * Le registre est republié chaque mois et **les noms de colonnes changent d'une
 * édition à l'autre**. Plutôt que de les figer, on interroge le schéma du jeu de
 * données et on rattache chaque information à la colonne qui lui correspond,
 * puis on journalise la correspondance trouvée : le jour où une colonne change
 * de nom, le journal d'exécution dit immédiatement laquelle.
 *
 * Rappel réglementaire (arrêté du 7 juillet 2016) : les installations de moins
 * de 36 kVA ne sont publiées qu'agrégées. Les lignes agrégées sont donc écartées
 * ici — elles ne désignent aucune centrale identifiable.
 */
import { recupererJson } from './http.mjs';

const ODRE_BASE = process.env.ODRE_BASE_URL ?? 'https://odre.opendatasoft.com/api/explore/v2.1';
const JEU_DE_DONNEES =
  process.env.ODRE_DATASET ?? 'registre-national-installation-production-stockage-electricite-agrege';

/**
 * Colonnes recherchées, par ordre de préférence. La comparaison se fait sur le
 * nom réduit à ses lettres et chiffres, ce qui absorbe les variations de casse,
 * d'accents, de tirets et d'underscores entre deux éditions du registre.
 */
const ALIAS = {
  nom: ['nominstallation', 'nomdelinstallation', 'nom'],
  puissanceMw: [
    'puismaxinstallee',
    'puissancemaxinstallee',
    'puissanceinstalleemw',
    'puismaxinstalleemw',
    'puissanceinstallee',
  ],
  filiere: ['filiere', 'filiereodre'],
  technologie: ['technologie', 'soustechnologie', 'typetechnologie'],
  codeCommune: ['codeinseecommune', 'codecommuneinstallation', 'codecommune', 'codeinsee'],
  nomCommune: ['nomcommuneinstallation', 'nomcommune', 'commune', 'libellecommune'],
  codeDepartement: ['codedepartement', 'coddepartement', 'codedepartementinstallation'],
  nomDepartement: ['nomdepartement', 'libelledepartement', 'departement'],
  codeRegion: ['coderegion', 'codregion'],
  codeIris: ['codeiris', 'codeirisinstallation'],
  dateMiseEnService: ['datemiseenservice', 'datedemiseenservice', 'datemiseservice'],
  dateRaccordement: ['dateraccordement'],
  dateDeraccordement: ['datederaccordement', 'datededeconnexion'],
  energieAnnuelleMwh: [
    'energieannuelleglobaleproduite',
    'energieannuelleproduite',
    'energieannuelleglobaleinjectee',
  ],
  gestionnaire: ['gestionnaire', 'nomgestionnaire', 'gestionnairereseau'],
  regime: ['regime', 'regimeexploitation', 'typecontrat'],
  tension: ['tensionraccordement', 'niveautension'],
  nbInstallations: ['nbinstallations', 'nombreinstallations', 'nbinstallation'],
};

/** Colonnes sans lesquelles on ne peut rien produire d'exploitable. */
const OBLIGATOIRES = ['puissanceMw', 'filiere', 'codeCommune'];

const reduire = (nom) => (nom ?? '').normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

function listerChamps(metadonnees) {
  // L'API renvoie selon les versions { fields: [...] } ou { dataset: { fields: [...] } }.
  const champs = metadonnees?.fields ?? metadonnees?.dataset?.fields ?? [];
  return champs.map((c) => c.name).filter(Boolean);
}

export function construireCorrespondance(champsDisponibles) {
  const parNomReduit = new Map(champsDisponibles.map((nom) => [reduire(nom), nom]));
  const correspondance = {};

  for (const [cle, alias] of Object.entries(ALIAS)) {
    const trouve = alias.map(reduire).find((a) => parNomReduit.has(a));
    correspondance[cle] = trouve ? parNomReduit.get(trouve) : null;
  }

  const manquantes = OBLIGATOIRES.filter((cle) => !correspondance[cle]);
  if (manquantes.length > 0) {
    throw new Error(
      `Colonnes introuvables dans le registre : ${manquantes.join(', ')}.\n` +
        `Colonnes réellement présentes : ${champsDisponibles.join(', ')}`,
    );
  }

  return correspondance;
}

const echapper = (valeur) => `"${String(valeur).replace(/"/g, '\\"')}"`;

/**
 * Filtres tentés du plus précis au plus large. Filtrer côté serveur évite de
 * télécharger la France entière, mais le typage exact des colonnes varie ; en
 * cas de refus de l'API on retombe sur un filtre plus simple, et le tri fin est
 * de toute façon refait côté script.
 */
function filtresCandidats(correspondance, departements) {
  const filiere = `${correspondance.filiere} like "Solaire"`;
  const puissance = `${correspondance.puissanceMw} >= 0.05`;
  const filtres = [];

  if (correspondance.codeDepartement) {
    const liste = departements.map(echapper).join(', ');
    filtres.push(`${filiere} and ${puissance} and ${correspondance.codeDepartement} in (${liste})`);
  }
  filtres.push(`${filiere} and ${puissance}`);
  filtres.push(filiere);

  return filtres;
}

export async function telechargerRegistre({ departements, journal = console.log }) {
  const metadonnees = await recupererJson(`${ODRE_BASE}/catalog/datasets/${JEU_DE_DONNEES}`);
  const champs = listerChamps(metadonnees);
  if (champs.length === 0) {
    throw new Error(`Impossible de lire le schéma du jeu de données ${JEU_DE_DONNEES}.`);
  }

  const correspondance = construireCorrespondance(champs);
  journal('Colonnes reconnues dans le registre :');
  for (const [cle, colonne] of Object.entries(correspondance)) {
    journal(`   ${cle.padEnd(20)} → ${colonne ?? '(absente)'}`);
  }

  let derniereErreur;
  for (const filtre of filtresCandidats(correspondance, departements)) {
    journal(`Téléchargement du registre avec le filtre : ${filtre}`);
    const base = `${ODRE_BASE}/catalog/datasets/${JEU_DE_DONNEES}/exports/json?where=${encodeURIComponent(filtre)}`;

    // `limit=-1` est la façon documentée de demander l'export complet, mais les
    // versions successives d'Opendatasoft ne l'acceptent pas toutes : on essaie
    // l'export nu, qui renvoie déjà tout, avant la forme explicite.
    for (const url of [base, `${base}&limit=-1`]) {
      try {
        const reponse = await recupererJson(url, { essais: 3 });
        const lignes = Array.isArray(reponse) ? reponse : reponse?.results;
        if (!Array.isArray(lignes)) throw new Error('Réponse inattendue (tableau attendu).');

        journal(`   ${lignes.length} lignes reçues.`);
        // Un compte pile sur une puissance de 10 trahit une troncature silencieuse.
        if ([1000, 10000, 100000].includes(lignes.length)) {
          journal('   ⚠ compte suspect : la réponse est probablement tronquée par l’API.');
        }
        return { lignes, correspondance, filtre, source: url };
      } catch (erreur) {
        derniereErreur = erreur;
        journal(`   refusé (${erreur.message}).`);
      }
    }
  }

  throw derniereErreur ?? new Error('Aucun filtre accepté par ODRÉ.');
}

const texte = (valeur) => {
  const v = String(valeur ?? '').trim();
  return v === '' ? null : v;
};

const nombre = (valeur) => {
  const n = Number.parseFloat(valeur);
  return Number.isFinite(n) ? n : null;
};

const jour = (valeur) => {
  const v = texte(valeur);
  return v ? v.slice(0, 10) : null;
};

/**
 * Convertit une ligne brute du registre en centrale exploitable.
 * Renvoie `null` (avec un motif) pour tout ce qui n'est pas une centrale solaire
 * identifiable de plus de 50 kWc encore en service.
 */
export function lireLigne(ligne, correspondance, { departements, puissanceMinKwc }) {
  const champ = (cle) => (correspondance[cle] ? ligne[correspondance[cle]] : null);

  const filiere = texte(champ('filiere')) ?? '';
  if (!/solaire/i.test(filiere)) return { rejet: 'filière non solaire' };

  const nbInstallations = nombre(champ('nbInstallations'));
  // Une ligne qui regroupe plusieurs installations est une agrégation de petites
  // unités (< 36 kVA) : elle ne désigne aucune centrale nommable.
  if (nbInstallations !== null && nbInstallations > 1) return { rejet: 'ligne agrégée' };

  if (jour(champ('dateDeraccordement'))) return { rejet: 'déraccordée' };

  const puissanceKwc = Math.round((nombre(champ('puissanceMw')) ?? 0) * 1000);
  if (puissanceKwc < puissanceMinKwc) return { rejet: 'puissance insuffisante' };

  const codeCommune = texte(champ('codeCommune'));
  if (!codeCommune) return { rejet: 'commune inconnue' };

  const departement = texte(champ('codeDepartement')) ?? codeCommune.slice(0, 2);
  if (!departements.includes(departement)) return { rejet: 'hors région' };

  return {
    centrale: {
      nom: texte(champ('nom')),
      puissanceKwc,
      codeCommune,
      nomCommune: texte(champ('nomCommune')),
      departement,
      nomDepartement: texte(champ('nomDepartement')),
      codeIris: texte(champ('codeIris')),
      technologie: texte(champ('technologie')),
      dateMiseEnService: jour(champ('dateMiseEnService')),
      dateRaccordement: jour(champ('dateRaccordement')),
      energieAnnuelleMwh: nombre(champ('energieAnnuelleMwh')),
      gestionnaire: texte(champ('gestionnaire')),
      regime: texte(champ('regime')),
      tension: texte(champ('tension')),
    },
  };
}
