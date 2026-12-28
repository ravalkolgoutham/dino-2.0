export type OutfitAccessory =
  | 'headband'
  | 'visor'
  | 'goggles'
  | 'leaf'
  | 'crown'
  | 'bandana'
  | 'ninja'
  | 'diver'
  | 'dinohat'
  | 'wizardhat'
  | 'santahat'
  | 'cowboyhat'
  | 'chefhat'
  | 'spacehelmet'
  | 'piratehat';

export interface RunnerOutfit {
  id: string;
  name: string;
  cost: number;
  amberCost: number;
  exclusive?: 'christmasFirst' | 'milestone';
  milestoneScore?: number;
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

export type DinoPattern =
  | 'stripes'
  | 'spots'
  | 'cracks'
  | 'chevron'
  | 'scales'
  | 'stars'
  | 'candystripes'
  | 'flames'
  | 'polka';

export interface DinoSkin {
  id: string;
  name: string;
  cost: number;
  amberCost: number;
  exclusive?: 'christmasFirst' | 'milestone';
  milestoneScore?: number;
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
    amberCost: 0,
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
    amberCost: 6,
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
    amberCost: 10,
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
    amberCost: 15,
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
    amberCost: 22,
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
    amberCost: 30,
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
  {
    id: 'ninja',
    name: 'Solar Ninja',
    cost: 1600,
    amberCost: 35,
    tunic: '#2E2B3D',
    vest: '#D94E3B',
    shorts: '#1F1D29',
    accent: '#FFD166',
    accentDark: '#C9961D',
    shoe: '#D94E3B',
    skin: '#F0B68A',
    hair: '#1F1A24',
    accessory: 'ninja',
  },
  {
    id: 'diver',
    name: 'Ocean Diver',
    cost: 1900,
    amberCost: 42,
    tunic: '#1B8DA6',
    vest: '#FF9E44',
    shorts: '#1A4E63',
    accent: '#F2E9D5',
    accentDark: '#C49F68',
    shoe: '#E85D3F',
    skin: '#D69467',
    hair: '#3A2318',
    accessory: 'diver',
  },
  {
    id: 'tamer',
    name: 'Dino Tamer',
    cost: 2300,
    amberCost: 52,
    tunic: '#D48A3B',
    vest: '#FFF0C9',
    shorts: '#4E3826',
    accent: '#2E936C',
    accentDark: '#1E6147',
    shoe: '#6E4226',
    skin: '#F2BA8F',
    hair: '#4A2C1D',
    accessory: 'dinohat',
  },
  {
    id: 'wizard',
    name: 'Starlight Wiz',
    cost: 2800,
    amberCost: 65,
    tunic: '#3D3B8E',
    vest: '#56D6E8',
    shorts: '#252354',
    accent: '#FFD166',
    accentDark: '#C4921D',
    shoe: '#FFD166',
    skin: '#E09B6B',
    hair: '#F8EDDC',
    accessory: 'wizardhat',
  },
  {
    id: 'northstar',
    name: 'North Pole Legend',
    cost: 0,
    amberCost: 0,
    exclusive: 'christmasFirst',
    tunic: '#C92A2A',
    vest: '#FFFFFF',
    shorts: '#244A3C',
    accent: '#FFD166',
    accentDark: '#B8860B',
    shoe: '#2B1B14',
    skin: '#F5C6A5',
    hair: '#FFF8EB',
    accessory: 'santahat',
  },
  {
    id: 'canyon_ace',
    name: 'Golden Pioneer',
    cost: 0,
    amberCost: 0,
    exclusive: 'milestone',
    milestoneScore: 500,
    tunic: '#E5A323',
    vest: '#FFF8E1',
    shorts: '#52341F',
    accent: '#23A89C',
    accentDark: '#146E66',
    shoe: '#C94436',
    skin: '#F3C096',
    hair: '#422518',
    accessory: 'crown',
  },
  {
    id: 'nebula',
    name: 'Eclipse Nomad',
    cost: 0,
    amberCost: 0,
    exclusive: 'milestone',
    milestoneScore: 3000,
    tunic: '#2D1E5F',
    vest: '#48E5C2',
    shorts: '#1B1436',
    accent: '#FFD166',
    accentDark: '#B8860B',
    shoe: '#FF5E8E',
    skin: '#E6AF85',
    hair: '#F7F1FF',
    accessory: 'wizardhat',
  },
  {
    id: 'cowboy',
    name: 'Canyon Cowboy',
    cost: 800,
    amberCost: 18,
    tunic: '#B85A33',
    vest: '#E9C46A',
    shorts: '#3E4C5E',
    accent: '#FFD166',
    accentDark: '#A67214',
    shoe: '#5C3317',
    skin: '#EBB082',
    hair: '#4A2C1D',
    accessory: 'cowboyhat',
  },
  {
    id: 'chef',
    name: 'Fossil Chef',
    cost: 1150,
    amberCost: 26,
    tunic: '#FFFFFF',
    vest: '#E85D3F',
    shorts: '#2D3436',
    accent: '#E85D3F',
    accentDark: '#A6331F',
    shoe: '#3D3D3D',
    skin: '#F3C197',
    hair: '#5A3825',
    accessory: 'chefhat',
  },
  {
    id: 'astro',
    name: 'Crater Astro',
    cost: 2100,
    amberCost: 48,
    tunic: '#EDF2F7',
    vest: '#2B6CB0',
    shorts: '#4A5568',
    accent: '#FF7B29',
    accentDark: '#C44D10',
    shoe: '#E85D3F',
    skin: '#D69467',
    hair: '#241812',
    accessory: 'spacehelmet',
  },
  {
    id: 'pirate',
    name: 'Bonebeard',
    cost: 2550,
    amberCost: 58,
    tunic: '#1E3A5F',
    vest: '#C92A2A',
    shorts: '#3A2E2A',
    accent: '#FFD166',
    accentDark: '#B8860B',
    shoe: '#2B1B14',
    skin: '#C88455',
    hair: '#1E1410',
    accessory: 'piratehat',
  },
] as const;

export const DINO_SKINS: readonly DinoSkin[] = [
  {
    id: 'jungle',
    name: 'Jungle Rex',
    cost: 0,
    amberCost: 0,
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
    amberCost: 8,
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
    amberCost: 12,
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
    amberCost: 18,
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
    amberCost: 24,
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
    amberCost: 32,
    body: '#323E66',
    bodyDark: '#1E2745',
    belly: '#F2C14E',
    crest: '#E85D75',
    patternColor: '#6E7FB8',
    eyeIris: '#FFF5B8',
    pattern: 'stars',
  },
  {
    id: 'bubblegum',
    name: 'Bubblegum Rex',
    cost: 1750,
    amberCost: 40,
    body: '#E56B9A',
    bodyDark: '#B54270',
    belly: '#FFF2E1',
    crest: '#4FD1C5',
    patternColor: '#FFA8C8',
    eyeIris: '#FFFFFF',
    pattern: 'spots',
  },
  {
    id: 'goldfossil',
    name: 'Golden Rex',
    cost: 2200,
    amberCost: 52,
    body: '#D4A024',
    bodyDark: '#966E0E',
    belly: '#FFF7E0',
    crest: '#2A9D8F',
    patternColor: '#FFE58A',
    eyeIris: '#FFF9EB',
    pattern: 'cracks',
  },
  {
    id: 'cyber',
    name: 'Neon Canyon',
    cost: 2700,
    amberCost: 62,
    body: '#227C8F',
    bodyDark: '#144D59',
    belly: '#FDE68A',
    crest: '#FF4F8B',
    patternColor: '#56E0F5',
    eyeIris: '#FFFFFF',
    pattern: 'chevron',
  },
  {
    id: 'frostrex',
    name: 'Jingle Frost Rex',
    cost: 0,
    amberCost: 0,
    exclusive: 'christmasFirst',
    body: '#1B7A4B',
    bodyDark: '#125433',
    belly: '#FFFDF7',
    crest: '#D92B2B',
    patternColor: '#FFFFFF',
    eyeIris: '#FFF8D6',
    pattern: 'candystripes',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Rex',
    cost: 0,
    amberCost: 0,
    exclusive: 'milestone',
    milestoneScore: 1500,
    body: '#2C2338',
    bodyDark: '#181221',
    belly: '#F4A236',
    crest: '#FF5E3A',
    patternColor: '#FFD166',
    eyeIris: '#7EF9FF',
    pattern: 'cracks',
  },
  {
    id: 'prismatic',
    name: 'Aurora Rex',
    cost: 0,
    amberCost: 0,
    exclusive: 'milestone',
    milestoneScore: 5000,
    body: '#1FA69C',
    bodyDark: '#126973',
    belly: '#FFF2C6',
    crest: '#E04F9E',
    patternColor: '#90F1EF',
    eyeIris: '#FFFFFF',
    pattern: 'stars',
  },
  {
    id: 'magma',
    name: 'Magma Surge',
    cost: 900,
    amberCost: 20,
    body: '#A82E1E',
    bodyDark: '#6B1A10',
    belly: '#FFCA6B',
    crest: '#FF7B29',
    patternColor: '#FFE17D',
    eyeIris: '#FFF9D6',
    pattern: 'flames',
  },
  {
    id: 'pastel',
    name: 'Confetti Rex',
    cost: 1250,
    amberCost: 28,
    body: '#58BFA8',
    bodyDark: '#358C79',
    belly: '#FFF6E8',
    crest: '#FF6B9D',
    patternColor: '#FFD166',
    eyeIris: '#FFFFFF',
    pattern: 'polka',
  },
  {
    id: 'tuxedo',
    name: 'Fancy Rex',
    cost: 1950,
    amberCost: 44,
    body: '#2C303A',
    bodyDark: '#171A21',
    belly: '#FFFFFF',
    crest: '#D92B2B',
    patternColor: '#FFD166',
    eyeIris: '#FFF8D6',
    pattern: 'chevron',
  },
  {
    id: 'cosmic',
    name: 'Comet Rex',
    cost: 3000,
    amberCost: 68,
    body: '#4B2E83',
    bodyDark: '#2C1852',
    belly: '#80F2E4',
    crest: '#FF6B9D',
    patternColor: '#FFF3B0',
    eyeIris: '#FFFFFF',
    pattern: 'stars',
  },
] as const;

export type RideableKind =
  | 'skateboard'
  | 'scooter'
  | 'unicycle'
  | 'shoppingcart'
  | 'toilet';

export type ItemRarity = 'starter' | 'common' | 'rare' | 'epic' | 'legendary' | 'exclusive';

export function getItemRarity(cost: number, exclusive?: string): ItemRarity {
  if (exclusive) return 'exclusive';
  if (cost <= 0) return 'starter';
  if (cost <= 700) return 'common';
  if (cost <= 1400) return 'rare';
  if (cost <= 2200) return 'epic';
  return 'legendary';
}

export interface RideablePerk {
  label: string;
  detail: string;
  popText: string;
  speedMult: number;
  jumpMult: number;
  duration: number;
  cooldown: number;
  magnetRadius: number;
  wipeoutCharges: number;
  smashObstacles: boolean;
  bonusMult: number;
}

export interface RideableItem {
  id: RideableKind;
  name: string;
  tagline: string;
  cost: number;
  amberCost: number;
  /** Offset in world units lifting the runner's boots onto the deck/seat. */
  riderOffsetY: number;
  perk: RideablePerk;
}

export interface RideableSkin {
  id: string;
  name: string;
  cost: number;
  amberCost: number;
  primary: string;
  secondary: string;
  wheel: string;
  spark: string;
  pattern: 'solid' | 'neon' | 'spots' | 'frost' | 'gold' | 'rainbow';
}

export const RIDEABLE_ITEMS: readonly RideableItem[] = [
  {
    id: 'skateboard',
    name: 'Rad Skateboard',
    tagline: 'Carve the canyon!',
    cost: 0,
    amberCost: 0,
    riderOffsetY: 22,
    perk: {
      label: 'Big Ollie',
      detail: '+18% jump height',
      popText: 'OLLIE ON!',
      speedMult: 1.24,
      jumpMult: 1.18,
      duration: 4.5,
      cooldown: 11.5,
      magnetRadius: 0,
      wipeoutCharges: 1,
      smashObstacles: false,
      bonusMult: 1,
    },
  },
  {
    id: 'scooter',
    name: 'Turbo Scooter',
    tagline: 'Kick & zoom!',
    cost: 550,
    amberCost: 14,
    riderOffsetY: 20,
    perk: {
      label: 'Fast Recharge',
      detail: '8.5s cooldown',
      popText: 'TURBO ON!',
      speedMult: 1.28,
      jumpMult: 1.1,
      duration: 4.2,
      cooldown: 8.5,
      magnetRadius: 0,
      wipeoutCharges: 1,
      smashObstacles: false,
      bonusMult: 1,
    },
  },
  {
    id: 'unicycle',
    name: 'Goofy Unicycle',
    tagline: 'Wobbly circus speed!',
    cost: 1050,
    amberCost: 24,
    riderOffsetY: 44,
    perk: {
      label: 'Star Magnet',
      detail: 'Pulls stars · bouncy',
      popText: 'MAGNET RIDE!',
      speedMult: 1.22,
      jumpMult: 1.2,
      duration: 4.8,
      cooldown: 12.0,
      magnetRadius: 290,
      wipeoutCharges: 1,
      smashObstacles: false,
      bonusMult: 1,
    },
  },
  {
    id: 'shoppingcart',
    name: 'Canyon Cart',
    tagline: 'Aisle 7 express!',
    cost: 1650,
    amberCost: 38,
    riderOffsetY: 36,
    perk: {
      label: 'Double Bumper',
      detail: 'Absorbs 2 hits · 5s',
      popText: 'CART TIME!',
      speedMult: 1.25,
      jumpMult: 1.08,
      duration: 5.0,
      cooldown: 12.5,
      magnetRadius: 0,
      wipeoutCharges: 2,
      smashObstacles: false,
      bonusMult: 1.15,
    },
  },
  {
    id: 'toilet',
    name: 'Rocket Throne',
    tagline: 'Flush-powered turbo!',
    cost: 2400,
    amberCost: 55,
    riderOffsetY: 36,
    perk: {
      label: 'Flush Smash',
      detail: 'Smashes hazards!',
      popText: 'FLUSH TURBO!',
      speedMult: 1.4,
      jumpMult: 1.14,
      duration: 4.4,
      cooldown: 13.0,
      magnetRadius: 120,
      wipeoutCharges: 1,
      smashObstacles: true,
      bonusMult: 1.25,
    },
  },
] as const;

export const RIDEABLE_SKINS: readonly RideableSkin[] = [
  {
    id: 'classic',
    name: 'Sunset Classic',
    cost: 0,
    amberCost: 0,
    primary: '#E85D3F',
    secondary: '#FFF3DB',
    wheel: '#2A9D8F',
    spark: '#FFD166',
    pattern: 'solid',
  },
  {
    id: 'radneon',
    name: 'Arcade Neon',
    cost: 350,
    amberCost: 8,
    primary: '#1E293B',
    secondary: '#38BDF8',
    wheel: '#FF4F8B',
    spark: '#56E0F5',
    pattern: 'neon',
  },
  {
    id: 'cheetah',
    name: 'Safari Wild',
    cost: 700,
    amberCost: 16,
    primary: '#F4A236',
    secondary: '#5A3214',
    wheel: '#2E7D4F',
    spark: '#FFE17D',
    pattern: 'spots',
  },
  {
    id: 'glacierpop',
    name: 'Frost Pop',
    cost: 1100,
    amberCost: 25,
    primary: '#7CE8FF',
    secondary: '#FFFFFF',
    wheel: '#2B6CB0',
    spark: '#E0FBFF',
    pattern: 'frost',
  },
  {
    id: 'goldchrome',
    name: 'Solid Gold',
    cost: 1850,
    amberCost: 42,
    primary: '#F4C95D',
    secondary: '#B87B12',
    wheel: '#D92B2B',
    spark: '#FFF3B0',
    pattern: 'gold',
  },
  {
    id: 'rainbow',
    name: 'Rainbow Fizz',
    cost: 2600,
    amberCost: 60,
    primary: '#FF5E8E',
    secondary: '#68D391',
    wheel: '#FFD166',
    spark: '#56E0F5',
    pattern: 'rainbow',
  },
] as const;

export function getOutfitById(id: string): RunnerOutfit {
  return RUNNER_OUTFITS.find((o) => o.id === id) ?? RUNNER_OUTFITS[0];
}

export function getDinoSkinById(id: string): DinoSkin {
  return DINO_SKINS.find((d) => d.id === id) ?? DINO_SKINS[0];
}

export function getRideableById(id: string): RideableItem {
  return RIDEABLE_ITEMS.find((v) => v.id === id) ?? RIDEABLE_ITEMS[0];
}

export function getRideableSkinById(id: string): RideableSkin {
  return RIDEABLE_SKINS.find((s) => s.id === id) ?? RIDEABLE_SKINS[0];
}

export interface TrailEffect {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  amberCost: number;
  colors: readonly string[];
  shape: 'dust' | 'spark' | 'star' | 'diamond' | 'circle';
  jumpBurstCount: number;
}

export const TRAIL_EFFECTS: readonly TrailEffect[] = [
  {
    id: 'classic',
    name: 'Trail Dust',
    tagline: 'Biome-tinted footsteps',
    cost: 0,
    amberCost: 0,
    colors: ['#EFE0C8', '#D8C0A2', '#FFF3DB'],
    shape: 'dust',
    jumpBurstCount: 6,
  },
  {
    id: 'ember',
    name: 'Lava Embers',
    tagline: 'Fiery sparks & glow',
    cost: 350,
    amberCost: 10,
    colors: ['#FF5722', '#FF9E44', '#FFE17D'],
    shape: 'spark',
    jumpBurstCount: 10,
  },
  {
    id: 'leaf',
    name: 'Jungle Petals',
    tagline: 'Fresh breezy leaves',
    cost: 400,
    amberCost: 11,
    colors: ['#4ADE80', '#A3E635', '#FEF08A'],
    shape: 'diamond',
    jumpBurstCount: 9,
  },
  {
    id: 'frost',
    name: 'Snow Sparkles',
    tagline: 'Crisp glacier crystals',
    cost: 450,
    amberCost: 12,
    colors: ['#FFFFFF', '#7CE8FF', '#38BDF8'],
    shape: 'star',
    jumpBurstCount: 10,
  },
  {
    id: 'starlight',
    name: 'Star Confetti',
    tagline: 'Golden celebration pops',
    cost: 700,
    amberCost: 18,
    colors: ['#FFD166', '#FF6B9D', '#56E0F5'],
    shape: 'star',
    jumpBurstCount: 12,
  },
  {
    id: 'rainbow',
    name: 'Prism Ribbon',
    tagline: 'Full rainbow sparkle',
    cost: 1200,
    amberCost: 28,
    colors: ['#FF5E8E', '#FFD166', '#4ADE80', '#38BDF8', '#A78BFA'],
    shape: 'star',
    jumpBurstCount: 14,
  },
] as const;

export function getTrailById(id: string): TrailEffect {
  return TRAIL_EFFECTS.find((t) => t.id === id) ?? TRAIL_EFFECTS[0];
}

