/**
 * Ce que le registre ne dit pas, et qu'on déduit.
 *
 * Aucune base publique ne publie le nombre de panneaux ni le type d'implantation
 * d'une centrale. Ces deux informations sont donc **calculées** ici, et l'interface
 * les présente systématiquement comme des estimations. Rien de ce que produit ce
 * fichier ne doit être présenté comme une donnée officielle.
 */

/** Puissance d'un module photovoltaïque courant aujourd'hui (2020-2026). */
export const PUISSANCE_PANNEAU_WC = 500;
/** Surface hors-tout d'un module de cette puissance. */
export const SURFACE_PANNEAU_M2 = 2.3;

export const estimerPanneaux = (puissanceKwc) =>
  Math.round((puissanceKwc * 1000) / PUISSANCE_PANNEAU_WC);

export const estimerSurfaceM2 = (puissanceKwc) =>
  Math.round(estimerPanneaux(puissanceKwc) * SURFACE_PANNEAU_M2);

const sansAccent = (valeur) =>
  (valeur ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// L'ordre compte : « ferme solaire » est une centrale au sol, « ferme » tout court
// est une exploitation agricole, donc une toiture. Le premier motif qui accroche gagne.
const MOTIFS = [
  ['ombriere', /ombrier|parking|abri voiture|carport/],
  ['sol', /au sol|centrale au sol|ferme solaire|parc (solaire|photovolt|pv)|friche|carriere|ancienne decharge|terril|aerodrome/],
  [
    'toiture',
    /toiture|toit|hangar|batiment|bat\b|entrepot|usine|serre|grange|stabulation|magasin|supermarche|hypermarche|halle|atelier|gymnase|ecole|college|lycee|centre commercial|logistique|plateforme|silo|exploitation|ferme|eleva(ge|ur)|cooperative/,
  ],
];

/**
 * Devine le type d'implantation à partir du nom déclaré au registre, puis de la
 * puissance. Renvoie `inconnu` plutôt que de trancher au hasard.
 */
export function classerType(nom, puissanceKwc, technologie) {
  const texte = `${sansAccent(nom)} ${sansAccent(technologie)}`;

  for (const [type, motif] of MOTIFS) {
    if (motif.test(texte)) return type;
  }

  // Au-delà de 5 MWc, une toiture française est une rareté : les grandes
  // puissances sont presque toujours des centrales au sol.
  if (puissanceKwc >= 5000) return 'sol';

  return 'inconnu';
}

export function enrichirEstimations(centrale) {
  return {
    ...centrale,
    type: classerType(centrale.nom, centrale.puissanceKwc, centrale.technologie),
    panneauxEstimes: estimerPanneaux(centrale.puissanceKwc),
    surfaceEstimeeM2: estimerSurfaceM2(centrale.puissanceKwc),
  };
}
