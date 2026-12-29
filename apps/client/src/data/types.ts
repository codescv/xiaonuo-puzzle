export type WorldId = 'ice' | 'bluey';

export type PlayMode = 'jigsaw' | 'objects' | 'train';

export type JigsawGridSize = 4 | 6 | 9 | 12;

export type ScreenRoute =
  | { view: 'home' }
  | { view: 'world'; worldId: WorldId; mode: PlayMode }
  | { view: 'jigsaw'; levelId: string }
  | { view: 'objects'; levelId: string }
  | { view: 'train'; worldId: WorldId; wordIndex: number }
  | { view: 'album' };

export interface WordEntry {
  id: string;
  word: string; // e.g. "SNOWMAN"
  display: string; // e.g. "Snowman"
  phrase: string; // e.g. "A happy snowman!"
  worldId: WorldId;
  hasSprite: boolean; // true if /assets/sprites/<id>.webp exists
  starterUnlocked?: boolean;
}

export interface SceneHotspot {
  wordId: string;
  /** Normalized center X (0..1) inside the 4:3 scene */
  x: number;
  /** Normalized center Y (0..1) inside the 4:3 scene */
  y: number;
  /** Normalized radius (0..1 relative to width) */
  r: number;
}

export interface JigsawLevel {
  id: string;
  worldId: WorldId;
  title: string;
  image: string; // relative path ./assets/scenes/<id>.webp
  hotspots: SceneHotspot[];
  rewardStickerId: string;
}

export interface ObjectSlot {
  wordId: string;
  /** Normalized center X (0..1) inside the 4:3 backdrop */
  x: number;
  /** Normalized center Y (0..1) inside the 4:3 backdrop */
  y: number;
  /** Normalized width fraction of the scene width */
  scale: number;
}

export interface ObjectLevel {
  id: string;
  worldId: WorldId;
  title: string;
  backdrop: string;
  slots: ObjectSlot[];
}

export interface TrainWordLevel {
  id: string;
  wordId: string;
  spriteId?: string;
  worldId: WorldId;
  letters: string[]; // uppercase letters e.g. ['I', 'C', 'E']
}

export interface GameSettings {
  defaultPieces: JigsawGridSize;
  showGhostUnderlay: boolean;
  showTrainHints: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  timerMinutes: 0 | 10 | 15 | 20 | 30;
  unlockAllStickers: boolean;
}
