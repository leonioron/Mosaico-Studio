import type {
  AspectRatioId,
  FilterId,
  MosaicBackground,
  MosaicProject,
  MosaicSlot,
  MosaicTemplate,
  PhotoAsset,
  PhotoEdits,
} from '../types';

export const APP_VERSION = '1.0.0';

export const DEFAULT_PHOTO_EDITS: PhotoEdits = {
  filter: 'none',
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  cropRatio: 'free',
  cropZoom: 1,
  cropOffsetX: 0,
  cropOffsetY: 0,
};

export function createEmptySlot(index: number, photoId: string | null = null): MosaicSlot {
  return {
    index,
    photoId,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    flipH: false,
    flipV: false,
  };
}

export const ASPECT_RATIOS: {
  id: AspectRatioId;
  label: string;
  sublabel: string;
  w: number;
  h: number;
}[] = [
  { id: '1:1', label: '1:1', sublabel: 'Feed', w: 1, h: 1 },
  { id: '4:5', label: '4:5', sublabel: 'Retrato', w: 4, h: 5 },
  { id: '9:16', label: '9:16', sublabel: 'Story', w: 9, h: 16 },
  { id: '16:9', label: '16:9', sublabel: 'Capa', w: 16, h: 9 },
  { id: '3:4', label: '3:4', sublabel: 'Álbum', w: 3, h: 4 },
];

export const MOSAIC_TEMPLATES: MosaicTemplate[] = [
  {
    id: '2-cols',
    name: 'Duplo Vertical',
    slotCount: 2,
    cells: [
      { x: 0, y: 0, w: 0.5, h: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 1 },
    ],
  },
  {
    id: '2-rows',
    name: 'Duplo Horizontal',
    slotCount: 2,
    cells: [
      { x: 0, y: 0, w: 1, h: 0.5 },
      { x: 0, y: 0.5, w: 1, h: 0.5 },
    ],
  },
  {
    id: '3-hero-left',
    name: 'Destaque Esq.',
    slotCount: 3,
    cells: [
      { x: 0, y: 0, w: 0.58, h: 1 },
      { x: 0.58, y: 0, w: 0.42, h: 0.5 },
      { x: 0.58, y: 0.5, w: 0.42, h: 0.5 },
    ],
  },
  {
    id: '3-hero-top',
    name: 'Destaque Topo',
    slotCount: 3,
    cells: [
      { x: 0, y: 0, w: 1, h: 0.58 },
      { x: 0, y: 0.58, w: 0.5, h: 0.42 },
      { x: 0.5, y: 0.58, w: 0.5, h: 0.42 },
    ],
  },
  {
    id: '3-strip',
    name: 'Trio Colunas',
    slotCount: 3,
    cells: [
      { x: 0, y: 0, w: 1 / 3, h: 1 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 1 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 1 },
    ],
  },
  {
    id: '4-grid',
    name: 'Grade 2×2',
    slotCount: 4,
    cells: [
      { x: 0, y: 0, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5 },
      { x: 0, y: 0.5, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    ],
  },
  {
    id: '4-editorial',
    name: 'Mosaico 4 Assim.',
    slotCount: 4,
    cells: [
      { x: 0, y: 0, w: 0.5, h: 0.62 },
      { x: 0.5, y: 0, w: 0.5, h: 0.38 },
      { x: 0, y: 0.62, w: 0.5, h: 0.38 },
      { x: 0.5, y: 0.38, w: 0.5, h: 0.62 },
    ],
  },
  {
    id: '5-mosaic',
    name: 'Quinteto Estúdio',
    slotCount: 5,
    cells: [
      { x: 0, y: 0, w: 0.5, h: 0.55 },
      { x: 0.5, y: 0, w: 0.5, h: 0.55 },
      { x: 0, y: 0.55, w: 1 / 3, h: 0.45 },
      { x: 1 / 3, y: 0.55, w: 1 / 3, h: 0.45 },
      { x: 2 / 3, y: 0.55, w: 1 / 3, h: 0.45 },
    ],
  },
  {
    id: '6-grid',
    name: 'Grade 3×2',
    slotCount: 6,
    cells: [
      { x: 0, y: 0, w: 1 / 3, h: 0.5 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 0.5 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 0.5 },
      { x: 0, y: 0.5, w: 1 / 3, h: 0.5 },
      { x: 1 / 3, y: 0.5, w: 1 / 3, h: 0.5 },
      { x: 2 / 3, y: 0.5, w: 1 / 3, h: 0.5 },
    ],
  },
  {
    id: '6-featured',
    name: 'Destaque + 5',
    slotCount: 6,
    cells: [
      { x: 0, y: 0, w: 2 / 3, h: 2 / 3 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 1 / 3 },
      { x: 2 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 0, y: 2 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 1 / 3, y: 2 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 2 / 3, y: 2 / 3, w: 1 / 3, h: 1 / 3 },
    ],
  },
  {
    id: '8-gallery',
    name: 'Mural 8 Fotos',
    slotCount: 8,
    cells: [
      { x: 0, y: 0, w: 0.25, h: 0.5 },
      { x: 0.25, y: 0, w: 0.25, h: 0.5 },
      { x: 0.5, y: 0, w: 0.25, h: 0.5 },
      { x: 0.75, y: 0, w: 0.25, h: 0.5 },
      { x: 0, y: 0.5, w: 0.25, h: 0.5 },
      { x: 0.25, y: 0.5, w: 0.25, h: 0.5 },
      { x: 0.5, y: 0.5, w: 0.25, h: 0.5 },
      { x: 0.75, y: 0.5, w: 0.25, h: 0.5 },
    ],
  },
  {
    id: '9-classic',
    name: 'Grade 3×3',
    slotCount: 9,
    cells: [
      { x: 0, y: 0, w: 1 / 3, h: 1 / 3 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 1 / 3 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 1 / 3 },
      { x: 0, y: 1 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 1 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 2 / 3, y: 1 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 0, y: 2 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 1 / 3, y: 2 / 3, w: 1 / 3, h: 1 / 3 },
      { x: 2 / 3, y: 2 / 3, w: 1 / 3, h: 1 / 3 },
    ],
  },
];

export const PHOTO_FILTERS: {
  id: FilterId;
  name: string;
  swatch: string;
  css: string;
}[] = [
  { id: 'none', name: 'Original', swatch: '#EAE6D7', css: '' },
  {
    id: 'warm',
    name: 'Quente',
    swatch: '#F9C48C',
    css: 'sepia(0.24) saturate(1.22) brightness(1.03)',
  },
  {
    id: 'cool',
    name: 'Frio',
    swatch: '#9ECAE8',
    css: 'hue-rotate(12deg) saturate(1.05) brightness(1.02) contrast(1.05)',
  },
  {
    id: 'bw',
    name: 'P&B',
    swatch: '#6C664C',
    css: 'grayscale(1) contrast(1.16)',
  },
  {
    id: 'vintage',
    name: 'Vintage',
    swatch: '#D4B98A',
    css: 'sepia(0.45) contrast(0.95) brightness(1.04) saturate(0.88)',
  },
  {
    id: 'vivid',
    name: 'Vívido',
    swatch: '#FF9933',
    css: 'saturate(1.42) contrast(1.1)',
  },
  {
    id: 'soft',
    name: 'Suave',
    swatch: '#F3D5E0',
    css: 'brightness(1.07) contrast(0.9) saturate(0.92)',
  },
  {
    id: 'cinema',
    name: 'Cinema',
    swatch: '#4E6B7C',
    css: 'contrast(1.22) saturate(0.85) sepia(0.14)',
  },
];

export const BACKGROUND_PRESETS: {
  id: string;
  name: string;
  bg: MosaicBackground;
}[] = [
  { id: 'white', name: 'Branco', bg: { type: 'solid', colorA: '#FFFFFF' } },
  { id: 'cream', name: 'Creme', bg: { type: 'solid', colorA: '#FAF4D3' } },
  {
    id: 'cream-dots',
    name: 'Pontilhado',
    bg: { type: 'dots', colorA: '#EFE7A3', colorB: '#B8AF72' },
  },
  { id: 'peach', name: 'Pêssego', bg: { type: 'solid', colorA: '#FFE1C6' } },
  { id: 'mint', name: 'Menta', bg: { type: 'solid', colorA: '#D9F2E6' } },
  { id: 'sky', name: 'Céu', bg: { type: 'solid', colorA: '#D9EEFB' } },
  { id: 'blush', name: 'Rosa', bg: { type: 'solid', colorA: '#FCE0E8' } },
  { id: 'dark', name: 'Grafite', bg: { type: 'solid', colorA: '#2D2A24' } },
  {
    id: 'sunset-grad',
    name: 'Entardecer',
    bg: { type: 'gradient', colorA: '#FFD9A8', colorB: '#F6A8B8' },
  },
  {
    id: 'ocean-grad',
    name: 'Oceano',
    bg: { type: 'gradient', colorA: '#BCE6F8', colorB: '#AEE3CB' },
  },
];

export interface StickerDef {
  id: string;
  label: string;
  color: string;
  accent: string;
}

export const STICKER_CATALOG: StickerDef[] = [
  { id: 'heart', label: 'Coração', color: '#E0486E', accent: '#FFD4DF' },
  { id: 'star', label: 'Estrela', color: '#EE8A00', accent: '#FFF1B8' },
  { id: 'sun', label: 'Sol', color: '#FF9933', accent: '#FFE8A3' },
  { id: 'flower', label: 'Flor', color: '#D95382', accent: '#FFE0A3' },
  { id: 'camera', label: 'Câmera', color: '#1D78B8', accent: '#D8EEFF' },
  { id: 'ribbon', label: 'Laço', color: '#7C44B8', accent: '#E8D9FA' },
  { id: 'leaf', label: 'Folha', color: '#16805A', accent: '#CCF0E1' },
  { id: 'crown', label: 'Coroa', color: '#D98200', accent: '#FFF0B8' },
  { id: 'spark', label: 'Brilho', color: '#1D78B8', accent: '#FFF4C2' },
  { id: 'frame', label: 'Selo', color: '#C93B62', accent: '#FFF6F8' },
  { id: 'pin', label: 'Local', color: '#16805A', accent: '#E0F7EE' },
  { id: 'smile', label: 'Sorriso', color: '#EE7800', accent: '#FFF2C2' },
];

export const SEED_PHOTOS: PhotoAsset[] = [
  {
    id: 'sample-1',
    name: 'Pôr do Sol na Serra',
    src: '/samples/sample-1.png',
    thumbnail: '/samples/sample-1.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-10',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-2',
    name: 'Lagoa Azul',
    src: '/samples/sample-2.png',
    thumbnail: '/samples/sample-2.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-10',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-3',
    name: 'Bosque Esmeralda',
    src: '/samples/sample-3.png',
    thumbnail: '/samples/sample-3.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-11',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-4',
    name: 'Jardim Coral',
    src: '/samples/sample-4.png',
    thumbnail: '/samples/sample-4.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-11',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-5',
    name: 'Noite Lavanda',
    src: '/samples/sample-5.png',
    thumbnail: '/samples/sample-5.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-12',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-6',
    name: 'Dunas Douradas',
    src: '/samples/sample-6.png',
    thumbnail: '/samples/sample-6.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-12',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-7',
    name: 'Estúdio Cítrico',
    src: '/samples/sample-7.png',
    thumbnail: '/samples/sample-7.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-13',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
  {
    id: 'sample-8',
    name: 'Horizonte Urbano',
    src: '/samples/sample-8.png',
    thumbnail: '/samples/sample-8.png',
    width: 600,
    height: 600,
    createdAt: '2026-12-14',
    edits: { ...DEFAULT_PHOTO_EDITS },
    isSample: true,
  },
];

export const SEED_PROJECTS: MosaicProject[] = [
  {
    id: 'proj-verao',
    title: 'Mosaico Estações',
    templateId: '4-editorial',
    aspectRatio: '1:1',
    slots: [
      createEmptySlot(0, 'sample-1'),
      createEmptySlot(1, 'sample-2'),
      createEmptySlot(2, 'sample-3'),
      createEmptySlot(3, 'sample-4'),
    ],
    gap: 10,
    padding: 14,
    radius: 16,
    background: { type: 'solid', colorA: '#FFFFFF' },
    overlays: [],
    createdAt: '2026-12-14',
    updatedAt: '2026-12-14',
  },
  {
    id: 'proj-viagem',
    title: 'Diário de Viagem',
    templateId: '3-hero-left',
    aspectRatio: '4:5',
    slots: [
      createEmptySlot(0, 'sample-2'),
      createEmptySlot(1, 'sample-6'),
      createEmptySlot(2, 'sample-8'),
    ],
    gap: 10,
    padding: 14,
    radius: 14,
    background: { type: 'solid', colorA: '#FAF4D3' },
    overlays: [
      {
        id: 'ov-seed-1',
        type: 'text',
        x: 50,
        y: 88,
        scale: 1,
        rotation: 0,
        text: 'MEMÓRIAS',
        textColor: '#4A4634',
        bgColor: '#FFF5E6',
        fontStyle: 'rounded',
      },
    ],
    createdAt: '2026-12-13',
    updatedAt: '2026-12-13',
  },
  {
    id: 'proj-natureza',
    title: 'Cores da Natureza',
    templateId: '5-mosaic',
    aspectRatio: '1:1',
    slots: [
      createEmptySlot(0, 'sample-3'),
      createEmptySlot(1, 'sample-4'),
      createEmptySlot(2, 'sample-1'),
      createEmptySlot(3, 'sample-5'),
      createEmptySlot(4, 'sample-6'),
    ],
    gap: 8,
    padding: 12,
    radius: 14,
    background: { type: 'dots', colorA: '#EFE7A3', colorB: '#B8AF72' },
    overlays: [],
    createdAt: '2026-12-12',
    updatedAt: '2026-12-12',
  },
  {
    id: 'proj-story',
    title: 'Story Entardecer',
    templateId: '3-hero-top',
    aspectRatio: '9:16',
    slots: [
      createEmptySlot(0, 'sample-1'),
      createEmptySlot(1, 'sample-6'),
      createEmptySlot(2, 'sample-5'),
    ],
    gap: 10,
    padding: 16,
    radius: 18,
    background: { type: 'gradient', colorA: '#FFD9A8', colorB: '#F6A8B8' },
    overlays: [],
    createdAt: '2026-12-11',
    updatedAt: '2026-12-11',
  },
  {
    id: 'proj-mural',
    title: 'Coleção Completa',
    templateId: '6-grid',
    aspectRatio: '1:1',
    slots: [
      createEmptySlot(0, 'sample-1'),
      createEmptySlot(1, 'sample-2'),
      createEmptySlot(2, 'sample-3'),
      createEmptySlot(3, 'sample-4'),
      createEmptySlot(4, 'sample-5'),
      createEmptySlot(5, 'sample-7'),
    ],
    gap: 8,
    padding: 12,
    radius: 12,
    background: { type: 'solid', colorA: '#FFFFFF' },
    overlays: [],
    createdAt: '2026-12-10',
    updatedAt: '2026-12-10',
  },
  {
    id: 'proj-duplo',
    title: 'Contraste Dia & Noite',
    templateId: '2-cols',
    aspectRatio: '16:9',
    slots: [
      createEmptySlot(0, 'sample-2'),
      createEmptySlot(1, 'sample-5'),
    ],
    gap: 12,
    padding: 14,
    radius: 16,
    background: { type: 'solid', colorA: '#2D2A24' },
    overlays: [],
    createdAt: '2026-12-09',
    updatedAt: '2026-12-09',
  },
];
