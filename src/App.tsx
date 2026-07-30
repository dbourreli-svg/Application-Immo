import { useEffect, useState } from 'react';
import { VentesPage } from './pages/VentesPage';
import { PhotovoltaiquePage } from './pages/PhotovoltaiquePage';
import './App.css';

const PAGES = [
  { cle: 'ventes', titre: 'Ventes · Montpellier', emoji: '🏠' },
  { cle: 'photovoltaique', titre: 'Photovoltaïque · Hauts-de-France', emoji: '☀️' },
] as const;

type ClePage = (typeof PAGES)[number]['cle'];

/**
 * Navigation par ancre (`#/photovoltaique`) plutôt que par chemin : c'est la
 * seule façon d'avoir des liens partageables sur GitHub Pages, qui ne sait pas
 * réécrire les URL vers `index.html`.
 */
function lirePage(): ClePage {
  return window.location.hash.includes('photovoltaique') ? 'photovoltaique' : 'ventes';
}

export default function App() {
  const [page, setPage] = useState<ClePage>(lirePage);

  useEffect(() => {
    const surChangement = () => setPage(lirePage());
    window.addEventListener('hashchange', surChangement);
    return () => window.removeEventListener('hashchange', surChangement);
  }, []);

  return (
    <div className="app">
      <nav className="menu" aria-label="Sections du site">
        {PAGES.map((entree) => (
          <a
            key={entree.cle}
            href={`#/${entree.cle}`}
            className={`menu-onglet ${page === entree.cle ? 'menu-onglet--actif' : ''}`}
            aria-current={page === entree.cle ? 'page' : undefined}
          >
            <span aria-hidden="true">{entree.emoji}</span> {entree.titre}
          </a>
        ))}
      </nav>

      {page === 'photovoltaique' ? <PhotovoltaiquePage /> : <VentesPage />}
    </div>
  );
}
