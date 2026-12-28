import { PERGB } from 'proessentials-react';

export const BACKGROUND = PERGB(255, 17, 24, 32);
export const TEXT = PERGB(255, 220, 226, 232);
export const GRID = PERGB(255, 130, 144, 158);
export const BLUE = PERGB(170, 64, 156, 255);
/** The section in all three charts. */
export const MARKER = PERGB(255, 255, 220, 60);
export const PLANE = PERGB(140, 255, 255, 255);

type Rgb = [red: number, green: number, blue: number];

/** From low to high. */
export const PALETTES = {
  Terrain: [[24, 60, 140], [40, 140, 170], [60, 140, 70], [180, 190, 90], [170, 120, 70], [120, 80, 60], [245, 245, 245]],
  Canyon: [[52, 30, 44], [108, 44, 38], [168, 76, 44], [206, 122, 70], [230, 172, 112], [240, 212, 164], [250, 240, 222]],
  Rainbow: [[0, 0, 150], [0, 130, 230], [0, 190, 120], [240, 230, 0], [250, 120, 0], [190, 0, 0]],
  Fire: [[10, 6, 30], [70, 16, 100], [159, 42, 99], [228, 90, 50], [250, 170, 40], [252, 255, 170]],
  Silver: [[40, 48, 58], [150, 160, 172], [250, 250, 252]],
} satisfies Record<string, Rgb[]>;

export type Palette = keyof typeof PALETTES;

/** The colors for the charts, which blend between them. */
export function chartColors(palette: Palette) {
  return PALETTES[palette].map(([red, green, blue]) => PERGB(255, red, green, blue));
}

export function gradient(palette: Palette) {
  return `linear-gradient(to right, ${PALETTES[palette].map(color => `rgb(${color.join(' ')})`).join(', ')})`;
}
