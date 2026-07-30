/**
 * Petit client HTTP partagé par les scripts de collecte.
 *
 * Toutes les sources utilisées (ODRÉ, data.gouv.fr, geo.api.gouv.fr,
 * api-adresse, recherche-entreprises) sont des services publics gratuits qui
 * répondent parfois par un 429/5xx passager : on retente avec un délai qui
 * double à chaque essai plutôt que de faire échouer toute la collecte.
 */

const UA = 'Application-Immo/1.0 (+https://github.com/dbourreli-svg/Application-Immo)';

const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class ErreurHttp extends Error {
  constructor(url, status) {
    super(`Échec HTTP ${status} sur ${url}`);
    this.status = status;
    this.url = url;
  }
}

export async function recupererTexte(url, { essais = 4, delaiInitial = 1500, entetes = {} } = {}) {
  let derniereErreur;

  for (let essai = 0; essai < essais; essai += 1) {
    let attenteImposee = null;

    try {
      const reponse = await fetch(url, { headers: { 'User-Agent': UA, ...entetes } });
      if (reponse.ok) return await reponse.text();
      // 4xx autre que 429 : inutile de retenter, la requête elle-même est en cause.
      if (reponse.status < 500 && reponse.status !== 429) throw new ErreurHttp(url, reponse.status);
      // Quand le service dit lui-même combien de temps attendre, on l'écoute :
      // c'est ce qui évite de s'enfoncer dans l'étranglement en insistant.
      if (reponse.status === 429) {
        const entete = Number.parseFloat(reponse.headers.get('retry-after') ?? '');
        if (Number.isFinite(entete)) attenteImposee = Math.min(entete * 1000, 30_000);
      }
      derniereErreur = new ErreurHttp(url, reponse.status);
    } catch (erreur) {
      if (erreur instanceof ErreurHttp && erreur.status < 500 && erreur.status !== 429) throw erreur;
      derniereErreur = erreur;
    }
    if (essai < essais - 1) await attendre(attenteImposee ?? delaiInitial * 2 ** essai);
  }

  throw derniereErreur;
}

export async function recupererJson(url, options) {
  const texte = await recupererTexte(url, options);
  try {
    return JSON.parse(texte);
  } catch {
    throw new Error(`Réponse non-JSON depuis ${url} (${texte.slice(0, 200)}…)`);
  }
}

/**
 * Exécute `traiter` sur chaque élément avec une concurrence bornée et un débit
 * maximal, pour rester sous les quotas des API publiques.
 *
 * `continuer` permet d'arrêter proprement en cours de route (budget de temps
 * épuisé) : les éléments non traités gardent simplement `undefined`, et
 * l'appelant décide quoi en faire. Le nombre d'éléments réellement traités est
 * renvoyé pour pouvoir le journaliser.
 */
export async function enFileLimitee(
  elements,
  traiter,
  { concurrence = 4, parSeconde = 6, continuer = () => true } = {},
) {
  const resultats = new Array(elements.length);
  const intervalle = 1000 / parSeconde;
  let index = 0;
  let prochainDepart = 0;
  let traites = 0;

  const ouvrier = async () => {
    while (index < elements.length) {
      if (!continuer()) return;
      const i = index;
      index += 1;

      const maintenant = Date.now();
      const depart = Math.max(maintenant, prochainDepart);
      prochainDepart = depart + intervalle;
      if (depart > maintenant) await attendre(depart - maintenant);

      resultats[i] = await traiter(elements[i], i);
      traites += 1;
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrence, elements.length) }, ouvrier));
  return { resultats, traites };
}
