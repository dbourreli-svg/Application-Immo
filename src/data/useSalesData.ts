import { useEffect, useState } from 'react';
import type { DonneesVentes } from '../types';

interface Etat {
  donnees: DonneesVentes | null;
  chargement: boolean;
  erreur: string | null;
}

export function useSalesData(): Etat {
  const [etat, setEtat] = useState<Etat>({ donnees: null, chargement: true, erreur: null });

  useEffect(() => {
    let annule = false;

    fetch(`${import.meta.env.BASE_URL}data/ventes.json`)
      .then((reponse) => {
        if (!reponse.ok) throw new Error(`Fichier de données introuvable (${reponse.status})`);
        return reponse.json() as Promise<DonneesVentes>;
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
