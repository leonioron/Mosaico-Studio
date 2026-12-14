import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crop,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  LayoutGrid,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEFAULT_PHOTO_EDITS, PHOTO_FILTERS } from '../data/catalog';
import type { CropRatioId, PhotoAsset, PhotoEdits } from '../types';
import { buildCssFilter } from '../utils/canvasEngine';

interface PhotoEditorProps {
  photos: PhotoAsset[];
  selectedPhotoId: string | null;
  onSelectPhoto: (photoId: string) => void;
  onUpdatePhotoEdits: (photoId: string, edits: PhotoEdits) => void;
  onSaveAsCopy: (photo: PhotoAsset, edits: PhotoEdits) => Promise<void>;
  onUploadFiles: (files: FileList) => Promise<PhotoAsset[]>;
  onSendToMosaic: (photoId: string) => void;
}

type EditorTool = 'crop' | 'filters' | 'adjust';

const CROP_RATIOS: { id: CropRatioId; label: string; aspect?: string }[] = [
  { id: 'free', label: 'Livre' },
  { id: '1:1', label: '1:1', aspect: '1 / 1' },
  { id: '4:5', label: '4:5', aspect: '4 / 5' },
  { id: '4:3', label: '4:3', aspect: '4 / 3' },
  { id: '16:9', label: '16:9', aspect: '16 / 9' },
];

export const PhotoEditor: React.FC<PhotoEditorProps> = ({
  photos,
  selectedPhotoId,
  onSelectPhoto,
  onUpdatePhotoEdits,
  onSaveAsCopy,
  onUploadFiles,
  onSendToMosaic,
}) => {
  const activePhoto =
    photos.find((p) => p.id === selectedPhotoId) || photos[0] || null;

  const [draft, setDraft] = useState<PhotoEdits>(
    activePhoto ? { ...activePhoto.edits } : { ...DEFAULT_PHOTO_EDITS }
  );
  const [tool, setTool] = useState<EditorTool>('filters');
  const [showOriginal, setShowOriginal] = useState(false);
  const [savingCopy, setSavingCopy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activePhoto) {
      setDraft({ ...activePhoto.edits });
      setShowOriginal(false);
    }
  }, [activePhoto?.id]);

  const patchDraft = (partial: Partial<PhotoEdits>) => {
    setDraft((prev) => ({ ...prev, ...partial }));
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const added = await onUploadFiles(e.target.files);
    if (added.length > 0) {
      onSelectPhoto(added[0].id);
    }
    e.target.value = '';
  };

  const handleSaveCopy = async () => {
    if (!activePhoto) return;
    setSavingCopy(true);
    try {
      await onSaveAsCopy(activePhoto, draft);
    } finally {
      setSavingCopy(false);
    }
  };

  if (!activePhoto) {
    return (
      <section className="pt-8 max-w-4xl mx-auto px-4 min-w-0">
        <div className="surface-card p-6 text-center space-y-4">
          <p className="font-bold text-[#4A4634]">
            Nenhuma foto na biblioteca ainda.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary"
          >
            <Upload className="w-5 h-5" />
            <span>Importar Foto</span>
          </button>
        </div>
      </section>
    );
  }

  const previewFilter = showOriginal ? 'none' : buildCssFilter(draft);
  const previewTransform = showOriginal
    ? 'none'
    : `translate(${draft.cropOffsetX}%, ${draft.cropOffsetY}%) scale(${draft.cropZoom}) rotate(${draft.rotation}deg) scaleX(${draft.flipH ? -1 : 1}) scaleY(${draft.flipV ? -1 : 1})`;

  const aspectDef = CROP_RATIOS.find((c) => c.id === draft.cropRatio);

  return (
    <section className="pt-8 max-w-7xl mx-auto px-3 sm:px-6 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-3.5 sm:gap-5 items-start min-w-0">
        {/* 1. Imagem em edição (sempre primeiro no topo para feedback visual imediato) */}
        <div className="surface-card p-2.5 sm:p-4 flex items-center justify-center min-w-0 lg:col-start-1 lg:row-start-1">
          <div
            className={`w-full surface-inset overflow-hidden relative flex items-center justify-center ${
              draft.cropRatio === '4:5'
                ? 'max-w-[250px] sm:max-w-[360px]'
                : 'max-w-[300px] sm:max-w-[430px]'
            }`}
            style={{
              aspectRatio: aspectDef?.aspect || '1 / 1',
            }}
          >
            <img
              src={activePhoto.src}
              alt={activePhoto.name}
              className="w-full h-full object-cover transition-transform duration-150 select-none"
              style={{
                filter: previewFilter,
                transform: previewTransform,
              }}
            />
            {showOriginal && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-[10px] bg-[#4A4634]/80 text-white text-xs font-bold">
                Original
              </span>
            )}
          </div>
        </div>

        {/* 2. Edições: Filtro, Cor e Recorte (logo abaixo da imagem no mobile e ao lado no desktop) */}
        <div className="surface-card p-3.5 sm:p-4 space-y-4 min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-3">
          {/* 3 Tool Category Tabs */}
          <div className="grid grid-cols-3 gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setTool('filters')}
              aria-label="Filtros"
              className={`min-h-[46px] px-2 rounded-[12px] flex items-center justify-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                tool === 'filters' ? 'chip-active' : 'btn-cushion'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#D96500] shrink-0" />
              <span>Filtros</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('adjust')}
              aria-label="Luz e Cor"
              className={`min-h-[46px] px-2 rounded-[12px] flex items-center justify-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                tool === 'adjust' ? 'chip-active' : 'btn-cushion'
              }`}
            >
              <Sliders className="w-4 h-4 text-[#1D78B8] shrink-0" />
              <span>Cor</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('crop')}
              aria-label="Recorte e Giro"
              className={`min-h-[46px] px-2 rounded-[12px] flex items-center justify-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                tool === 'crop' ? 'chip-active' : 'btn-cushion'
              }`}
            >
              <Crop className="w-4 h-4 text-[#16805A] shrink-0" />
              <span>Recorte</span>
            </button>
          </div>

          <div className="divider-dotted" />

          {/* Tool 1: Filters (single-row horizontal scroll strip) */}
          {tool === 'filters' && (
            <div className="scroll-strip flex flex-nowrap items-center gap-2 overflow-x-auto pb-2 min-w-0">
              {PHOTO_FILTERS.map((f) => {
                const active = draft.filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => patchDraft({ filter: f.id })}
                    className={`p-1.5 w-[74px] shrink-0 rounded-[12px] flex flex-col items-center gap-1 cursor-pointer transition-transform active:scale-95 ${
                      active ? 'chip-active' : 'chip-idle'
                    }`}
                  >
                    <div className="w-full aspect-square rounded-[8px] overflow-hidden border border-[#B9B28E]/60">
                      <img
                        src={activePhoto.thumbnail}
                        alt={f.name}
                        className="w-full h-full object-cover"
                        style={{ filter: f.css || 'none' }}
                      />
                    </div>
                    <span className="text-[11px] font-bold truncate w-full text-center">
                      {f.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tool 2: Light & Color Adjustments */}
          {tool === 'adjust' && (
            <div className="space-y-3 min-w-0">
              {(
                [
                  { key: 'brightness', label: 'Brilho', min: 50, max: 150, unit: '%' },
                  { key: 'contrast', label: 'Contraste', min: 50, max: 150, unit: '%' },
                  { key: 'saturation', label: 'Saturação', min: 0, max: 200, unit: '%' },
                  { key: 'warmth', label: 'Temperatura', min: -50, max: 50, unit: '' },
                ] as const
              ).map((item) => {
                const val = draft[item.key];
                return (
                  <div key={item.key} className="surface-inset p-3 space-y-2 min-w-0">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>{item.label}</span>
                      <span className="font-mono-num text-[#9A3412]">
                        {val > 0 && item.key === 'warmth' ? `+${val}` : val}
                        {item.unit}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        aria-label={`Diminuir ${item.label}`}
                        onClick={() =>
                          patchDraft({
                            [item.key]: Math.max(item.min, val - 5),
                          })
                        }
                        className="btn-cushion !p-0 w-11 h-11 shrink-0"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="range"
                        min={item.min}
                        max={item.max}
                        value={val}
                        onChange={(e) =>
                          patchDraft({ [item.key]: Number(e.target.value) })
                        }
                        className="flex-1 min-w-0 w-0 slider-tactile"
                      />
                      <button
                        type="button"
                        aria-label={`Aumentar ${item.label}`}
                        onClick={() =>
                          patchDraft({
                            [item.key]: Math.min(item.max, val + 5),
                          })
                        }
                        className="btn-cushion !p-0 w-11 h-11 shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tool 3: Crop, Rotate & Flip */}
          {tool === 'crop' && (
            <div className="space-y-3 min-w-0">
              <div>
                <p className="text-xs font-extrabold text-[#6C664C] mb-2">
                  Proporção de recorte
                </p>
                <div className="grid grid-cols-5 gap-1.5 min-w-0">
                  {CROP_RATIOS.map((cr) => (
                    <button
                      key={cr.id}
                      type="button"
                      onClick={() => patchDraft({ cropRatio: cr.id })}
                      className={`min-h-[44px] font-mono-num text-xs font-bold cursor-pointer ${
                        draft.cropRatio === cr.id ? 'chip-active' : 'chip-idle'
                      }`}
                    >
                      {cr.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rotate 90 & Flip Icons */}
              <div className="grid grid-cols-4 gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    patchDraft({ rotation: ((draft.rotation - 90 + 540) % 360) - 180 })
                  }
                  aria-label="Girar 90 graus à esquerda"
                  title="Girar -90°"
                  className="btn-cushion !p-0"
                >
                  <RotateCcw className="w-5 h-5 text-[#1D78B8]" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    patchDraft({ rotation: ((draft.rotation + 90 + 540) % 360) - 180 })
                  }
                  aria-label="Girar 90 graus à direita"
                  title="Girar +90°"
                  className="btn-cushion !p-0"
                >
                  <RotateCw className="w-5 h-5 text-[#1D78B8]" />
                </button>
                <button
                  type="button"
                  onClick={() => patchDraft({ flipH: !draft.flipH })}
                  aria-label="Espelhar horizontalmente"
                  title="Espelhar horizontal"
                  className={`min-h-[44px] flex items-center justify-center cursor-pointer ${
                    draft.flipH ? 'chip-active' : 'btn-cushion !p-0'
                  }`}
                >
                  <FlipHorizontal2 className="w-5 h-5 text-[#16805A]" />
                </button>
                <button
                  type="button"
                  onClick={() => patchDraft({ flipV: !draft.flipV })}
                  aria-label="Espelhar verticalmente"
                  title="Espelhar vertical"
                  className={`min-h-[44px] flex items-center justify-center cursor-pointer ${
                    draft.flipV ? 'chip-active' : 'btn-cushion !p-0'
                  }`}
                >
                  <FlipVertical2 className="w-5 h-5 text-[#C93B62]" />
                </button>
              </div>

              {/* Zoom & Fine Angle */}
              <div className="surface-inset p-3 space-y-2.5 min-w-0">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>Zoom de recorte</span>
                  <span className="font-mono-num text-[#9A3412]">
                    {Math.round(draft.cropZoom * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.05}
                  value={draft.cropZoom}
                  onChange={(e) => patchDraft({ cropZoom: Number(e.target.value) })}
                  className="w-full slider-tactile"
                />
                <div className="flex items-center justify-between text-xs font-extrabold pt-1">
                  <span>Inclinação</span>
                  <span className="font-mono-num text-[#9A3412]">{draft.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={draft.rotation}
                  onChange={(e) => patchDraft({ rotation: Number(e.target.value) })}
                  className="w-full slider-tactile"
                />
              </div>
            </div>
          )}

          <div className="divider-dotted" />

          {/* Bottom Save Actions */}
          <div className="grid grid-cols-2 gap-2.5 min-w-0">
            <button
              type="button"
              disabled={savingCopy}
              onClick={handleSaveCopy}
              className="btn-cushion text-xs"
            >
              <Copy className="w-4 h-4 text-[#7C44B8]" />
              <span>{savingCopy ? 'Salvando...' : 'Nova Cópia'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdatePhotoEdits(activePhoto.id, draft);
                onSendToMosaic(activePhoto.id);
              }}
              className="btn-primary text-xs"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>No Mosaico</span>
            </button>
          </div>
        </div>

        {/* 3. Card com nome do arquivo e ações rápidas */}
        <div className="surface-card p-3 flex items-center justify-between gap-2 min-w-0 lg:col-start-1 lg:row-start-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-[#4A4634] truncate">
              {activePhoto.name}
            </h2>
            <p className="text-xs font-bold text-[#6C664C] font-mono-num">
              {activePhoto.width}×{activePhoto.height}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowOriginal((v) => !v)}
              aria-label="Comparar antes e depois"
              title="Antes / Depois"
              className={`min-w-[44px] min-h-[44px] px-2.5 rounded-[14px] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer ${
                showOriginal ? 'chip-active' : 'btn-cushion'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span className="hidden sm:inline">
                {showOriginal ? 'Original' : 'Antes'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDraft({ ...DEFAULT_PHOTO_EDITS })}
              aria-label="Restaurar ajustes"
              title="Restaurar"
              className="btn-cushion !p-0 w-11 h-11"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onUpdatePhotoEdits(activePhoto.id, draft)}
              aria-label="Aplicar edição na foto"
              title="Salvar na foto"
              className="btn-primary !px-3 text-xs"
            >
              <Check className="w-4 h-4" />
              <span className="hidden sm:inline">Salvar</span>
            </button>
          </div>
        </div>

        {/* 4. Lista de outras fotos */}
        <div className="surface-card p-3 min-w-0 lg:col-start-1 lg:row-start-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Importar nova foto"
              title="Importar foto"
              className="btn-cushion !p-0 w-14 h-14 shrink-0 flex flex-col items-center justify-center"
            >
              <Upload className="w-5 h-5 text-[#1D78B8]" />
            </button>
            {photos.slice(0, 12).map((p) => {
              const isSelected = p.id === activePhoto.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(p.id)}
                  aria-label={p.name}
                  className={`w-14 h-14 rounded-[12px] overflow-hidden border-2 shrink-0 cursor-pointer transition-transform active:scale-95 ${
                    isSelected
                      ? 'border-[#D96500] ring-2 ring-[#EE7800]/30'
                      : 'border-[#B9B28E]'
                  }`}
                >
                  <img
                    src={p.thumbnail}
                    alt={p.name}
                    className="w-full h-full object-cover"
                    style={{ filter: buildCssFilter(p.edits) }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
