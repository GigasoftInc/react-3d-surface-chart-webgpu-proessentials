import { brightness, fit, smooth } from './picture';
import { createSurface, type Surface } from './surface';

export interface PictureRequest {
  id: number;
  /** Left out when only the settings have changed. */
  picture?: Blob | ImageBitmap;
  longest: number;
  smoothing: number;
  inverted: boolean;
}

export interface PictureReply {
  id: number;
  surface?: Surface;
}

let opened: { values: Float32Array; columns: number; rows: number } | undefined;
let latest = 0;
let work = Promise.resolve();

onmessage = ({ data }: MessageEvent<PictureRequest>) => {
  latest = data.id;
  // One after the other, a new picture has to be open before its settings change.
  work = work.then(() => answer(data));
};

async function answer({ id, picture, longest, smoothing, inverted }: PictureRequest) {
  try {
    if (picture) {
      opened = undefined;
      opened = await open(picture, longest);
    }
    // While a slider moves, only the last position counts.
    if (id !== latest) return;
    if (!opened) throw new Error('No picture');
    const { values, columns, rows } = opened;
    const heights = smooth(values, columns, rows, smoothing);
    if (inverted) heights.forEach((height, i) => { heights[i] = 255 - height; });
    const reply: PictureReply = { id, surface: createSurface(rows, columns, heights) };
    postMessage(reply, { transfer: [heights.buffer] });
  } catch {
    const reply: PictureReply = { id };
    postMessage(reply);
  }
}

async function open(picture: Blob | ImageBitmap, longest: number) {
  const bitmap = picture instanceof Blob ? await createImageBitmap(picture) : picture;
  const { columns, rows } = fit(bitmap.width, bitmap.height, longest);
  const context = new OffscreenCanvas(columns, rows).getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, columns, rows);
  bitmap.close();
  return { values: brightness(context.getImageData(0, 0, columns, rows).data, columns, rows), columns, rows };
}
