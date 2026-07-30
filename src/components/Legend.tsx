import { COULEURS_TYPE } from '../utils/couleurs';
import { LIBELLES_TYPE } from '../utils/format';

const ORDRE = ['maison', 'appartement', 'terrain', 'autre'];

export function Legend() {
  return (
    <div className="legende">
      {ORDRE.map((type) => (
        <span key={type} className="legende-item">
          <span className="pastille" style={{ backgroundColor: COULEURS_TYPE[type] }} />
          {LIBELLES_TYPE[type]}
        </span>
      ))}
    </div>
  );
}
