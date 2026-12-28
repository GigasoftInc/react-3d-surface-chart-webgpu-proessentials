import type { Palette } from './colors';
import type { PictureSettings, Source } from './useSurface';

/** A part of the surface, in points. */
export interface Region {
  left: number;
  right: number;
  front: number;
  back: number;
}

/** Where the surface is seen from, in degrees. */
export interface View {
  rotation: number;
  tilt: number;
  /** Also undoes what the mouse has zoomed and moved. */
  centered?: boolean;
}

export interface Settings extends PictureSettings {
  source: Source;
  palette: Palette;
  /** From 0 to 100. */
  height: number;
  /** The direction of the light in degrees. */
  light: number;
  /** The place of the section, 0 is in front and 1 at the back. */
  section: number;
  /** Undefined for the whole surface. */
  region?: Region;
  view: View;
  turning: boolean;
}

export type Change = Partial<Settings>;

export const START: Settings = {
  source: { kind: 'canyon' },
  smoothing: 2,
  inverted: false,
  palette: 'Terrain',
  height: 35,
  light: 200,
  section: 0.6,
  view: { rotation: 150, tilt: 32, centered: true },
  turning: false,
};

export function change(settings: Settings, changed: Change): Settings {
  // Another surface is shown as a whole.
  return { ...settings, ...(changed.source && { region: undefined }), ...changed };
}
