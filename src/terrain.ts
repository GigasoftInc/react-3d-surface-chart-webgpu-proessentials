import { createSurface, type Surface } from './surface';

const HEADER = 16;

/** Loads one of the height files of this app. */
export async function loadTerrain(address: string, signal: AbortSignal): Promise<Surface> {
  const response = await fetch(address, { signal });
  if (!response.ok || !response.body) throw new Error('The terrain could not be loaded.');
  const unzipped = response.body.pipeThrough(new DecompressionStream('gzip'));
  return unpack(await new Response(unzipped).arrayBuffer());
}

/**
 * A file has 16 bits per height, first all low bytes, then all high bytes. Each height is stored as the difference
 * to what its neighbors at the left and in front let expect, that makes the file small.
 */
export function unpack(file: ArrayBuffer): Surface {
  const header = new DataView(file, 0, HEADER);
  const columns = header.getUint32(0, true);
  const rows = header.getUint32(4, true);
  const lowest = header.getFloat32(8, true);
  const highest = header.getFloat32(12, true);
  const count = rows * columns;
  const low = new Uint8Array(file, HEADER, count);
  const high = new Uint8Array(file, HEADER + count, count);

  const steps = new Uint16Array(count);
  const heights = new Float32Array(count);
  const scale = (highest - lowest) / 65535;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const i = row * columns + column;
      const left = column > 0 ? steps[i - 1] : 0;
      const front = row > 0 ? steps[i - columns] : 0;
      const corner = row > 0 && column > 0 ? steps[i - columns - 1] : 0;
      // The array keeps the lower 16 bits of the sum.
      steps[i] = low[i] + high[i] * 256 + left + front - corner;
      heights[i] = lowest + steps[i] * scale;
    }
  }
  return createSurface(rows, columns, heights);
}
