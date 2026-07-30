# Ventes immobilières · littoral sud de Montpellier

Un site qui affiche sur une carte **toutes les ventes immobilières réelles des 12 derniers mois**
dans 12 communes du littoral au sud de Montpellier.

À gauche, la liste des villes avec le nombre de ventes et le prix médian au m².
À droite, la carte : chaque point est une vente. En cliquant dessus, vous voyez le prix,
la date, le prix au m², la surface, le nombre de pièces et l'adresse.

---

## Où voir le site

**https://dbourreli-svg.github.io/Application-Immo/**

Le site fonctionne aussi bien sur ordinateur que sur téléphone.

---

## D'où viennent les données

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

## Le site se met à jour tout seul

**Vous n'avez rien à faire.** Chaque mois, le site va chercher automatiquement les nouvelles
ventes publiées et se remet à jour tout seul.

### Si vous voulez forcer une mise à jour tout de suite

1. Allez sur la page GitHub du projet.
2. Cliquez sur l'onglet **Actions** (en haut).
3. Dans la liste à gauche, cliquez sur **« Mise à jour des données et mise en ligne du site »**.
4. Cliquez sur le bouton **« Run workflow »** à droite, puis confirmez.
5. Attendez quelques minutes : le site se met à jour tout seul.

---

## ⚙️ À faire une seule fois, au tout début

Pour que le site apparaisse en ligne, il faut activer l'hébergement. **Seul le propriétaire
du dépôt peut le faire** (GitHub ne permet pas de l'automatiser). Ça prend 30 secondes :

1. Sur la page GitHub du projet, cliquez sur **Settings** (Réglages).
2. Dans le menu de gauche, cliquez sur **Pages**.
3. À la ligne **« Source »**, choisissez **« GitHub Actions »**.
4. C'est tout — le site sera en ligne quelques minutes plus tard.

---

## En cas de problème

Si le site n'affiche plus rien ou ne se met plus à jour :

1. Allez dans l'onglet **Actions** du projet sur GitHub.
2. Regardez la liste : une **croix rouge ❌** signifie qu'une mise à jour a échoué
   (le plus souvent, le site data.gouv.fr était momentanément indisponible).
3. Vous pouvez relancer vous-même avec **« Run workflow »** (voir plus haut).
4. Si ça échoue encore, faites une capture d'écran de cette page et transmettez-la
   à la personne qui s'occupe du site.

Bon à savoir : si une mise à jour échoue, **le site en ligne reste inchangé** —
vous ne perdez jamais l'affichage précédent.

---

## Partie technique (pour un développeur)

Site statique React + TypeScript, construit avec Vite, carte avec Leaflet et
fond OpenStreetMap (aucune clé d'API nécessaire). Hébergé sur GitHub Pages.

```bash
npm install         # installer les dépendances
npm run fetch-data  # télécharger et préparer les ventes -> public/data/ventes.json
npm run dev         # lancer le site en local
npm run build       # construire la version de production
```

- `scripts/fetch-data.mjs` télécharge les CSV geo-dvf du département 34, filtre sur les
  12 communes et les 12 derniers mois, **regroupe les lignes par `id_mutation`** (une vente
  s'étale sur plusieurs lignes quand elle comprend plusieurs lots), puis calcule les prix au m².
  Les € /m² bâti et terrain sont volontairement gardés dans deux champs distincts : ils ne sont
  pas comparables.
- Le fichier `public/data/ventes.json` n'est **pas versionné** : il est régénéré à chaque
  déploiement par `.github/workflows/deploy.yml`.
- `vite.config.ts` fixe `base: '/Application-Immo/'`, indispensable pour GitHub Pages.
- Le filtrage des communes se fait sur le **nom normalisé** (sans accents ni tirets) plutôt que
  sur des codes INSEE codés en dur ; le code INSEE réel est repris des données et affiché dans
  les logs du script.
