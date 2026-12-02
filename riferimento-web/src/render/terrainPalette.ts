/**
 * Every terrain colour lives here (sRGB hex). Later this will be filled from a Flow material swatch sheet.
 * Values follow the base palette of docs/art-direction.md.
 */
export const TERRAIN_PALETTE = {
  grass: '#6B7F3A',
  grassLight: '#8A9A4B',
  grassDark: '#5A6A30',
  earth: '#7A5C3E',
  earthDark: '#5E4630',
  /** Side of a terrain step, right under the grass. */
  stepSide: '#6A6A38',
  sand: '#A08E66',
  riverbed: '#5B5A48',
  rock: '#8C8A82',
  water: '#4F7F86',
  waterOpacity: 0.86,
} as const;
