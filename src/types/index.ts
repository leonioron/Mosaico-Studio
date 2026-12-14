export type AppTab = 'mosaic' | 'editor' | 'gallery' | 'backup';

export type AspectRatioId = '1:1' | '4:5' | '9:16' | '16:9' | '3:4';

export type CropRatioId = 'free' | '1:1' | '4:5' | '4:3' | '16:9';

export type FilterId =
  | 'none'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vintage'
  | 'vivid'
  | 'soft'
  | 'cinema';

export interface PhotoEdits {
  filter: FilterId;
  brightness: number; // 50..150 (default 100)
  contrast: number; // 50..150 (default 100)
  saturation: number; // 0..200 (default 100)
  warmth: number; // -50..50 (default 0)
  rotation: number; // -180..180 degrees
  flipH: boolean;
  flipV: boolean;
  cropRatio: CropRatioId;
  cropZoom: number; // 1..2.5
  cropOffsetX: number; // -50..50 (%)
  cropOffsetY: number; // -50..50 (%)
}

export interface PhotoAsset {
  id: string;
  name: string;
  src: string; // DataURL or local /samples/*.png
  thumbnail: string;
  width: number;
  height: number;
  createdAt: string; // Local YYYY-MM-DD
  edits: PhotoEdits;
  isSample?: boolean;
}

export interface MosaicCellDef {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
}

export interface MosaicTemplate {
  id: string;
  name: string;
  slotCount: number;
  cells: MosaicCellDef[];
}

export interface MosaicSlot {
  index: number;
  photoId: string | null;
  zoom: number; // 1..3
  offsetX: number; // -50..50 (%)
  offsetY: number; // -50..50 (%)
  rotation: number; // 0, 90, 180, 270
  flipH: boolean;
  flipV: boolean;
}

export interface OverlayItem {
  id: string;
  type: 'text' | 'sticker';
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  scale: number; // 0.5..2.5
  rotation: number; // -45..45
  text?: string;
  textColor?: string;
  bgColor?: string;
  fontStyle?: 'rounded' | 'bold' | 'mono';
  stickerId?: string;
}

export interface MosaicBackground {
  type: 'solid' | 'gradient' | 'dots';
  colorA: string;
  colorB?: string;
}

export interface MosaicProject {
  id: string;
  title: string;
  templateId: string;
  aspectRatio: AspectRatioId;
  slots: MosaicSlot[];
  gap: number; // 0..32 px
  padding: number; // 0..40 px
  radius: number; // 0..36 px
  background: MosaicBackground;
  overlays: OverlayItem[];
  thumbnail?: string;
  createdAt: string; // Local YYYY-MM-DD
  updatedAt: string; // Local YYYY-MM-DD
}

export interface AppSettings {
  defaultFormat: 'png' | 'jpeg';
  defaultQuality: number; // 0.7..1
  defaultResolution: 1080 | 1600 | 2160;
}

export interface AppDataState {
  version: string;
  photos: PhotoAsset[];
  projects: MosaicProject[];
  activeProjectId: string;
  settings: AppSettings;
}

export interface ExportOptions {
  format: 'png' | 'jpeg';
  quality: number;
  resolution: 1080 | 1600 | 2160;
  aspectRatio: AspectRatioId;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
