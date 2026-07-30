import { useEffect, useState } from 'react';
import type { DonneesPv } from '../types';

interface Etat {
  donnees: DonneesPv | null;
  chargement: boolean;
  erreur: string | null;
}

/** Même principe que `useSalesData` : un seul fichier JSON préparé au déploiement. */
export function usePvData(): Etat {
  const [etat, setEtat] = useState<Etat>({ donnees: null, chargement: true, erreur: null });

  useEffect(() => {
    let annule = false;

    fetch(`${import.meta.env.BASE_URL}data/photovoltaique.json`)
      .then((reponse) => {
        if (!reponse.ok) throw new Error(`Fichier de données introuvable (${reponse.status})`);
        return reponse.json() as Promise<DonneesPv>;
      })
      .then((donnees) => {
        if (!annule) setEtat({ donnees, chargement: false, erreur: null });
      })
      .catch((erreur: Error) => {
        if (!annule) setEtat({ donnees: null, chargement: false, erreur: erreur.message });
      });

    return () => {
      annule = true;
    };
  }, []);

  return etat;
}
