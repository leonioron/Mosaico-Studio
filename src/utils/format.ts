import type { AppDataState, MosaicProject, PhotoAsset } from '../types';
import { APP_VERSION, DEFAULT_PHOTO_EDITS, MOSAIC_TEMPLATES } from '../data/catalog';

/**
 * Returns local calendar date (YYYY-MM-DD) without UTC shift.
 */
export function getLocalDateISO(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns compact local timestamp for filenames (YYYYMMDD-HHMMSS).
 */
export function getLocalFileStamp(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${y}${m}${d}-${hh}${mm}${ss}`;
}

/**
 * Formats YYYY-MM-DD strictly as local DD/MM/YYYY without timezone offset.
 */
export function formatLocalDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function sanitizeTitle(input: string, fallback = 'Novo Mosaico'): string {
  const cleaned = input.trim().replace(/\s+/g, ' ');
  return cleaned.length > 0 ? cleaned.slice(0, 48) : fallback;
}

export function estimateBytesSize(data: unknown): string {
  try {
    const bytes = new Blob([JSON.stringify(data)]).size;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  } catch {
    return '0 KB';
  }
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  data?: Partial<AppDataState>;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Formato JSON inválido.' };
  }
  const obj = raw as Record<string, unknown>;
  const photos = Array.isArray(obj.photos) ? obj.photos : [];
  const projects = Array.isArray(obj.projects) ? obj.projects : [];

  if (photos.length === 0 && projects.length === 0) {
    return {
      valid: false,
      error: 'O backup não contém fotos nem projetos de mosaico.',
    };
  }

  const validPhotos: PhotoAsset[] = photos
    .filter(
      (p): p is PhotoAsset =>
        Boolean(p && typeof p === 'object' && typeof (p as PhotoAsset).id === 'string' && typeof (p as PhotoAsset).src === 'string')
    )
    .map((p) => ({
      ...p,
      name: sanitizeTitle(p.name || 'Foto', 'Foto'),
      thumbnail: p.thumbnail || p.src,
      width: Number(p.width) || 600,
      height: Number(p.height) || 600,
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : getLocalDateISO(),
      edits: { ...DEFAULT_PHOTO_EDITS, ...(p.edits || {}) },
    }));

  const validProjects: MosaicProject[] = projects
    .filter(
      (pr): pr is MosaicProject =>
        Boolean(
          pr &&
            typeof pr === 'object' &&
            typeof (pr as MosaicProject).id === 'string' &&
            typeof (pr as MosaicProject).templateId === 'string' &&
            Array.isArray((pr as MosaicProject).slots)
        )
    )
    .map((pr) => ({
      ...pr,
      title: sanitizeTitle(pr.title || 'Mosaico', 'Mosaico'),
      createdAt: typeof pr.createdAt === 'string' ? pr.createdAt : getLocalDateISO(),
      updatedAt: typeof pr.updatedAt === 'string' ? pr.updatedAt : getLocalDateISO(),
      overlays: Array.isArray(pr.overlays) ? pr.overlays : [],
    }));

  if (validPhotos.length === 0 && validProjects.length === 0) {
    return { valid: false, error: 'Nenhum registro válido encontrado no JSON.' };
  }

  return {
    valid: true,
    data: {
      version: typeof obj.version === 'string' ? obj.version : APP_VERSION,
      photos: validPhotos,
      projects: validProjects,
    },
  };
}

export function buildProjectsCsv(projects: MosaicProject[], photos: PhotoAsset[]): string {
  const photoMap = new Map(photos.map((p) => [p.id, p.name]));
  const templateMap = new Map(MOSAIC_TEMPLATES.map((t) => [t.id, t.name]));

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'ID',
    'Titulo',
    'Modelo',
    'Proporcao',
    'Fotos Preenchidas',
    'Total Celulas',
    'Sobreposicoes',
    'Espacamento(px)',
    'Borda(px)',
    'Criado Em',
    'Atualizado Em',
    'Nomes das Fotos',
  ];

  const rows = projects.map((proj) => {
    const filledNames = proj.slots
      .map((s) => (s.photoId ? photoMap.get(s.photoId) || s.photoId : ''))
      .filter(Boolean);
    return [
      proj.id,
      proj.title,
      templateMap.get(proj.templateId) || proj.templateId,
      proj.aspectRatio,
      filledNames.length,
      proj.slots.length,
      proj.overlays.length,
      proj.gap,
      proj.radius,
      proj.createdAt,
      proj.updatedAt,
      filledNames.join(' | '),
    ]
      .map(escapeCsv)
      .join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}
