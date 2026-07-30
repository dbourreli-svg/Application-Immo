import { formaterDate } from '../utils/format';

interface Props {
  communeNom: string | null;
  donneesDisponiblesJusquAu: string | null;
}

export function EmptyState({ communeNom, donneesDisponiblesJusquAu }: Props) {
  return (
    <div className="etat-plein">
      <p className="etat-titre">
        {communeNom
          ? `Aucune vente trouvée à ${communeNom} sur la période`
          : 'Aucune vente trouvée sur la période'}
      </p>
      <p className="etat-detail">
        Les ventes sont publiées par l&apos;administration avec plusieurs mois de décalage.
        {donneesDisponiblesJusquAu
          ? ` Les données vont actuellement jusqu'au ${formaterDate(donneesDisponiblesJusquAu)}.`
          : ''}{' '}
        Une absence de vente ici ne veut donc pas forcément dire qu&apos;il ne s&apos;en est pas fait.
      </p>
    </div>
  );
}
