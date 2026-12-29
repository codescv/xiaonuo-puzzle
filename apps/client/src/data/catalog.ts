import type { JigsawLevel, ObjectLevel, TrainWordLevel, WordEntry, WorldId } from './types';

export const WORLDS: Record<
  WorldId,
  {
    id: WorldId;
    nameZh: string;
    nameEn: string;
    heroImage: string;
    accentColor: string;
    welcomeAudio: string;
  }
> = {
  ice: {
    id: 'ice',
    nameZh: '冰雪王国',
    nameEn: 'Ice Kingdom',
    heroImage: './assets/scenes/ice_castle.webp',
    accentColor: '#2B8CE6',
    welcomeAudio: 'welcome_ice',
  },
  bluey: {
    id: 'bluey',
    nameZh: '快乐后院',
    nameEn: 'Sunny Backyard',
    heroImage: './assets/scenes/bluey_balloon.webp',
    accentColor: '#F59E0B',
    welcomeAudio: 'welcome_bluey',
  },
};

export const WORDS: Record<string, WordEntry> = {
  // ── Ice Kingdom 10 collectible sprite words ──
  crown: {
    id: 'crown',
    word: 'CROWN',
    display: 'Crown',
    phrase: 'A shiny golden crown!',
    worldId: 'ice',
    hasSprite: true,
    starterUnlocked: true,
  },
  snowman: {
    id: 'snowman',
    word: 'SNOWMAN',
    display: 'Snowman',
    phrase: 'A happy little snowman!',
    worldId: 'ice',
    hasSprite: true,
    starterUnlocked: true,
  },
  ice: {
    id: 'ice',
    word: 'ICE',
    display: 'Ice',
    phrase: 'Sparkling blue ice!',
    worldId: 'ice',
    hasSprite: true,
  },
  tree: {
    id: 'tree',
    word: 'TREE',
    display: 'Tree',
    phrase: 'A snowy pine tree!',
    worldId: 'ice',
    hasSprite: true,
  },
  star: {
    id: 'star',
    word: 'STAR',
    display: 'Star',
    phrase: 'A bright golden star!',
    worldId: 'ice',
    hasSprite: true,
  },
  moon: {
    id: 'moon',
    word: 'MOON',
    display: 'Moon',
    phrase: 'A glowing yellow moon!',
    worldId: 'ice',
    hasSprite: true,
  },
  snowflake: {
    id: 'snowflake',
    word: 'SNOWFLAKE',
    display: 'Snowflake',
    phrase: 'A pretty snowflake!',
    worldId: 'ice',
    hasSprite: true,
  },
  bear: {
    id: 'bear',
    word: 'BEAR',
    display: 'Bear',
    phrase: 'A cute polar bear!',
    worldId: 'ice',
    hasSprite: true,
  },
  coat: {
    id: 'coat',
    word: 'COAT',
    display: 'Coat',
    phrase: 'A warm blue coat!',
    worldId: 'ice',
    hasSprite: true,
  },
  cup: {
    id: 'cup',
    word: 'CUP',
    display: 'Cup',
    phrase: 'A warm cocoa cup!',
    worldId: 'ice',
    hasSprite: true,
  },

  // ── Bluey Backyard 10 collectible sprite words ──
  balloon: {
    id: 'balloon',
    word: 'BALLOON',
    display: 'Balloon',
    phrase: 'A big red balloon!',
    worldId: 'bluey',
    hasSprite: true,
    starterUnlocked: true,
  },
  cake: {
    id: 'cake',
    word: 'CAKE',
    display: 'Cake',
    phrase: 'A yummy birthday cake!',
    worldId: 'bluey',
    hasSprite: true,
  },
  hat: {
    id: 'hat',
    word: 'HAT',
    display: 'Hat',
    phrase: 'A fun party hat!',
    worldId: 'bluey',
    hasSprite: true,
  },
  ball: {
    id: 'ball',
    word: 'BALL',
    display: 'Ball',
    phrase: 'A bouncy beach ball!',
    worldId: 'bluey',
    hasSprite: true,
  },
  apple: {
    id: 'apple',
    word: 'APPLE',
    display: 'Apple',
    phrase: 'A sweet red apple!',
    worldId: 'bluey',
    hasSprite: true,
  },
  dog: {
    id: 'dog',
    word: 'DOG',
    display: 'Dog',
    phrase: 'A happy blue puppy!',
    worldId: 'bluey',
    hasSprite: true,
    starterUnlocked: true,
  },
  cat: {
    id: 'cat',
    word: 'CAT',
    display: 'Cat',
    phrase: 'A cute little cat!',
    worldId: 'bluey',
    hasSprite: true,
  },
  duck: {
    id: 'duck',
    word: 'DUCK',
    display: 'Duck',
    phrase: 'A yellow rubber duck!',
    worldId: 'bluey',
    hasSprite: true,
  },
  car: {
    id: 'car',
    word: 'CAR',
    display: 'Car',
    phrase: 'A speedy red car!',
    worldId: 'bluey',
    hasSprite: true,
  },
  sun: {
    id: 'sun',
    word: 'SUN',
    display: 'Sun',
    phrase: 'A bright sunny day!',
    worldId: 'bluey',
    hasSprite: true,
  },

  // ── Additional Scene Hotspot Words (audio-only, no standalone sprite needed) ──
  castle: {
    id: 'castle',
    word: 'CASTLE',
    display: 'Castle',
    phrase: 'A magical ice castle!',
    worldId: 'ice',
    hasSprite: false,
  },
  sister: {
    id: 'sister',
    word: 'SISTER',
    display: 'Sister',
    phrase: 'Best sisters together!',
    worldId: 'ice',
    hasSprite: false,
  },
  snow: {
    id: 'snow',
    word: 'SNOW',
    display: 'Snow',
    phrase: 'Soft white snow!',
    worldId: 'ice',
    hasSprite: false,
  },
  dress: {
    id: 'dress',
    word: 'DRESS',
    display: 'Dress',
    phrase: 'A sparkling blue dress!',
    worldId: 'ice',
    hasSprite: false,
  },
  bird: {
    id: 'bird',
    word: 'BIRD',
    display: 'Bird',
    phrase: 'A sweet little bird!',
    worldId: 'ice',
    hasSprite: false,
  },
  cookie: {
    id: 'cookie',
    word: 'COOKIE',
    display: 'Cookie',
    phrase: 'A yummy star cookie!',
    worldId: 'ice',
    hasSprite: false,
  },
  deer: {
    id: 'deer',
    word: 'DEER',
    display: 'Deer',
    phrase: 'A friendly baby deer!',
    worldId: 'ice',
    hasSprite: false,
  },
  gift: {
    id: 'gift',
    word: 'GIFT',
    display: 'Gift',
    phrase: 'A pretty red gift!',
    worldId: 'ice',
    hasSprite: false,
  },
  house: {
    id: 'house',
    word: 'HOUSE',
    display: 'House',
    phrase: 'A cozy wooden house!',
    worldId: 'bluey',
    hasSprite: false,
  },
  flower: {
    id: 'flower',
    word: 'FLOWER',
    display: 'Flower',
    phrase: 'Pretty pink flowers!',
    worldId: 'bluey',
    hasSprite: false,
  },
  cloud: {
    id: 'cloud',
    word: 'CLOUD',
    display: 'Cloud',
    phrase: 'Fluffy white clouds!',
    worldId: 'bluey',
    hasSprite: false,
  },
  basket: {
    id: 'basket',
    word: 'BASKET',
    display: 'Basket',
    phrase: 'A big picnic basket!',
    worldId: 'bluey',
    hasSprite: false,
  },
  beach: {
    id: 'beach',
    word: 'BEACH',
    display: 'Beach',
    phrase: 'Fun at the sunny beach!',
    worldId: 'bluey',
    hasSprite: false,
  },
  crab: {
    id: 'crab',
    word: 'CRAB',
    display: 'Crab',
    phrase: 'A smiling red crab!',
    worldId: 'bluey',
    hasSprite: false,
  },
  sea: {
    id: 'sea',
    word: 'SEA',
    display: 'Sea',
    phrase: 'Sparkling blue sea!',
    worldId: 'bluey',
    hasSprite: false,
  },
};

export const STICKER_WORDS: WordEntry[] = Object.values(WORDS).filter((w) => w.hasSprite);

export const JIGSAW_LEVELS: JigsawLevel[] = [
  // Ice Kingdom (coordinates visually calibrated against rendered 4:3 scenes)
  {
    id: 'ice_castle',
    worldId: 'ice',
    title: 'Ice Castle',
    image: './assets/scenes/ice_castle.webp',
    rewardStickerId: 'snowflake',
    hotspots: [
      { wordId: 'castle', x: 0.66, y: 0.34, r: 0.12 },
      { wordId: 'snowman', x: 0.62, y: 0.72, r: 0.11 },
      { wordId: 'star', x: 0.54, y: 0.14, r: 0.08 },
      { wordId: 'snowflake', x: 0.26, y: 0.18, r: 0.09 },
    ],
  },
  {
    id: 'ice_sisters',
    worldId: 'ice',
    title: 'Snowy Garden',
    image: './assets/scenes/ice_sisters.webp',
    rewardStickerId: 'tree',
    hotspots: [
      { wordId: 'sister', x: 0.45, y: 0.62, r: 0.12 },
      { wordId: 'tree', x: 0.66, y: 0.48, r: 0.12 },
      { wordId: 'moon', x: 0.36, y: 0.14, r: 0.09 },
      { wordId: 'snow', x: 0.14, y: 0.24, r: 0.09 },
    ],
  },
  {
    id: 'ice_dress',
    worldId: 'ice',
    title: 'Magic Gown',
    image: './assets/scenes/ice_dress.webp',
    rewardStickerId: 'ice',
    hotspots: [
      { wordId: 'crown', x: 0.46, y: 0.28, r: 0.09 },
      { wordId: 'dress', x: 0.49, y: 0.66, r: 0.12 },
      { wordId: 'ice', x: 0.14, y: 0.66, r: 0.11 },
      { wordId: 'bird', x: 0.86, y: 0.72, r: 0.1 },
    ],
  },
  {
    id: 'ice_cocoa',
    worldId: 'ice',
    title: 'Winter Picnic',
    image: './assets/scenes/ice_cocoa.webp',
    rewardStickerId: 'cup',
    hotspots: [
      { wordId: 'cup', x: 0.4, y: 0.56, r: 0.09 },
      { wordId: 'cookie', x: 0.31, y: 0.73, r: 0.09 },
      { wordId: 'gift', x: 0.15, y: 0.68, r: 0.09 },
      { wordId: 'deer', x: 0.76, y: 0.66, r: 0.12 },
    ],
  },
  // Sunny Backyard (Bluey)
  {
    id: 'bluey_balloon',
    worldId: 'bluey',
    title: 'Keepy Uppy',
    image: './assets/scenes/bluey_balloon.webp',
    rewardStickerId: 'sun',
    hotspots: [
      { wordId: 'balloon', x: 0.6, y: 0.22, r: 0.12 },
      { wordId: 'dog', x: 0.43, y: 0.58, r: 0.12 },
      { wordId: 'house', x: 0.15, y: 0.45, r: 0.12 },
      { wordId: 'sun', x: 0.28, y: 0.14, r: 0.09 },
    ],
  },
  {
    id: 'bluey_sisters',
    worldId: 'bluey',
    title: 'Backyard Play',
    image: './assets/scenes/bluey_sisters.webp',
    rewardStickerId: 'ball',
    hotspots: [
      { wordId: 'ball', x: 0.49, y: 0.63, r: 0.1 },
      { wordId: 'duck', x: 0.86, y: 0.76, r: 0.1 },
      { wordId: 'flower', x: 0.9, y: 0.56, r: 0.09 },
      { wordId: 'cloud', x: 0.84, y: 0.18, r: 0.1 },
    ],
  },
  {
    id: 'bluey_picnic',
    worldId: 'bluey',
    title: 'Birthday Picnic',
    image: './assets/scenes/bluey_picnic.webp',
    rewardStickerId: 'cake',
    hotspots: [
      { wordId: 'cake', x: 0.49, y: 0.68, r: 0.11 },
      { wordId: 'apple', x: 0.62, y: 0.74, r: 0.09 },
      { wordId: 'hat', x: 0.76, y: 0.44, r: 0.09 },
      { wordId: 'basket', x: 0.88, y: 0.76, r: 0.11 },
    ],
  },
  {
    id: 'bluey_beach',
    worldId: 'bluey',
    title: 'Sunny Beach',
    image: './assets/scenes/bluey_beach.webp',
    rewardStickerId: 'car',
    hotspots: [
      { wordId: 'beach', x: 0.58, y: 0.6, r: 0.12 },
      { wordId: 'car', x: 0.16, y: 0.76, r: 0.1 },
      { wordId: 'crab', x: 0.8, y: 0.84, r: 0.1 },
      { wordId: 'sea', x: 0.86, y: 0.42, r: 0.12 },
    ],
  },
];

export const OBJECT_LEVELS: ObjectLevel[] = [
  {
    id: 'obj_ice_palace',
    worldId: 'ice',
    title: 'Palace Terrace',
    backdrop: './assets/scenes/bg_ice_palace.webp',
    slots: [
      { wordId: 'star', x: 0.55, y: 0.22, scale: 0.16 },
      { wordId: 'crown', x: 0.36, y: 0.44, scale: 0.17 },
      { wordId: 'snowman', x: 0.58, y: 0.7, scale: 0.22 },
      { wordId: 'ice', x: 0.36, y: 0.78, scale: 0.18 },
      { wordId: 'tree', x: 0.82, y: 0.64, scale: 0.24 },
    ],
  },
  {
    id: 'obj_ice_forest',
    worldId: 'ice',
    title: 'Starry Forest',
    backdrop: './assets/scenes/bg_ice_forest.webp',
    slots: [
      { wordId: 'moon', x: 0.28, y: 0.18, scale: 0.18 },
      { wordId: 'snowflake', x: 0.74, y: 0.2, scale: 0.17 },
      { wordId: 'bear', x: 0.52, y: 0.72, scale: 0.23 },
      { wordId: 'coat', x: 0.75, y: 0.64, scale: 0.2 },
      { wordId: 'cup', x: 0.86, y: 0.82, scale: 0.15 },
    ],
  },
  {
    id: 'obj_bluey_party',
    worldId: 'bluey',
    title: 'Backyard Party',
    backdrop: './assets/scenes/bg_bluey_party.webp',
    slots: [
      { wordId: 'balloon', x: 0.66, y: 0.26, scale: 0.2 },
      { wordId: 'hat', x: 0.36, y: 0.34, scale: 0.18 },
      { wordId: 'cake', x: 0.35, y: 0.67, scale: 0.2 },
      { wordId: 'apple', x: 0.52, y: 0.76, scale: 0.15 },
      { wordId: 'ball', x: 0.76, y: 0.72, scale: 0.19 },
    ],
  },
  {
    id: 'obj_bluey_room',
    worldId: 'bluey',
    title: 'Cozy Playroom',
    backdrop: './assets/scenes/bg_bluey_room.webp',
    slots: [
      { wordId: 'sun', x: 0.83, y: 0.26, scale: 0.18 },
      { wordId: 'dog', x: 0.36, y: 0.74, scale: 0.22 },
      { wordId: 'cat', x: 0.58, y: 0.76, scale: 0.19 },
      { wordId: 'duck', x: 0.8, y: 0.5, scale: 0.16 },
      { wordId: 'car', x: 0.78, y: 0.84, scale: 0.19 },
    ],
  },
];

export const TRAIN_WORDS: TrainWordLevel[] = [
  // Ice Kingdom (8 words, 3-4 letters)
  { id: 'train_ice', wordId: 'ice', worldId: 'ice', letters: ['I', 'C', 'E'] },
  { id: 'train_cup', wordId: 'cup', worldId: 'ice', letters: ['C', 'U', 'P'] },
  { id: 'train_star', wordId: 'star', worldId: 'ice', letters: ['S', 'T', 'A', 'R'] },
  { id: 'train_moon', wordId: 'moon', worldId: 'ice', letters: ['M', 'O', 'O', 'N'] },
  { id: 'train_snow', wordId: 'snow', spriteId: 'snowflake', worldId: 'ice', letters: ['S', 'N', 'O', 'W'] },
  { id: 'train_tree', wordId: 'tree', worldId: 'ice', letters: ['T', 'R', 'E', 'E'] },
  { id: 'train_bear', wordId: 'bear', worldId: 'ice', letters: ['B', 'E', 'A', 'R'] },
  { id: 'train_coat', wordId: 'coat', worldId: 'ice', letters: ['C', 'O', 'A', 'T'] },
  // Sunny Backyard (8 words, 3-4 letters)
  { id: 'train_dog', wordId: 'dog', worldId: 'bluey', letters: ['D', 'O', 'G'] },
  { id: 'train_cat', wordId: 'cat', worldId: 'bluey', letters: ['C', 'A', 'T'] },
  { id: 'train_sun', wordId: 'sun', worldId: 'bluey', letters: ['S', 'U', 'N'] },
  { id: 'train_hat', wordId: 'hat', worldId: 'bluey', letters: ['H', 'A', 'T'] },
  { id: 'train_car', wordId: 'car', worldId: 'bluey', letters: ['C', 'A', 'R'] },
  { id: 'train_ball', wordId: 'ball', worldId: 'bluey', letters: ['B', 'A', 'L', 'L'] },
  { id: 'train_cake', wordId: 'cake', worldId: 'bluey', letters: ['C', 'A', 'K', 'E'] },
  { id: 'train_duck', wordId: 'duck', worldId: 'bluey', letters: ['D', 'U', 'C', 'K'] },
];

export const PRAISE_AUDIO_IDS = ['praise_1', 'praise_2', 'praise_3', 'praise_4', 'praise_5'] as const;

export function spriteUrl(wordId: string): string {
  return `./assets/sprites/${wordId}.webp`;
}
