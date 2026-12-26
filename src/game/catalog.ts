export type OutfitAccessory =
  | 'headband'
  | 'visor'
  | 'goggles'
  | 'leaf'
  | 'crown'
  | 'bandana';

export interface RunnerOutfit {
  id: string;
  name: string;
  cost: number;
  tunic: string;
  vest: string;
  shorts: string;
  accent: string; // headband / scarf / strap
  accentDark: string;
  shoe: string;
  skin: string;
  hair: string;
  accessory: OutfitAccessory;
}

export type DinoPattern = 'stripes' | 'spots' | 'cracks' | 'chevron' | 'scales' | 'stars';

export interface DinoSkin {
  id: string;
  name: string;
  cost: number;
  body: string;
  bodyDark: string;
  belly: string;
  crest: string;
  patternColor: string;
  eyeIris: string;
  pattern: DinoPattern;
}

export const RUNNER_OUTFITS: readonly RunnerOutfit[] = [
  {
    id: 'scout',
    name: 'Canyon Scout',
    cost: 0,
    tunic: '#2A9D8F',
    vest: '#F8EDDC',
    shorts: '#5A3A28',
    accent: '#E85D3F',
    accentDark: '#B93E26',
    shoe: '#D96F32',
    skin: '#F0B68A',
    hair: '#4A2C1D',
    accessory: 'headband',
  },
  {
    id: 'berry',
    name: 'Berry Sprint',
    cost: 200,
    tunic: '#C84B78',
    vest: '#FFF0B8',
    shorts: '#3E2F5B',
    accent: '#34B3A0',
    accentDark: '#1F7A6D',
    shoe: '#E85D75',
    skin: '#E09B6B',
    hair: '#2E1A18',
    accessory: 'visor',
  },
  {
    id: 'mango',
    name: 'Mango Blaze',
    cost: 400,
    tunic: '#F48C2E',
    vest: '#FFF6E5',
    shorts: '#2C4A70',
    accent: '#3B82C4',
    accentDark: '#235382',
    shoe: '#E85D3F',
    skin: '#F6C8A0',
    hair: '#5E3018',
    accessory: 'goggles',
  },
  {
    id: 'moss',
    name: 'Moss Ranger',
    cost: 650,
    tunic: '#3D8C56',
    vest: '#E9C46A',
    shorts: '#4A3928',
    accent: '#E76F51',
    accentDark: '#B84B30',
    shoe: '#8D5524',
    skin: '#C88455',
    hair: '#261812',
    accessory: 'leaf',
  },
  {
    id: 'cobalt',
    name: 'Cobalt Comet',
    cost: 950,
    tunic: '#2E62A8',
    vest: '#DCEBFA',
    shorts: '#24344D',
    accent: '#F2C14E',
    accentDark: '#C4921D',
    shoe: '#E85D3F',
    skin: '#9C623D',
    hair: '#1E1410',
    accessory: 'bandana',
  },
  {
    id: 'royal',
    name: 'Royal Fossil',
    cost: 1300,
    tunic: '#6C4287',
    vest: '#F4C95D',
    shorts: '#3B2847',
    accent: '#36B5A4',
    accentDark: '#1E7A6E',
    shoe: '#F4C95D',
    skin: '#E6AB7E',
    hair: '#3A1F18',
    accessory: 'crown',
  },
] as const;

export const DINO_SKINS: readonly DinoSkin[] = [
  {
    id: 'jungle',
    name: 'Jungle Rex',
    cost: 0,
    body: '#1E7E6C',
    bodyDark: '#13594C',
    belly: '#F4CE6A',
    crest: '#E85D3F',
    patternColor: '#13594C',
    eyeIris: '#FFF9EB',
    pattern: 'stripes',
  },
  {
    id: 'volcano',
    name: 'Volcano Rex',
    cost: 250,
    body: '#C94436',
    bodyDark: '#8F291E',
    belly: '#F8DCB4',
    crest: '#3E2E2B',
    patternColor: '#FF9E44',
    eyeIris: '#FFE680',
    pattern: 'cracks',
  },
  {
    id: 'sunburst',
    name: 'Sunburst Rex',
    cost: 500,
    body: '#E8A52B',
    bodyDark: '#B87B12',
    belly: '#FFF2C9',
    crest: '#2A9D8F',
    patternColor: '#D96F28',
    eyeIris: '#FFF9EB',
    pattern: 'chevron',
  },
  {
    id: 'berry',
    name: 'Berry Rex',
    cost: 750,
    body: '#7A4988',
    bodyDark: '#512B5C',
    belly: '#C7EFE3',
    crest: '#F48C2E',
    patternColor: '#B56EB8',
    eyeIris: '#FFF9EB',
    pattern: 'spots',
  },
  {
    id: 'glacier',
    name: 'Glacier Rex',
    cost: 1050,
    body: '#48A1B5',
    bodyDark: '#2C7282',
    belly: '#F2FAFC',
    crest: '#2B5B8C',
    patternColor: '#98D8E6',
    eyeIris: '#FFFFFF',
    pattern: 'scales',
  },
  {
    id: 'midnight',
    name: 'Midnight Rex',
    cost: 1400,
    body: '#323E66',
    bodyDark: '#1E2745',
    belly: '#F2C14E',
    crest: '#E85D75',
    patternColor: '#6E7FB8',
    eyeIris: '#FFF5B8',
    pattern: 'stars',
  },
] as const;

export function getOutfitById(id: string): RunnerOutfit {
  return RUNNER_OUTFITS.find((o) => o.id === id) ?? RUNNER_OUTFITS[0];
}

export function getDinoSkinById(id: string): DinoSkin {
  return DINO_SKINS.find((d) => d.id === id) ?? DINO_SKINS[0];
}
