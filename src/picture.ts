/** The size of a picture that is reduced to a longest side. Small pictures stay as they are. */
export function fit(width: number, height: number, longest: number) {
  const scale = Math.min(1, longest / Math.max(width, height));
  return { columns: Math.max(2, Math.round(width * scale)), rows: Math.max(2, Math.round(height * scale)) };
}

/** The brightness of each pixel from 0 to 255. The lowest row of the picture comes first. */
export function brightness(pixels: Uint8ClampedArray, columns: number, rows: number): Float32Array {
  const light = (pixel: number) => 0.2126 * pixels[pixel] + 0.7152 * pixels[pixel + 1] + 0.0722 * pixels[pixel + 2];

  // A dark logo without a background gets a white one, a bright logo a black one.
  let covered = 0;
  let sum = 0;
  for (let pixel = 0; pixel < pixels.length; pixel += 4) {
    covered += pixels[pixel + 3];
    sum += pixels[pixel + 3] * light(pixel);
  }
  const background = sum < 128 * covered ? 255 : 0;

  const values = new Float32Array(rows * columns);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const pixel = ((rows - 1 - row) * columns + column) * 4;
      const cover = pixels[pixel + 3] / 255;
      values[row * columns + column] = light(pixel) * cover + background * (1 - cover);
    }
  }
  return values;
}

/** Evens out small differences. Three averages over the neighbors, one after the other, come close to a Gaussian blur. */
export function smooth(values: Float32Array, columns: number, rows: number, radius: number): Float32Array {
  if (radius <= 0) return values.slice();
  let from: Float32Array = values;
  for (let pass = 0; pass < 3; pass++) {
    const across = new Float32Array(values.length);
    for (let row = 0; row < rows; row++) average(from, across, row * columns, 1, columns, radius);
    const along = new Float32Array(values.length);
    for (let column = 0; column < columns; column++) average(across, along, column, columns, rows, radius);
    from = along;
  }
  return from;
}

/** The average of 2 * radius + 1 neighbors along a line. At the ends the last value counts for the missing ones. */
function average(from: Float32Array, to: Float32Array, start: number, step: number, count: number, radius: number) {
  const at = (i: number) => from[start + Math.min(Math.max(i, 0), count - 1) * step];
  let sum = 0;
  for (let i = -radius; i <= radius; i++) sum += at(i);
  for (let i = 0; i < count; i++) {
    to[start + i * step] = sum / (2 * radius + 1);
    sum += at(i + radius + 1) - at(i - radius);
  }
}
