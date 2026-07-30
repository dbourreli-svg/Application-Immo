# Application Immo

Deux outils cartographiques, sur un seul site, avec un menu en haut pour passer de l'un à l'autre :

| Page | Ce qu'elle montre |
|---|---|
| 🏠 **Ventes · Montpellier** | Toutes les ventes immobilières réelles des 12 derniers mois dans 12 communes du littoral au sud de Montpellier |
| ☀️ **Photovoltaïque · Hauts-de-France** | Toutes les centrales solaires de plus de 50 kWc de la région, avec leur propriétaire |

**https://dbourreli-svg.github.io/Application-Immo/**

Le site fonctionne aussi bien sur ordinateur que sur téléphone.

---

## 🏠 Page « Ventes · Montpellier »

À gauche, la liste des villes avec le nombre de ventes et le prix médian au m².
À droite, la carte : chaque point est une vente. En cliquant dessus, vous voyez le prix,
la date, le prix au m², la surface, le nombre de pièces et l'adresse.

### D'où viennent les données

Ce ne sont pas des estimations : ce sont les **ventes réellement enregistrées chez le notaire**,
publiées gratuitement par l'État français (base « DVF », Demandes de Valeurs Foncières,
sur data.gouv.fr).

⚠️ **Important à savoir** : l'État publie ces ventes avec **plusieurs mois de décalage**
(souvent 3 à 6 mois). Les toutes dernières semaines apparaissent donc vides sur la carte.
Ce n'est pas un bug : ces ventes existent, elles ne sont simplement pas encore publiées.
Le site affiche en haut la date de la dernière vente connue.

### Les 12 communes suivies

Lattes · Pérols · Mauguio (Carnon) · Palavas-les-Flots · Villeneuve-lès-Maguelone ·
Vic-la-Gardiole · Mireval · Frontignan · Balaruc-les-Bains · Sète · La Grande-Motte · Marseillan

---

## ☀️ Page « Photovoltaïque · Hauts-de-France »

À gauche : les chiffres clés, un bouton pour tout exporter vers Excel, et la liste des
centrales de la plus puissante à la plus petite (avec une barre de recherche).
À droite : la carte. Chaque rond est une centrale — plus il est gros, plus elle est puissante.
Un clic ouvre sa fiche complète.

### Ce que contient une fiche

Puissance · type (toiture, ombrière ou centrale au sol) · dates de mise en service et de
raccordement · production annuelle · régime de vente de l'électricité · et surtout
**le propriétaire** : raison sociale, SIREN, forme juridique, adresse du siège, dirigeant,
avec un lien vers sa fiche officielle.

### Les cinq départements couverts

Aisne (02) · Nord (59) · Oise (60) · Pas-de-Calais (62) · Somme (80)

### D'où viennent les données

| Information | Source |
|---|---|
| Les centrales, une par une | **Registre national des installations de production et de stockage d'électricité**, produit par RTE à partir de ses données et de celles d'Enedis, publié chaque mois sur ODRÉ |
| Les projets pas encore construits | **Lauréats des appels d'offres de l'État** (data.gouv.fr) |
| Les informations sur la société | **API Recherche d'Entreprises** (data.gouv.fr) |
| Les positions sur la carte | API Adresse et geo.api.gouv.fr |

### ⚠️ Trois limites à connaître — elles ne viennent pas du site

1. **Aucun téléphone ni email de propriétaire.** Ces données ne sont pas publiées par
   l'administration. La fiche donne l'adresse du siège et le nom du dirigeant : c'est le
   maximum légalement disponible.
2. **L'adresse exacte du toit n'est pas publique.** Le registre s'arrête à la commune.
   Le site place le point à l'adresse précise quand il a pu la retrouver via la société
   (pastille verte **« Position : adresse »**), sinon au centre de la commune (pastille orange
   **« Position approx. »**). Les centrales d'une même commune sont légèrement écartées les
   unes des autres pour rester cliquables.
3. **Le nombre de panneaux n'existe dans aucune base.** Il est estimé à partir de la
   puissance (panneau de 500 W, 2,3 m²) et affiché comme tel. Le type toiture / ombrière /
   sol est lui aussi déduit du nom déclaré : il reste des « type inconnu ».

Quand la société n'a pas pu être identifiée avec certitude, le site l'écrit
(« propriétaire non identifié », ou mention « rattachement probable ») plutôt que de deviner.

---

## Le site se met à jour tout seul

**Vous n'avez rien à faire.** Chaque mois, le site va chercher automatiquement les nouvelles
ventes et les nouvelles centrales publiées, et se remet à jour tout seul.

### Si vous voulez forcer une mise à jour tout de suite

1. Allez sur la page GitHub du projet.
2. Cliquez sur l'onglet **Actions** (en haut).
3. Dans la liste à gauche, cliquez sur **« Mise à jour des données et mise en ligne du site »**.
4. Cliquez sur le bouton **« Run workflow »** à droite, puis confirmez.
5. Attendez quelques minutes : le site se met à jour tout seul.

---

## ⚙️ À faire une seule fois, au tout début

Pour que le site apparaisse en ligne, il faut activer l'hébergement une première fois :

1. Sur la page GitHub du projet, cliquez sur **Settings** (Réglages).
2. Dans le menu de gauche, cliquez sur **Pages**.
3. À la ligne **« Source »**, choisissez **« GitHub Actions »**.
4. C'est tout — le site sera en ligne quelques minutes plus tard.

---

## En cas de problème

Si le site n'affiche plus rien ou ne se met plus à jour :

1. Allez dans l'onglet **Actions** du projet sur GitHub.
2. Regardez la liste : une **croix rouge ❌** signifie qu'une mise à jour a échoué
   (le plus souvent, une des sources de données était momentanément indisponible).
3. Vous pouvez relancer vous-même avec **« Run workflow »** (voir plus haut).
4. Si ça échoue encore, faites une capture d'écran de cette page et transmettez-la
   à la personne qui s'occupe du site.

Bon à savoir : si une mise à jour échoue, **le site en ligne reste inchangé** —
vous ne perdez jamais l'affichage précédent.

---

## Partie technique (pour un développeur)

Site statique React + TypeScript, construit avec Vite, cartes avec Leaflet et fond
OpenStreetMap (aucune clé d'API nécessaire). Hébergé sur GitHub Pages. Navigation entre les
deux pages par ancre (`#/ventes`, `#/photovoltaique`) — pas de routeur, GitHub Pages ne sait
pas réécrire les URL. `vite.config.ts` fixe `base: '/Application-Immo/'`, indispensable pour
GitHub Pages.

```bash
npm install         # installer les dépendances
npm run fetch-data  # ventes DVF          -> public/data/ventes.json
npm run fetch-pv    # centrales solaires  -> public/data/photovoltaique.json
npm run dev         # lancer le site en local
npm run build       # construire la version de production
```

Les deux fichiers de `public/data/` ne sont **pas versionnés** : ils sont régénérés à chaque
déploiement par `.github/workflows/deploy.yml`.

### `scripts/fetch-data.mjs` — les ventes

Télécharge les CSV geo-dvf du département 34, filtre sur les 12 communes et les 12 derniers
mois, **regroupe les lignes par `id_mutation`** (une vente s'étale sur plusieurs lignes quand
elle comprend plusieurs lots), puis calcule les prix au m². Les € /m² bâti et terrain sont
volontairement gardés dans deux champs distincts : ils ne sont pas comparables. Le filtrage
des communes se fait sur le **nom normalisé** plutôt que sur des codes INSEE codés en dur.

### `scripts/fetch-pv.mjs` — les centrales

Enchaîne `scripts/lib/registre.mjs` (ODRÉ), `projets.mjs` (appels d'offres),
`entreprises.mjs` (sociétés) et `geo.mjs` (positions).

Points d'attention :

- **Les colonnes du registre changent d'une édition à l'autre.** `registre.mjs` lit le schéma
  du jeu de données, rattache chaque information par alias, et **journalise la correspondance
  trouvée** : en cas de rupture, le log dit immédiatement quelle colonne a bougé. Trois
  filtres serveur sont tentés, du plus précis au plus large, avant abandon.
- Les lignes où `nbInstallations > 1` sont écartées : ce sont les agrégats réglementaires des
  installations de moins de 36 kVA (arrêté du 7 juillet 2016), qui ne désignent aucune
  centrale nommable.
- `projets.mjs` est **volontairement non bloquant** : la structure des fichiers d'appels
  d'offres varie à chaque période. En cas d'échec, le script continue avec les seules
  centrales en service et l'explique dans le journal.
- `entreprises.mjs` n'accepte un rattachement que si les mots distinctifs du nom concordent
  (égalité stricte → `exacte`, Jaccard ≥ 0,5 → `probable`) ; sinon `null`. Le résultat est mis
  en cache dans `.cache/entreprises.json`, restauré d'un déploiement à l'autre par
  `actions/cache`, ce qui évite de réinterroger l'API pour des milliers de centrales inchangées.
- Toutes les API publiques passent par `enFileLimitee` (`scripts/lib/http.mjs`) pour rester
  sous leurs quotas (7 appels/s côté recherche-entreprises).
- Comme `fetch-data.mjs`, le script **échoue sans rien écrire** si une source obligatoire est
  indisponible : le site en ligne reste intact.

Les fonctions de déduction (nombre de panneaux, surface, type d'implantation) sont isolées
dans `scripts/lib/pv.mjs` — c'est le seul endroit du dépôt qui produit des valeurs non
officielles, et l'interface les étiquette toutes comme des estimations.

Toutes les URL de sources sont surchargeables par variable d'environnement (`ODRE_BASE_URL`,
`GEO_API_BASE`, `BAN_API_BASE`, `RECHERCHE_ENTREPRISES_BASE`, `DATA_GOUV_BASE`), ce qui permet
de rejouer toute la collecte contre un serveur de test.
