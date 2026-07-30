import { Readable } from 'node:stream';
import zlib from 'node:zlib';

/**
 * Opens a streaming, decompressed CSV read stream for one geo-dvf department/year file.
 * Returns { url, stream: null, status: 404 } when the file doesn't exist yet
 * (e.g. the current year's data hasn't been published) instead of throwing,
 * since that's an expected, recoverable case for this pipeline.
 */
const BASE_URL = process.env.GEO_DVF_BASE_URL ?? 'https://files.data.gouv.fr/geo-dvf/latest/csv';

export async function openDeptCsvStream(year, departement) {
  const url = `${BASE_URL}/${year}/departements/${departement}.csv.gz`;
  const response = await fetch(url);

  if (response.status === 404) {
    return { url, stream: null, status: 404 };
  }
  if (!response.ok || !response.body) {
    throw new Error(`Échec du téléchargement de ${url} (statut HTTP ${response.status})`);
  }

  const nodeStream = Readable.fromWeb(response.body);
  const gunzip = zlib.createGunzip();
  return { url, stream: nodeStream.pipe(gunzip), status: response.status };
}
