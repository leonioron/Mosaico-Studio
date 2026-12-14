import { ASPECT_RATIOS, MOSAIC_TEMPLATES, PHOTO_FILTERS, STICKER_CATALOG } from '../data/catalog';
import type { ExportOptions, MosaicProject, OverlayItem, PhotoAsset, PhotoEdits } from '../types';

export function buildCssFilter(edits: PhotoEdits): string {
  const parts: string[] = [];
  const preset = PHOTO_FILTERS.find((f) => f.id === edits.filter);
  if (preset && preset.css) {
    parts.push(preset.css);
  }
  if (edits.brightness !== 100) {
    parts.push(`brightness(${(edits.brightness / 100).toFixed(2)})`);
  }
  if (edits.contrast !== 100) {
    parts.push(`contrast(${(edits.contrast / 100).toFixed(2)})`);
  }
  if (edits.saturation !== 100) {
    parts.push(`saturate(${(edits.saturation / 100).toFixed(2)})`);
  }
  if (edits.warmth > 0) {
    parts.push(`sepia(${(edits.warmth / 100).toFixed(2)})`);
  } else if (edits.warmth < 0) {
    parts.push(`hue-rotate(${Math.round(edits.warmth * 0.45)}deg)`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao carregar imagem'));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  stickerId: string,
  size: number
) {
  const def = STICKER_CATALOG.find((s) => s.id === stickerId) || STICKER_CATALOG[0];
  const half = size / 2;

  ctx.save();
  // Soft sticker white badge backdrop
  ctx.fillStyle = def.accent;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, size * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const r = size * 0.3;
  switch (stickerId) {
    case 'heart': {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.bezierCurveTo(-r * 1.4, r * 0.1, -r * 1.2, -r * 1.1, 0, -r * 0.35);
      ctx.bezierCurveTo(r * 1.2, -r * 1.1, r * 1.4, r * 0.1, 0, r * 0.85);
      ctx.fill();
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 1.05 : r * 0.48;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'sun': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(3, size * 0.055);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
        ctx.stroke();
      }
      break;
    }
    case 'flower': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFE082';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'camera': {
      drawRoundedRectPath(ctx, -r, -r * 0.65, r * 2, r * 1.35, r * 0.25);
      ctx.fill();
      drawRoundedRectPath(ctx, -r * 0.45, -r * 0.92, r * 0.9, r * 0.4, r * 0.14);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, r * 0.03, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, r * 0.03, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.65);
      ctx.lineTo(-r, -r * 0.45);
      ctx.lineTo(-r * 0.4, r * 0.08);
      ctx.lineTo(0, -r * 0.75);
      ctx.lineTo(r * 0.4, r * 0.08);
      ctx.lineTo(r, -r * 0.45);
      ctx.lineTo(r, r * 0.65);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'leaf': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.75);
      ctx.quadraticCurveTo(-r * 0.9, -r * 0.85, r * 0.8, -r * 0.8);
      ctx.quadraticCurveTo(r * 0.85, r * 0.9, -r * 0.75, r * 0.75);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2.5, size * 0.045);
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.65);
      ctx.lineTo(r * 0.45, -r * 0.45);
      ctx.stroke();
      break;
    }
    case 'smile': {
      ctx.lineWidth = Math.max(3, size * 0.06);
      ctx.beginPath();
      ctx.arc(-r * 0.38, -r * 0.2, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 0.38, -r * 0.2, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, r * 0.05, r * 0.56, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
      break;
    }
    default: {
      // Spark / ribbon / pin / frame diamond
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.2, r * 1.05, 0);
      ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r * 1.05);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.2, -r * 1.05, 0);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r * 1.05);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawOverlayOnCanvas(
  ctx: CanvasRenderingContext2D,
  overlay: OverlayItem,
  canvasW: number,
  canvasH: number
) {
  const cx = (overlay.x / 100) * canvasW;
  const cy = (overlay.y / 100) * canvasH;
  const baseUnit = Math.min(canvasW, canvasH);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((overlay.rotation * Math.PI) / 180);

  if (overlay.type === 'sticker') {
    const stickerSize = baseUnit * 0.14 * overlay.scale;
    drawStickerOnCanvas(ctx, overlay.stickerId || 'heart', stickerSize);
  } else {
    const text = (overlay.text || '').trim();
    if (text) {
      const fontSize = Math.round(baseUnit * 0.058 * overlay.scale);
      const fontFamily =
        overlay.fontStyle === 'mono'
          ? '"JetBrains Mono", monospace'
          : '"M PLUS Rounded 1c", sans-serif';
      const weight = overlay.fontStyle === 'bold' ? '800' : '700';
      ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const metrics = ctx.measureText(text);
      const padX = fontSize * 0.55;
      const padY = fontSize * 0.34;
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize * 1.25 + padY * 2;

      if (overlay.bgColor && overlay.bgColor !== 'transparent') {
        drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, fontSize * 0.35);
        ctx.fillStyle = overlay.bgColor;
        ctx.fill();
        ctx.lineWidth = Math.max(2, fontSize * 0.06);
        ctx.strokeStyle = 'rgba(74, 70, 52, 0.25)';
        ctx.stroke();
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = fontSize * 0.24;
        ctx.shadowOffsetY = fontSize * 0.08;
      }

      ctx.fillStyle = overlay.textColor || '#4A4634';
      ctx.fillText(text, 0, 1);
    }
  }

  ctx.restore();
}

export async function renderEditedPhotoToDataUrl(
  src: string,
  edits: PhotoEdits,
  maxDimension = 1400
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImageElement(src);

  // Target aspect ratio
  let targetW = img.naturalWidth || 800;
  let targetH = img.naturalHeight || 800;
  const swapSides = Math.abs(Math.round(edits.rotation / 90)) % 2 === 1;
  if (swapSides) {
    [targetW, targetH] = [targetH, targetW];
  }

  if (edits.cropRatio !== 'free') {
    const [rw, rh] = edits.cropRatio.split(':').map(Number);
    const desired = rw / rh;
    if (targetW / targetH > desired) {
      targetW = Math.round(targetH * desired);
    } else {
      targetH = Math.round(targetW / desired);
    }
  }

  const scaleDown = Math.min(1, maxDimension / Math.max(targetW, targetH));
  const outW = Math.max(120, Math.round(targetW * scaleDown));
  const outH = Math.max(120, Math.round(targetH * scaleDown));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível');

  ctx.fillStyle = '#FAF8F0';
  ctx.fillRect(0, 0, outW, outH);

  ctx.save();
  ctx.filter = buildCssFilter(edits);
  ctx.translate(outW / 2, outH / 2);
  ctx.translate((edits.cropOffsetX / 100) * outW, (edits.cropOffsetY / 100) * outH);
  ctx.rotate((edits.rotation * Math.PI) / 180);
  ctx.scale(edits.flipH ? -1 : 1, edits.flipV ? -1 : 1);

  const imgRatio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
  const outRatio = outW / outH;
  let drawW = outW;
  let drawH = outH;
  if (imgRatio > outRatio) {
    drawH = outH;
    drawW = drawH * imgRatio;
  } else {
    drawW = outW;
    drawH = drawW / imgRatio;
  }
  drawW *= edits.cropZoom;
  drawH *= edits.cropZoom;

  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    width: outW,
    height: outH,
  };
}

export async function renderMosaicToDataUrl(
  project: MosaicProject,
  photos: PhotoAsset[],
  options: ExportOptions
): Promise<string> {
  const ratioInfo =
    ASPECT_RATIOS.find((r) => r.id === options.aspectRatio) || ASPECT_RATIOS[0];
  const template =
    MOSAIC_TEMPLATES.find((t) => t.id === project.templateId) || MOSAIC_TEMPLATES[5];

  const longSide: number = options.resolution;
  let canvasW: number = longSide;
  let canvasH: number = longSide;
  if (ratioInfo.w >= ratioInfo.h) {
    canvasW = longSide;
    canvasH = Math.round((longSide * ratioInfo.h) / ratioInfo.w);
  } else {
    canvasH = longSide;
    canvasW = Math.round((longSide * ratioInfo.w) / ratioInfo.h);
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');

  // 1. Draw Background
  if (project.background.type === 'gradient' && project.background.colorB) {
    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, project.background.colorA);
    grad.addColorStop(1, project.background.colorB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else {
    ctx.fillStyle = project.background.colorA || '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);
    if (project.background.type === 'dots') {
      const step = Math.max(18, Math.round(canvasW * 0.025));
      const dotR = Math.max(2, step * 0.09);
      ctx.fillStyle = project.background.colorB || 'rgba(148, 138, 76, 0.28)';
      for (let py = step / 2; py < canvasH; py += step) {
        for (let px = step / 2; px < canvasW; px += step) {
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Scale factor relative to 400px preview base
  const scaleFactor = Math.min(canvasW, canvasH) / 400;
  const outerPad = project.padding * scaleFactor;
  const gapPx = project.gap * scaleFactor;
  const cellRadius = project.radius * scaleFactor;

  const innerW = canvasW - outerPad * 2;
  const innerH = canvasH - outerPad * 2;

  const photoMap = new Map(photos.map((p) => [p.id, p]));

  // Preload all unique photos referenced by slots
  const loadedImages = new Map<string, HTMLImageElement>();
  const uniqueIds = Array.from(
    new Set(project.slots.map((s) => s.photoId).filter((id): id is string => Boolean(id)))
  );
  await Promise.all(
    uniqueIds.map(async (id) => {
      const asset = photoMap.get(id);
      if (!asset) return;
      try {
        const img = await loadImageElement(asset.src);
        loadedImages.set(id, img);
      } catch {
        // Skip broken image gracefully
      }
    })
  );

  // 2. Draw each cell
  template.cells.forEach((cell, idx) => {
    const halfGap = gapPx / 2;
    const rawX = outerPad + cell.x * innerW;
    const rawY = outerPad + cell.y * innerH;
    const rawW = cell.w * innerW;
    const rawH = cell.h * innerH;

    const insetLeft = cell.x > 0.001 ? halfGap : 0;
    const insetRight = cell.x + cell.w < 0.999 ? halfGap : 0;
    const insetTop = cell.y > 0.001 ? halfGap : 0;
    const insetBottom = cell.y + cell.h < 0.999 ? halfGap : 0;

    const cx = rawX + insetLeft;
    const cy = rawY + insetTop;
    const cw = Math.max(4, rawW - insetLeft - insetRight);
    const ch = Math.max(4, rawH - insetTop - insetBottom);

    ctx.save();
    drawRoundedRectPath(ctx, cx, cy, cw, ch, cellRadius);
    ctx.clip();

    const slot = project.slots[idx];
    const asset = slot?.photoId ? photoMap.get(slot.photoId) : undefined;
    const img = slot?.photoId ? loadedImages.get(slot.photoId) : undefined;

    if (slot && asset && img) {
      ctx.fillStyle = '#EAE6D7';
      ctx.fillRect(cx, cy, cw, ch);

      const totalRotation = (asset.edits.rotation || 0) + (slot.rotation || 0);
      const totalFlipH = Boolean(asset.edits.flipH) !== Boolean(slot.flipH);
      const totalFlipV = Boolean(asset.edits.flipV) !== Boolean(slot.flipV);
      const totalZoom = Math.max(1, (asset.edits.cropZoom || 1) * (slot.zoom || 1));

      ctx.filter = buildCssFilter(asset.edits);
      ctx.translate(cx + cw / 2, cy + ch / 2);
      ctx.translate((slot.offsetX / 100) * cw, (slot.offsetY / 100) * ch);
      ctx.rotate((totalRotation * Math.PI) / 180);
      ctx.scale(totalFlipH ? -1 : 1, totalFlipV ? -1 : 1);

      const imgRatio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
      const swap = Math.abs(Math.round(totalRotation / 90)) % 2 === 1;
      const boxW = swap ? ch : cw;
      const boxH = swap ? cw : ch;
      const boxRatio = boxW / boxH;

      let drawW = boxW;
      let drawH = boxH;
      if (imgRatio > boxRatio) {
        drawH = boxH;
        drawW = drawH * imgRatio;
      } else {
        drawW = boxW;
        drawH = drawW / imgRatio;
      }
      drawW *= totalZoom;
      drawH *= totalZoom;

      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.fillStyle = '#DDD592';
      ctx.fillRect(cx, cy, cw, ch);
    }

    ctx.restore();
  });

  // 3. Draw overlays (stickers & text)
  project.overlays.forEach((ov) => {
    drawOverlayOnCanvas(ctx, ov, canvasW, canvasH);
  });

  const mime = options.format === 'png' ? 'image/png' : 'image/jpeg';
  return canvas.toDataURL(mime, options.format === 'jpeg' ? options.quality : undefined);
}

export async function processUploadedImageFile(
  file: File
): Promise<{ src: string; thumbnail: string; width: number; height: number }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Erro ao ler arquivo de imagem'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(rawUrl);
  const maxMain = 1440;
  const scaleMain = Math.min(1, maxMain / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(100, Math.round(img.naturalWidth * scaleMain));
  const h = Math.max(100, Math.round(img.naturalHeight * scaleMain));

  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = w;
  mainCanvas.height = h;
  const mCtx = mainCanvas.getContext('2d');
  if (mCtx) {
    mCtx.drawImage(img, 0, 0, w, h);
  }
  const src = mainCanvas.toDataURL('image/jpeg', 0.9);

  const thumbMax = 320;
  const scaleThumb = Math.min(1, thumbMax / Math.max(w, h));
  const tw = Math.max(60, Math.round(w * scaleThumb));
  const th = Math.max(60, Math.round(h * scaleThumb));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = tw;
  thumbCanvas.height = th;
  const tCtx = thumbCanvas.getContext('2d');
  if (tCtx) {
    tCtx.drawImage(img, 0, 0, tw, th);
  }
  const thumbnail = thumbCanvas.toDataURL('image/jpeg', 0.78);

  return { src, thumbnail, width: w, height: h };
}
