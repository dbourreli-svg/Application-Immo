/**
 * Rattachement d'une centrale à la société qui l'exploite.
 *
 * Le registre ne publie qu'un nom d'installation. Quand ce nom est celui d'une
 * société, l'API Recherche d'Entreprises (data.gouv.fr, gratuite, sans clé)
 * permet de remonter jusqu'à ses informations légales publiques : SIREN, forme
 * juridique, adresse du siège, dirigeant, effectif.
 *
 * Deux garde-fous, volontairement stricts :
 *  - on n'accepte un rattachement que si le nom concorde vraiment, et on
 *    conserve le niveau de confiance (`exacte` / `probable`) pour l'afficher ;
 *  - on ne récupère **que des données d'entreprises**. Un particulier n'a pas de
 *    fiche publique : dans ce cas la centrale reste « propriétaire non identifié ».
 *
 * Aucun téléphone ni email n'est collecté : ces données ne sont pas publiques.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { recupererJson, enFileLimitee } from './http.mjs';

const API = process.env.RECHERCHE_ENTREPRISES_BASE ?? 'https://recherche-entreprises.api.gouv.fr';

/** Mots trop courants dans les noms de centrales pour distinguer deux sociétés. */
const MOTS_VIDES = new Set([
  'de', 'du', 'des', 'la', 'le', 'les', 'et', 'en', 'sur', 'sous', 'aux', 'au', 'un', 'une', 'l',
  'd', 'sas', 'sasu', 'sarl', 'sci', 'scea', 'snc', 'eurl', 'earl', 'gaec', 'societe', 'sa', 'spv',
  'centrale', 'centrales', 'solaire', 'solaires', 'photovoltaique', 'photovoltaiques', 'pv',
  'energie', 'energies', 'production', 'installation', 'site', 'toiture', 'toitures', 'ombriere',
  'ombrieres', 'parc', 'ferme', 'projet', 'poste', 'tranche',
]);

const decouper = (valeur) =>
  (valeur ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const motsSignificatifs = (valeur) =>
  new Set(decouper(valeur).filter((mot) => mot.length >= 3 && !MOTS_VIDES.has(mot)));

const nomReduit = (valeur) => decouper(valeur).join('');

/** Jaccard sur les mots qui distinguent réellement deux raisons sociales. */
function similarite(nomRegistre, nomSociete) {
  const a = motsSignificatifs(nomRegistre);
  const b = motsSignificatifs(nomSociete);
  if (a.size === 0 || b.size === 0) return 0;

  let communs = 0;
  for (const mot of a) if (b.has(mot)) communs += 1;
  return communs / (a.size + b.size - communs);
}

function evaluer(nomRegistre, societe) {
  const candidats = [societe.nom_raison_sociale, societe.nom_complet, societe.sigle].filter(Boolean);
  let meilleur = { confiance: null, score: 0 };

  for (const candidat of candidats) {
    if (nomReduit(candidat) && nomReduit(candidat) === nomReduit(nomRegistre)) {
      return { confiance: 'exacte', score: 1 };
    }
    const score = similarite(nomRegistre, candidat);
    if (score > meilleur.score) meilleur = { confiance: score >= 0.5 ? 'probable' : null, score };
  }

  return meilleur;
}

function formaterAdresse(siege) {
  if (!siege) return null;
  const ligne = [
    siege.numero_voie,
    siege.indice_repetition,
    siege.type_voie,
    siege.libelle_voie,
  ]
    .filter(Boolean)
    .join(' ');
  const ville = [siege.code_postal, siege.libelle_commune].filter(Boolean).join(' ');
  const complet = [siege.complement_adresse, ligne, ville].filter(Boolean).join(', ');
  return complet || siege.adresse || null;
}

function extraireDirigeant(societe) {
  const dirigeant = societe.dirigeants?.[0];
  if (!dirigeant) return null;
  if (dirigeant.type_dirigeant === 'personne morale') {
    return { nom: dirigeant.denomination ?? null, qualite: dirigeant.qualite ?? null };
  }
  const nom = [dirigeant.prenoms, dirigeant.nom].filter(Boolean).join(' ').trim();
  return nom ? { nom, qualite: dirigeant.qualite ?? null } : null;
}

/** Établissement de la société situé dans la commune de la centrale, s'il existe. */
function etablissementLocal(societe, codeCommune) {
  const etablissements = societe.matching_etablissements ?? [];
  const local = etablissements.find((e) => e.commune === codeCommune);
  if (local) return formaterAdresse(local) ?? local.adresse ?? null;
  if (societe.siege?.commune === codeCommune) return formaterAdresse(societe.siege);
  return null;
}

async function interroger(nom, codeCommune) {
  const requete = `${API}/search?q=${encodeURIComponent(nom)}&per_page=5&page=1`;

  const chercher = async (url) => {
    try {
      return (await recupererJson(url, { essais: 2 }))?.results ?? [];
    } catch {
      // Une recherche en échec ne doit pas faire tomber la collecte : la centrale
      // sera simplement marquée « propriétaire non identifié ».
      return [];
    }
  };

  // D'abord restreint à la commune de la centrale : c'est le rattachement le plus
  // sûr, et c'est lui qui permet ensuite de placer le point à une vraie adresse.
  // Mais beaucoup de sociétés de projet ont leur siège ailleurs (au siège du
  // groupe), donc si ça ne donne rien on élargit à la France entière — leurs noms
  // sont uniques, et le contrôle de concordance reste identique.
  let resultats = await chercher(`${requete}&code_commune=${encodeURIComponent(codeCommune)}`);
  if (resultats.length === 0) resultats = await chercher(requete);
  let meilleur = null;

  for (const societe of resultats) {
    const { confiance, score } = evaluer(nom, societe);
    if (!confiance) continue;
    if (!meilleur || score > meilleur.score) meilleur = { societe, confiance, score };
  }

  if (!meilleur) return null;

  const { societe, confiance } = meilleur;
  return {
    nom: societe.nom_raison_sociale ?? societe.nom_complet,
    siren: societe.siren,
    formeJuridique: societe.nature_juridique_libelle ?? societe.nature_juridique ?? null,
    activite: societe.activite_principale_libelle ?? societe.activite_principale ?? null,
    adresseSiege: formaterAdresse(societe.siege),
    adresseLocale: etablissementLocal(societe, codeCommune),
    dirigeant: extraireDirigeant(societe),
    dateCreation: societe.date_creation ?? null,
    effectif: societe.tranche_effectif_salarie ?? null,
    confiance,
    lienAnnuaire: `https://annuaire-entreprises.data.gouv.fr/entreprise/${societe.siren}`,
  };
}

/** Cache disque : le registre bouge peu d'un mois à l'autre, inutile de tout refaire. */
async function lireCache(chemin) {
  try {
    return new Map(Object.entries(JSON.parse(await fs.readFile(chemin, 'utf8'))));
  } catch {
    return new Map();
  }
}

async function ecrireCache(chemin, cache) {
  await fs.mkdir(path.dirname(chemin), { recursive: true });
  await fs.writeFile(chemin, JSON.stringify(Object.fromEntries(cache)));
}

/**
 * Complète chaque centrale avec son propriétaire quand il est identifiable.
 * Renvoie le tableau enrichi et quelques compteurs pour le journal.
 */
export async function rattacherProprietaires(
  centrales,
  { cheminCache, budgetMs = 30 * 60_000, journal = console.log },
) {
  const cache = await lireCache(cheminCache);
  const cacheDepart = cache.size;
  const echeance = Date.now() + budgetMs;
  let appels = 0;

  const aChercher = centrales.filter((c) => c.nom && !cache.has(`${c.nom}|${c.codeCommune}`));
  journal(
    `Identification des propriétaires : ${cache.size} en cache, ${aChercher.length} à rechercher ` +
      `(budget : ${Math.round(budgetMs / 60_000)} min)…`,
  );

  const { traites } = await enFileLimitee(
    aChercher,
    async (centrale) => {
      const cle = `${centrale.nom}|${centrale.codeCommune}`;
      if (cache.has(cle)) return;
      appels += 1;
      cache.set(cle, await interroger(centrale.nom, centrale.codeCommune));
      if (appels % 100 === 0) {
        journal(`   ${appels}/${aChercher.length} recherches effectuées…`);
        // On enregistre au fil de l'eau : ce qui est trouvé est acquis, même si
        // le passage est interrompu avant la fin.
        await ecrireCache(cheminCache, cache);
      }
    },
    // L'API se met à étrangler franchement au-delà de quelques centaines d'appels
    // soutenus : mieux vaut un débit modeste et régulier qu'un départ rapide suivi
    // d'attentes de plusieurs secondes par requête.
    { concurrence: 2, parSeconde: 3, continuer: () => Date.now() < echeance },
  );

  const restants = aChercher.length - traites;
  if (restants > 0) {
    journal(
      `   ⏱ budget épuisé : ${restants} centrales restent à identifier. ` +
        'Elles le seront à la prochaine mise à jour, le travail déjà fait est conservé.',
    );
  }

  const enrichies = centrales.map((centrale) => ({
    ...centrale,
    proprietaire: centrale.nom ? (cache.get(`${centrale.nom}|${centrale.codeCommune}`) ?? null) : null,
  }));

  await ecrireCache(cheminCache, cache);

  const identifiees = enrichies.filter((c) => c.proprietaire).length;
  journal(
    `   ${identifiees}/${enrichies.length} centrales rattachées à une société ` +
      `(${Math.round((identifiees / Math.max(enrichies.length, 1)) * 100)} %) · ` +
      `${appels} appels API, cache passé de ${cacheDepart} à ${cache.size} entrées.`,
  );

  return { centrales: enrichies, identifiees };
}
