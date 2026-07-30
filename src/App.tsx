import { useMemo, useState } from 'react';
import { useSalesData } from './data/useSalesData';
import { CityList } from './components/CityList';
import { MapView } from './components/MapView';
import { LoadingState } from './components/LoadingState';
import { EmptyState } from './components/EmptyState';
import { formaterDate } from './utils/format';
import './App.css';

export default function App() {
  const { donnees, chargement, erreur } = useSalesData();
  const [communeSelectionnee, setCommuneSelectionnee] = useState<string | null>(null);

  const ventesAffichees = useMemo(() => {
    if (!donnees) return [];
    return communeSelectionnee
      ? donnees.ventes.filter((v) => v.communeCode === communeSelectionnee)
      : donnees.ventes;
  }, [donnees, communeSelectionnee]);

  const nomCommuneSelectionnee =
    donnees?.communes.find((c) => c.code === communeSelectionnee)?.nom ?? null;

  if (chargement) return <LoadingState />;

  if (erreur || !donnees) {
    return (
      <div className="etat-plein">
        <p className="etat-titre">Les données ne sont pas encore disponibles</p>
        <p className="etat-detail">
          Le fichier des ventes n&apos;a pas pu être chargé. S&apos;il s&apos;agit d&apos;une
          première mise en ligne, la récupération des données est peut-être encore en cours.
        </p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="entete">
        <div>
          <h1>Ventes immobilières · littoral sud de Montpellier</h1>
          <p className="entete-sous-titre">
            {donnees.ventes.length} ventes enregistrées entre le {formaterDate(donnees.fenetreDebut)}{' '}
            et le {formaterDate(donnees.fenetreFin)}
            {donnees.donneesDisponiblesJusquAu
              ? ` · dernière vente publiée le ${formaterDate(donnees.donneesDisponiblesJusquAu)}`
              : ''}
          </p>
        </div>
        <p className="entete-source">Source : données officielles DVF (data.gouv.fr)</p>
      </header>

      <main className="contenu">
        <aside className="panneau-gauche">
          <CityList
            communes={donnees.communes}
            communeSelectionnee={communeSelectionnee}
            onSelectionner={setCommuneSelectionnee}
            totalVentes={donnees.ventes.length}
          />
        </aside>

        <section className="panneau-droit">
          {ventesAffichees.length === 0 ? (
            <EmptyState
              communeNom={nomCommuneSelectionnee}
              donneesDisponiblesJusquAu={donnees.donneesDisponiblesJusquAu}
            />
          ) : (
            <MapView ventes={ventesAffichees} cle={communeSelectionnee ?? 'toutes'} />
          )}
        </section>
      </main>
    </div>
  );
}
