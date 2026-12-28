export type TerrainId =
  | 'canyon'
  | 'jungle'
  | 'volcano'
  | 'glacier'
  | 'twilight'
  | 'christmas';

export interface TerrainPalette {
  id: TerrainId;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunCore: string;
  sunGlow: string;
  cloudFill: string;
  cloudShade: string;
  farPeak: string;
  volcanoBody: string;
  volcanoLight: string;
  volcanoRim: string;
  volcanoGlow: string;
  mesaMain: string;
  mesaShadow: string;
  mesaTop: string;
  valleyTop: string;
  valleyBottom: string;
  groundTop: string;
  groundMid: string;
  groundDeep: string;
  pebble: string;
  dash: string;
  snowAmount: number; // 0..1
  starAmount: number; // 0..1
  auroraAmount: number; // 0..1
  emberAmount: number; // 0..1
}

export const CHRISTMAS_SCORE_THRESHOLD = 10000;
export const BIOME_SEGMENT_SCORE = 600;
export const BIOME_TRANSITION_WINDOW = 160;
export const CHRISTMAS_STAY_SCORE = 1500;

export const TERRAIN_PALETTES: Record<TerrainId, TerrainPalette> = {
  canyon: {
    id: 'canyon',
    name: 'Red Rock Canyon',
    skyTop: '#6EC1CA',
    skyMid: '#F5C486',
    skyBottom: '#FFE1B5',
    sunCore: '#FFF5D6',
    sunGlow: '#FFF5D6',
    cloudFill: '#FFFAEC',
    cloudShade: '#F7C696',
    farPeak: '#56949B',
    volcanoBody: '#73617C',
    volcanoLight: '#8C748F',
    volcanoRim: '#E85D3F',
    volcanoGlow: '#FFD166',
    mesaMain: '#D87551',
    mesaShadow: '#B8543B',
    mesaTop: '#EAA16F',
    valleyTop: '#89B058',
    valleyBottom: '#6B9244',
    groundTop: '#E5AE62',
    groundMid: '#C97B40',
    groundDeep: '#A65D2E',
    pebble: '#9C582B',
    dash: '#B86A3B',
    snowAmount: 0,
    starAmount: 0,
    auroraAmount: 0,
    emberAmount: 0,
  },
  jungle: {
    id: 'jungle',
    name: 'Fern Valley',
    skyTop: '#4CB39B',
    skyMid: '#A5E3B8',
    skyBottom: '#EAF8D6',
    sunCore: '#FFFAD1',
    sunGlow: '#E9F7BE',
    cloudFill: '#F7FFF8',
    cloudShade: '#BCE3C8',
    farPeak: '#2F7D6A',
    volcanoBody: '#486E68',
    volcanoLight: '#5C8D82',
    volcanoRim: '#8BC34A',
    volcanoGlow: '#D9ED92',
    mesaMain: '#4F9460',
    mesaShadow: '#356E46',
    mesaTop: '#7AC479',
    valleyTop: '#5FA84E',
    valleyBottom: '#3E7A38',
    groundTop: '#B89D60',
    groundMid: '#8C6B3B',
    groundDeep: '#6B4D28',
    pebble: '#5A4123',
    dash: '#7D5C34',
    snowAmount: 0,
    starAmount: 0,
    auroraAmount: 0,
    emberAmount: 0,
  },
  volcano: {
    id: 'volcano',
    name: 'Ember Badlands',
    skyTop: '#7A3D58',
    skyMid: '#D96A43',
    skyBottom: '#FFD07A',
    sunCore: '#FFE082',
    sunGlow: '#FF9E44',
    cloudFill: '#FFE7D1',
    cloudShade: '#C97663',
    farPeak: '#5E384F',
    volcanoBody: '#4B3742',
    volcanoLight: '#664854',
    volcanoRim: '#FF5722',
    volcanoGlow: '#FFE066',
    mesaMain: '#9E4738',
    mesaShadow: '#6E2D24',
    mesaTop: '#D67048',
    valleyTop: '#8C4E3A',
    valleyBottom: '#633428',
    groundTop: '#C47E58',
    groundMid: '#8C4B38',
    groundDeep: '#633227',
    pebble: '#4E261E',
    dash: '#A3543A',
    snowAmount: 0,
    starAmount: 0.15,
    auroraAmount: 0,
    emberAmount: 1,
  },
  glacier: {
    id: 'glacier',
    name: 'Ice Age Glacier',
    skyTop: '#4A89C4',
    skyMid: '#9FD3F2',
    skyBottom: '#EAF6FF',
    sunCore: '#FFFFFF',
    sunGlow: '#D4EEFF',
    cloudFill: '#FFFFFF',
    cloudShade: '#BDDDF2',
    farPeak: '#5F8FB5',
    volcanoBody: '#688AA8',
    volcanoLight: '#8CB1CF',
    volcanoRim: '#EBF7FF',
    volcanoGlow: '#FFFFFF',
    mesaMain: '#84B5D4',
    mesaShadow: '#5A89A8',
    mesaTop: '#F0F9FF',
    valleyTop: '#D6ECF7',
    valleyBottom: '#A6CEE6',
    groundTop: '#EEF7FC',
    groundMid: '#B8D6E8',
    groundDeep: '#7FA5BF',
    pebble: '#789CB5',
    dash: '#A0C4DB',
    snowAmount: 0.55,
    starAmount: 0.1,
    auroraAmount: 0.25,
    emberAmount: 0,
  },
  twilight: {
    id: 'twilight',
    name: 'Amber Twilight',
    skyTop: '#333466',
    skyMid: '#9C5482',
    skyBottom: '#F5B076',
    sunCore: '#FFE59E',
    sunGlow: '#F5A66E',
    cloudFill: '#FFDCC2',
    cloudShade: '#A86D91',
    farPeak: '#474375',
    volcanoBody: '#40355E',
    volcanoLight: '#5C4B7D',
    volcanoRim: '#F26B52',
    volcanoGlow: '#FFD166',
    mesaMain: '#8F506B',
    mesaShadow: '#61334B',
    mesaTop: '#C97B73',
    valleyTop: '#5B6B5C',
    valleyBottom: '#3E4D45',
    groundTop: '#CF9B6E',
    groundMid: '#996448',
    groundDeep: '#6B4232',
    pebble: '#5C372B',
    dash: '#87543E',
    snowAmount: 0,
    starAmount: 0.85,
    auroraAmount: 0,
    emberAmount: 0,
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas Wonderland',
    skyTop: '#16355C',
    skyMid: '#2D608A',
    skyBottom: '#B8E0F0',
    sunCore: '#FFF8D6',
    sunGlow: '#A5F3E0',
    cloudFill: '#F7FCFF',
    cloudShade: '#B6D9EB',
    farPeak: '#355E7D',
    volcanoBody: '#2D4D66',
    volcanoLight: '#497394',
    volcanoRim: '#F8FBFF',
    volcanoGlow: '#FFD166',
    mesaMain: '#477694',
    mesaShadow: '#2F5570',
    mesaTop: '#FFFFFF',
    valleyTop: '#EBF8FF',
    valleyBottom: '#BFE0F2',
    groundTop: '#FFFDF7',
    groundMid: '#CBE4F2',
    groundDeep: '#7FA5C2',
    pebble: '#97B8D1',
    dash: '#E0F2FC',
    snowAmount: 1,
    starAmount: 1,
    auroraAmount: 1,
    emberAmount: 0,
  },
};

const CYCLING_BIOMES: readonly TerrainId[] = [
  'canyon',
  'jungle',
  'volcano',
  'glacier',
  'twilight',
];

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  const r = Math.round(lerpNum(r1, r2, t));
  const g = Math.round(lerpNum(g1, g2, t));
  const bl = Math.round(lerpNum(b1, b2, t));
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function getTerrainForScore(score: number): TerrainId {
  const s = Math.max(0, score);
  if (s >= CHRISTMAS_SCORE_THRESHOLD) {
    const post = s - CHRISTMAS_SCORE_THRESHOLD;
    // Stay in Christmas Wonderland for the first 1,500 points after 10,000,
    // then revisit it every 3,000 points so the player enjoys all terrains too!
    if (post % 3000 < CHRISTMAS_STAY_SCORE) {
      return 'christmas';
    }
  }
  const idx = Math.floor(s / BIOME_SEGMENT_SCORE) % CYCLING_BIOMES.length;
  return CYCLING_BIOMES[idx];
}

export interface TerrainBlend {
  currentId: TerrainId;
  name: string;
  palette: TerrainPalette;
  isChristmas: boolean;
  isWinter: boolean;
}

export function getTerrainStatic(id: TerrainId): TerrainBlend {
  const palette = TERRAIN_PALETTES[id] ?? TERRAIN_PALETTES.canyon;
  return {
    currentId: palette.id,
    name: palette.name,
    palette,
    isChristmas: palette.id === 'christmas',
    isWinter: palette.id === 'christmas' || palette.id === 'glacier',
  };
}

export function getTerrainBlend(score: number): TerrainBlend {
  const s = Math.max(0, score);
  const currentId = getTerrainForScore(s);
  const currentPalette = TERRAIN_PALETTES[currentId];

  // Determine the upcoming transition window
  const probeAhead = getTerrainForScore(s + BIOME_TRANSITION_WINDOW);
  if (probeAhead === currentId) {
    return {
      currentId,
      name: currentPalette.name,
      palette: currentPalette,
      isChristmas: currentId === 'christmas',
      isWinter: currentId === 'christmas' || currentId === 'glacier',
    };
  }

  // Binary search exact boundary between currentId and probeAhead within [s, s + window]
  let lo = s;
  let hi = s + BIOME_TRANSITION_WINDOW;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) * 0.5;
    if (getTerrainForScore(mid) === currentId) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const distToEdge = hi - s;
  const rawT = 1 - distToEdge / BIOME_TRANSITION_WINDOW;
  const t = smoothstep(rawT);

  const nextPalette = TERRAIN_PALETTES[probeAhead];
  const blended: TerrainPalette = {
    id: t >= 0.5 ? nextPalette.id : currentPalette.id,
    name: t >= 0.5 ? nextPalette.name : currentPalette.name,
    skyTop: lerpHex(currentPalette.skyTop, nextPalette.skyTop, t),
    skyMid: lerpHex(currentPalette.skyMid, nextPalette.skyMid, t),
    skyBottom: lerpHex(currentPalette.skyBottom, nextPalette.skyBottom, t),
    sunCore: lerpHex(currentPalette.sunCore, nextPalette.sunCore, t),
    sunGlow: lerpHex(currentPalette.sunGlow, nextPalette.sunGlow, t),
    cloudFill: lerpHex(currentPalette.cloudFill, nextPalette.cloudFill, t),
    cloudShade: lerpHex(currentPalette.cloudShade, nextPalette.cloudShade, t),
    farPeak: lerpHex(currentPalette.farPeak, nextPalette.farPeak, t),
    volcanoBody: lerpHex(currentPalette.volcanoBody, nextPalette.volcanoBody, t),
    volcanoLight: lerpHex(currentPalette.volcanoLight, nextPalette.volcanoLight, t),
    volcanoRim: lerpHex(currentPalette.volcanoRim, nextPalette.volcanoRim, t),
    volcanoGlow: lerpHex(currentPalette.volcanoGlow, nextPalette.volcanoGlow, t),
    mesaMain: lerpHex(currentPalette.mesaMain, nextPalette.mesaMain, t),
    mesaShadow: lerpHex(currentPalette.mesaShadow, nextPalette.mesaShadow, t),
    mesaTop: lerpHex(currentPalette.mesaTop, nextPalette.mesaTop, t),
    valleyTop: lerpHex(currentPalette.valleyTop, nextPalette.valleyTop, t),
    valleyBottom: lerpHex(currentPalette.valleyBottom, nextPalette.valleyBottom, t),
    groundTop: lerpHex(currentPalette.groundTop, nextPalette.groundTop, t),
    groundMid: lerpHex(currentPalette.groundMid, nextPalette.groundMid, t),
    groundDeep: lerpHex(currentPalette.groundDeep, nextPalette.groundDeep, t),
    pebble: lerpHex(currentPalette.pebble, nextPalette.pebble, t),
    dash: lerpHex(currentPalette.dash, nextPalette.dash, t),
    snowAmount: lerpNum(currentPalette.snowAmount, nextPalette.snowAmount, t),
    starAmount: lerpNum(currentPalette.starAmount, nextPalette.starAmount, t),
    auroraAmount: lerpNum(currentPalette.auroraAmount, nextPalette.auroraAmount, t),
    emberAmount: lerpNum(currentPalette.emberAmount, nextPalette.emberAmount, t),
  };

  return {
    currentId: blended.id,
    name: blended.name,
    palette: blended,
    isChristmas: blended.id === 'christmas' || nextPalette.id === 'christmas' && t > 0.35,
    isWinter: blended.snowAmount > 0.35,
  };
}
