/** Heights in a regular grid. */
export interface Surface {
  rows: number;
  columns: number;
  /** Row by row, from the front to the back. */
  heights: Float32Array;
  lowest: number;
  highest: number;
  /** The unit of the heights, where there is one. */
  unit?: string;
}

export function createSurface(rows: number, columns: number, heights: Float32Array): Surface {
  let lowest = Infinity;
  let highest = -Infinity;
  for (const height of heights) {
    if (height < lowest) lowest = height;
    if (height > highest) highest = height;
  }
  return { rows, columns, heights, lowest, highest };
}

/** Takes every second, third or fourth point, so that no side has more than a number of points. */
export function thin(surface: Surface, longest: number): Surface {
  const step = Math.ceil((Math.max(surface.rows, surface.columns) - 1) / (longest - 1));
  if (step <= 1) return surface;
  const rows = Math.floor((surface.rows - 1) / step) + 1;
  const columns = Math.floor((surface.columns - 1) / step) + 1;
  const heights = new Float32Array(rows * columns);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      heights[row * columns + column] = surface.heights[row * step * surface.columns + column * step];
    }
  }
  return createSurface(rows, columns, heights);
}
