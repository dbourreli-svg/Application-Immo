const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

const nombres = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

const dateCourte = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export const formaterPrix = (valeur: number) => euros.format(valeur);

export const formaterNombre = (valeur: number) => nombres.format(valeur);

export const formaterDate = (iso: string) => dateCourte.format(new Date(`${iso}T12:00:00`));

export const formaterSurface = (valeur: number) => `${nombres.format(valeur)} m²`;

export const formaterPrixM2 = (valeur: number) => `${nombres.format(valeur)} €/m²`;

export const LIBELLES_TYPE: Record<string, string> = {
  maison: 'Maison',
  appartement: 'Appartement',
  terrain: 'Terrain',
  autre: 'Autre',
};
