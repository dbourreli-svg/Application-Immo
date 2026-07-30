import { useMemo, useState } from 'react';
import { usePvData } from '../data/usePvData';
import { PvStats } from '../components/pv/PvStats';
import { PvList } from '../components/pv/PvList';
import { PvMap } from '../components/pv/PvMap';
import { PvFiche } from '../components/pv/PvFiche';
import { formaterDate, formaterNombre } from '../utils/format';
import { formaterPuissance } from '../utils/pv';
import type { Installation } from '../types';

const sansAccent = (valeur: string) =>
  valeur
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Cherche dans le nom déclaré, la commune, le code postal et le propriétaire. */
function correspond(installation: Installation, termes: string[]) {
  const champs = sansAccent(
    [
      installation.nom,
      installation.communeNom,
      installation.codePostal,
      installation.nomDepartement,
      installation.proprietaire?.nom,
      installation.proprietaire?.siren,
      installation.proprietaire?.dirigeant?.nom,
    ]
      .filter(Boolean)
      .join(' '),
  );
  return termes.every((terme) => champs.includes(terme));
}

export function PhotovoltaiquePage() {
  const { donnees, chargement, erreur } = usePvData();
  const [recherche, setRecherche] = useState('');
  const [selectionId, setSelectionId] = useState<string | null>(null);

  const installationsAffichees = useMemo(() => {
    if (!donnees) return [];
    const termes = sansAccent(recherche).split(/\s+/).filter(Boolean);
    if (termes.length === 0) return donnees.installations;
    return donnees.installations.filter((installation) => correspond(installation, termes));
  }, [donnees, recherche]);

  const selectionnee = useMemo(
    () => donnees?.installations.find((i) => i.id === selectionId) ?? null,
    [donnees, selectionId],
  );

  if (chargement) {
    return (
      <div className="etat-plein">
        <div className="spinner" />
        <p>Chargement des centrales photovoltaïques…</p>
      </div>
    );
  }

  if (erreur || !donnees) {
    return (
      <div className="etat-plein">
        <p className="etat-titre">Les données ne sont pas encore disponibles</p>
        <p className="etat-detail">
          Le fichier des centrales n&apos;a pas pu être chargé. S&apos;il s&apos;agit d&apos;une
          première mise en ligne, la récupération des données est peut-être encore en cours.
        </p>
      </div>
    );
  }

  return (
    <>
      <header className="entete">
        <div>
          <h1>Centrales photovoltaïques · Hauts-de-France</h1>
          <p className="entete-sous-titre">
            {formaterNombre(donnees.stats.nombre)} installations de plus de{' '}
            {donnees.puissanceMinKwc} kWc ·{' '}
            {formaterPuissance(donnees.stats.puissanceTotaleKwc)} au total · données du{' '}
            {formaterDate(donnees.genereLe.slice(0, 10))}
          </p>
        </div>
        <p className="entete-source">
          Sources : registre national des installations (RTE / Enedis), appels d&apos;offres de
          l&apos;État, base des entreprises
        </p>
      </header>

      <main className="contenu">
        <aside className="panneau-gauche">
          <PvStats stats={donnees.stats} installationsAffichees={installationsAffichees} />
          <PvList
            installations={installationsAffichees}
            recherche={recherche}
            onRechercheChange={setRecherche}
            selectionnee={selectionId}
            onSelectionner={setSelectionId}
          />
        </aside>

        <section className="panneau-droit">
          <PvMap
            installations={installationsAffichees}
            selectionnee={selectionnee}
            onSelectionner={setSelectionId}
          />
          {selectionnee && (
            <PvFiche installation={selectionnee} onFermer={() => setSelectionId(null)} />
          )}
        </section>
      </main>
    </>
  );
}
