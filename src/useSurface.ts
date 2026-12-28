import { useEffect, useRef, useState } from 'react';
import type { PictureReply, PictureRequest } from './picture.worker';
import { thin, type Surface } from './surface';
import { loadTerrain } from './terrain';

export type Source = { kind: 'canyon' | 'scan' | 'leaf' } | { kind: 'picture'; picture: Blob };

export interface PictureSettings {
  /** 0 for none, up to 10 neighbors. */
  smoothing: number;
  /** Dark is high. */
  inverted: boolean;
}

const CANYON = './data/grand-canyon-1345x1345.bin';
const SCAN = './data/material-scan-1232x1028.bin';
const LEAF = './data/leaf-1096x2048.png';
const LARGEST_FILE = 40e6;
const SVG_SIDE = 1400;

/** Loads a terrain, or makes a surface from a picture. No side of it has more than a number of points. */
export function useSurface(source: Source, { smoothing, inverted }: PictureSettings, longest: number) {
  const [surface, setSurface] = useState<Surface>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string>();
  const worker = useRef<Worker>(undefined);
  /** The picture that the worker has open. */
  const inWorker = useRef<{ source: Source; longest: number }>(undefined);
  const request = useRef(0);

  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = undefined;
    inWorker.current = undefined;
  }, []);

  const isTerrain = source.kind === 'canyon' || source.kind === 'scan';
  // These two change pictures only, so a terrain is not loaded again.
  const settings = isTerrain ? '' : `${smoothing} ${inverted}`;

  useEffect(() => {
    const id = ++request.current;
    const abort = new AbortController();
    const finish = (result?: Surface, message?: string) => {
      if (abort.signal.aborted) return;
      if (result) setSurface(result);
      setError(message);
      setBusy(false);
    };
    setBusy(true);

    if (isTerrain) {
      loadTerrain(source.kind === 'canyon' ? CANYON : SCAN, abort.signal)
        .then(terrain => finish({ ...thin(terrain, longest), unit: source.kind === 'canyon' ? 'ft' : undefined }), (reason: Error) => finish(undefined, reason.message));
      return () => abort.abort();
    }

    const reader = (worker.current ??= new Worker(new URL('./picture.worker.ts', import.meta.url), { type: 'module' }));
    const listen = ({ data }: MessageEvent<PictureReply>) => {
      if (data.id === id) finish(data.surface, data.surface ? undefined : 'The browser cannot read this file as a picture.');
    };
    reader.addEventListener('message', listen);
    const send = (picture?: Blob | ImageBitmap) => {
      if (abort.signal.aborted) return;
      const message: PictureRequest = { id, picture, longest, smoothing, inverted };
      reader.postMessage(message, picture instanceof ImageBitmap ? [picture] : []);
      if (picture) inWorker.current = { source, longest };
    };
    if (inWorker.current?.source === source && inWorker.current.longest === longest) send();
    else openPicture(source).then(send, (reason: Error) => finish(undefined, reason.message));

    return () => {
      abort.abort();
      reader.removeEventListener('message', listen);
    };
  }, [source, settings, longest]);

  return { surface, busy, error };
}

async function openPicture(source: Source): Promise<Blob | ImageBitmap> {
  if (source.kind !== 'picture') {
    const response = await fetch(LEAF);
    if (!response.ok) throw new Error('The picture could not be loaded.');
    return response.blob();
  }
  const { picture } = source;
  if (picture.size > LARGEST_FILE) throw new Error('Please choose a picture with less than 40 MB.');
  return picture.type === 'image/svg+xml' ? drawSvg(picture) : picture;
}

/** A worker cannot read SVG, so the page draws it. */
async function drawSvg(picture: Blob) {
  const address = URL.createObjectURL(picture);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    const scale = SVG_SIDE / Math.max(image.width, image.height, 1);
    const canvas = new OffscreenCanvas(Math.max(2, Math.round(image.width * scale)), Math.max(2, Math.round(image.height * scale)));
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.transferToImageBitmap();
  } catch {
    throw new Error('The browser cannot read this file as a picture.');
  } finally {
    URL.revokeObjectURL(address);
  }
}
