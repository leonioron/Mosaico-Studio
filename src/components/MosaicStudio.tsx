import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Frame,
  ImagePlus,
  LayoutGrid,
  Minus,
  Move,
  Plus,
  RotateCw,
  Save,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  BACKGROUND_PRESETS,
  MOSAIC_TEMPLATES,
  STICKER_CATALOG,
  createEmptySlot,
} from '../data/catalog';
import type {
  AspectRatioId,
  MosaicProject,
  MosaicSlot,
  MosaicTemplate,
  OverlayItem,
  PhotoAsset,
} from '../types';
import { buildCssFilter } from '../utils/canvasEngine';
import { generateId, getLocalDateISO } from '../utils/format';
import { StickerSvg } from './StickerSvg';

interface MosaicStudioProps {
  project: MosaicProject;
  photos: PhotoAsset[];
  onChangeProject: (updated: MosaicProject) => void;
  onSaveProjectSnapshot: () => void;
  onCreateNewProject: () => void;
  onOpenExport: () => void;
  onOpenPhotoPicker: (slotIndex: number) => void;
  onEditPhoto: (photoId: string) => void;
  onUploadMultipleToMosaic: (files: FileList) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

type StudioPanel = 'layout' | 'position' | 'frame' | 'text' | 'stickers';

const TEXT_COLORS = ['#4A4634', '#FFFFFF', '#D96500', '#1D78B8', '#16805A', '#C93B62', '#7C44B8'];
const TEXT_BGS = ['transparent', '#FFF5E6', '#FFFFFF', '#4A4634', '#FFE1B8', '#D9F2E6'];

const TemplateMiniGlyph: React.FC<{ template: MosaicTemplate; active: boolean }> = ({
  template,
  active,
}) => (
  <div className="w-10 h-10 relative rounded-[8px] overflow-hidden bg-[#DDD592] p-0.5 shrink-0">
    <div className="relative w-full h-full">
      {template.cells.map((cell, idx) => (
        <span
          key={idx}
          className="absolute rounded-[2px]"
          style={{
            left: `calc(${cell.x * 100}% + 1px)`,
            top: `calc(${cell.y * 100}% + 1px)`,
            width: `calc(${cell.w * 100}% - 2px)`,
            height: `calc(${cell.h * 100}% - 2px)`,
            backgroundColor: active ? '#EE7800' : '#8F886C',
          }}
        />
      ))}
    </div>
  </div>
);

export const MosaicStudio: React.FC<MosaicStudioProps> = ({
  project,
  photos,
  onChangeProject,
  onSaveProjectSnapshot,
  onCreateNewProject,
  onOpenExport,
  onOpenPhotoPicker,
  onEditPhoto,
  onUploadMultipleToMosaic,
  onNotify,
}) => {
  const [panel, setPanel] = useState<StudioPanel>('layout');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [slotFilter, setSlotFilter] = useState<'all' | '2' | '3' | '4' | '5+'>('all');
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Text builder draft
  const [newText, setNewText] = useState('');
  const [newTextColor, setNewTextColor] = useState('#4A4634');
  const [newTextBg, setNewTextBg] = useState('#FFF5E6');
  const [newTextFont, setNewTextFont] = useState<'rounded' | 'bold' | 'mono'>('rounded');

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const multiUploadRef = useRef<HTMLInputElement | null>(null);

  // Dragging refs (overlay or cell pan)
  const panDragRef = useRef<{
    slotIdx: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const overlayDragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const template =
    MOSAIC_TEMPLATES.find((t) => t.id === project.templateId) || MOSAIC_TEMPLATES[5];
  const ratioInfo =
    ASPECT_RATIOS.find((r) => r.id === project.aspectRatio) || ASPECT_RATIOS[0];
  const photoMap = new Map(photos.map((p) => [p.id, p]));

  useEffect(() => {
    if (selectedSlotIdx >= template.slotCount) {
      setSelectedSlotIdx(0);
    }
    setSwapSourceIdx(null);
  }, [project.id, template.slotCount]);

  const updateProject = (partial: Partial<MosaicProject>) => {
    onChangeProject({
      ...project,
      ...partial,
      updatedAt: getLocalDateISO(),
    });
  };

  const updateSlot = (idx: number, partial: Partial<MosaicSlot>) => {
    const nextSlots = [...project.slots];
    while (nextSlots.length < template.slotCount) {
      nextSlots.push(createEmptySlot(nextSlots.length));
    }
    nextSlots[idx] = { ...nextSlots[idx], ...partial, index: idx };
    updateProject({ slots: nextSlots });
  };

  const swapSlots = (idxA: number, idxB: number) => {
    if (idxA === idxB) return;
    const nextSlots = [...project.slots];
    while (nextSlots.length < template.slotCount) {
      nextSlots.push(createEmptySlot(nextSlots.length));
    }
    const a = { ...nextSlots[idxA], index: idxB };
    const b = { ...nextSlots[idxB], index: idxA };
    nextSlots[idxA] = b;
    nextSlots[idxB] = a;
    updateProject({ slots: nextSlots });
    setSelectedSlotIdx(idxB);
    setSwapSourceIdx(null);
    onNotify(`Posições #${idxA + 1} e #${idxB + 1} trocadas!`, 'success');
  };

  const shiftSlotOrder = (delta: -1 | 1) => {
    const target = (selectedSlotIdx + delta + template.slotCount) % template.slotCount;
    swapSlots(selectedSlotIdx, target);
  };

  const shuffleSlots = () => {
    const nextSlots = project.slots.slice(0, template.slotCount).map((s) => ({ ...s }));
    while (nextSlots.length < template.slotCount) {
      nextSlots.push(createEmptySlot(nextSlots.length));
    }
    for (let i = nextSlots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nextSlots[i], nextSlots[j]] = [nextSlots[j], nextSlots[i]];
    }
    const reindexed = nextSlots.map((s, idx) => ({ ...s, index: idx }));
    updateProject({ slots: reindexed });
    onNotify('Ordem das fotos embaralhada!', 'info');
  };

  const handleSelectTemplate = (tpl: MosaicTemplate) => {
    const nextSlots: MosaicSlot[] = [];
    for (let i = 0; i < tpl.slotCount; i++) {
      if (project.slots[i]) {
        nextSlots.push({ ...project.slots[i], index: i });
      } else {
        const autoPhoto = photos[i % Math.max(1, photos.length)];
        nextSlots.push(createEmptySlot(i, autoPhoto ? autoPhoto.id : null));
      }
    }
    updateProject({ templateId: tpl.id, slots: nextSlots });
    setSelectedSlotIdx(0);
    setSwapSourceIdx(null);
  };

  const handleCellClick = (idx: number) => {
    setSelectedOverlayId(null);
    if (swapSourceIdx !== null) {
      if (swapSourceIdx === idx) {
        setSwapSourceIdx(null);
      } else {
        swapSlots(swapSourceIdx, idx);
      }
      return;
    }

    const slot = project.slots[idx];
    setSelectedSlotIdx(idx);
    if (!slot?.photoId) {
      onOpenPhotoPicker(idx);
    } else {
      setPanel('position');
    }
  };

  // Pointer drag for pan inside selected cell
  const handleCellPointerDown = (e: React.PointerEvent, idx: number) => {
    if (swapSourceIdx !== null) return;
    if (idx !== selectedSlotIdx) return;
    const slot = project.slots[idx];
    if (!slot?.photoId) return;
    panDragRef.current = {
      slotIdx: idx,
      startX: e.clientX,
      startY: e.clientY,
      origX: slot.offsetX,
      origY: slot.offsetY,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (overlayDragRef.current) {
      const drag = overlayDragRef.current;
      const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
      const nx = Math.max(6, Math.min(94, drag.origX + dxPct));
      const ny = Math.max(6, Math.min(94, drag.origY + dyPct));
      updateProject({
        overlays: project.overlays.map((o) =>
          o.id === drag.id ? { ...o, x: nx, y: ny } : o
        ),
      });
      return;
    }

    if (panDragRef.current) {
      const drag = panDragRef.current;
      const dxPct = ((e.clientX - drag.startX) / (rect.width * 0.5)) * 45;
      const dyPct = ((e.clientY - drag.startY) / (rect.height * 0.5)) * 45;
      const nx = Math.max(-45, Math.min(45, Math.round(drag.origX + dxPct)));
      const ny = Math.max(-45, Math.min(45, Math.round(drag.origY + dyPct)));
      updateSlot(drag.slotIdx, { offsetX: nx, offsetY: ny });
    }
  };

  const handleCanvasPointerUp = () => {
    panDragRef.current = null;
    overlayDragRef.current = null;
  };

  const handleAddTextOverlay = () => {
    const cleaned = newText.trim();
    if (!cleaned) return;
    const item: OverlayItem = {
      id: generateId('txt'),
      type: 'text',
      x: 50,
      y: 50,
      scale: 1,
      rotation: 0,
      text: cleaned.slice(0, 40),
      textColor: newTextColor,
      bgColor: newTextBg,
      fontStyle: newTextFont,
    };
    updateProject({ overlays: [...project.overlays, item] });
    setSelectedOverlayId(item.id);
    setNewText('');
    onNotify('Texto adicionado! Arraste sobre o mosaico.', 'success');
  };

  const handleAddStickerOverlay = (stickerId: string) => {
    const item: OverlayItem = {
      id: generateId('stk'),
      type: 'sticker',
      x: 50,
      y: 50,
      scale: 1,
      rotation: 0,
      stickerId,
    };
    updateProject({ overlays: [...project.overlays, item] });
    setSelectedOverlayId(item.id);
    onNotify('Adesivo adicionado! Arraste para posicionar.', 'success');
  };

  const updateOverlay = (id: string, partial: Partial<OverlayItem>) => {
    updateProject({
      overlays: project.overlays.map((o) => (o.id === id ? { ...o, ...partial } : o)),
    });
  };

  const removeOverlay = (id: string) => {
    updateProject({
      overlays: project.overlays.filter((o) => o.id !== id),
    });
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  const activeSlot = project.slots[selectedSlotIdx] || createEmptySlot(selectedSlotIdx);
  const activeSlotPhoto = activeSlot.photoId ? photoMap.get(activeSlot.photoId) : undefined;
  const activeOverlay = project.overlays.find((o) => o.id === selectedOverlayId) || null;

  const filteredTemplates = MOSAIC_TEMPLATES.filter((t) => {
    if (slotFilter === 'all') return true;
    if (slotFilter === '2') return t.slotCount === 2;
    if (slotFilter === '3') return t.slotCount === 3;
    if (slotFilter === '4') return t.slotCount === 4;
    return t.slotCount >= 5;
  });

  const canvasBgStyle: React.CSSProperties =
    project.background.type === 'gradient' && project.background.colorB
      ? {
          background: `linear-gradient(135deg, ${project.background.colorA}, ${project.background.colorB})`,
        }
      : project.background.type === 'dots'
        ? {
            backgroundColor: project.background.colorA,
            backgroundImage: `radial-gradient(${project.background.colorB || 'rgba(148,138,76,0.32)'} 1.5px, transparent 1.5px)`,
            backgroundSize: '14px 14px',
          }
        : {
            backgroundColor: project.background.colorA || '#FFFFFF',
          };

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    await onUploadMultipleToMosaic(e.target.files);
    e.target.value = '';
  };

  return (
    <section className="pt-8 max-w-7xl mx-auto px-3 sm:px-6 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 sm:gap-6 items-start min-w-0">
        {/* LEFT COLUMN: Project Bar + Live Interactive Mosaic Canvas */}
        <div className="space-y-3.5 min-w-0">
          {/* Compact Top Project Action Bar */}
          <div className="surface-card p-2.5 sm:p-3 flex items-center gap-2 min-w-0">
            <input
              type="text"
              value={project.title}
              onChange={(e) => updateProject({ title: e.target.value })}
              aria-label="Nome do mosaico"
              placeholder="Nome do mosaico..."
              className="input-tactile flex-1 min-w-0 w-0 text-sm font-extrabold"
            />
            <input
              ref={multiUploadRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleMultiFileUpload}
            />
            <button
              type="button"
              onClick={() => multiUploadRef.current?.click()}
              aria-label="Carregar várias fotos para o mosaico"
              title="Carregar fotos"
              className="btn-cushion !p-0 w-11 h-11 shrink-0"
            >
              <Upload className="w-5 h-5 text-[#1D78B8]" />
            </button>
            <button
              type="button"
              onClick={onCreateNewProject}
              aria-label="Novo mosaico"
              title="Novo mosaico"
              className="btn-cushion !p-0 w-11 h-11 shrink-0"
            >
              <Plus className="w-5 h-5 text-[#16805A]" />
            </button>
            <button
              type="button"
              onClick={onSaveProjectSnapshot}
              aria-label="Salvar mosaico"
              title="Salvar"
              className="btn-cushion !p-0 w-11 h-11 shrink-0"
            >
              <Save className="w-5 h-5 text-[#7C44B8]" />
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              aria-label="Exportar imagem PNG ou JPG"
              title="Exportar PNG / JPG"
              className="btn-primary !px-3 shrink-0"
            >
              <Download className="w-5 h-5" />
              <span className="hidden sm:inline text-xs">Exportar</span>
            </button>
          </div>

          {/* Swap Mode Guidance Strip */}
          {swapSourceIdx !== null && (
            <div className="chip-active px-3.5 py-2.5 flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                <span className="text-xs font-extrabold truncate">
                  Toque em outra foto para trocar com a posição #{swapSourceIdx + 1}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSwapSourceIdx(null)}
                className="btn-cushion !min-h-[34px] !min-w-[34px] !px-2.5 text-xs shrink-0"
              >
                Sair
              </button>
            </div>
          )}

          {/* Live Interactive Mosaic Stage */}
          <div className="surface-card p-3 sm:p-5 flex flex-col items-center justify-center min-w-0">
            <div
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className="w-full max-w-[460px] rounded-[14px] shadow-[0_6px_18px_rgba(74,70,52,0.16)] border-2 border-[#B9B28E] relative overflow-hidden touch-none select-none"
              style={{
                aspectRatio: `${ratioInfo.w} / ${ratioInfo.h}`,
                ...canvasBgStyle,
                padding: `${project.padding}px`,
              }}
            >
              <div className="relative w-full h-full">
                {template.cells.map((cell, idx) => {
                  const slot = project.slots[idx] || createEmptySlot(idx);
                  const photo = slot.photoId ? photoMap.get(slot.photoId) : undefined;
                  const isSelected = selectedSlotIdx === idx && !selectedOverlayId;
                  const isSwapSource = swapSourceIdx === idx;
                  const isDragOver = dragOverIdx === idx;

                  const halfGap = project.gap / 2;
                  const leftInset = cell.x > 0.001 ? halfGap : 0;
                  const rightInset = cell.x + cell.w < 0.999 ? halfGap : 0;
                  const topInset = cell.y > 0.001 ? halfGap : 0;
                  const bottomInset = cell.y + cell.h < 0.999 ? halfGap : 0;

                  const totalRotation =
                    (photo?.edits.rotation || 0) + (slot.rotation || 0);
                  const totalFlipH =
                    Boolean(photo?.edits.flipH) !== Boolean(slot.flipH);
                  const totalFlipV =
                    Boolean(photo?.edits.flipV) !== Boolean(slot.flipV);
                  const totalZoom = Math.max(
                    1,
                    (photo?.edits.cropZoom || 1) * (slot.zoom || 1)
                  );

                  return (
                    <div
                      key={idx}
                      draggable={Boolean(photo)}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', String(idx));
                        setSelectedSlotIdx(idx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIdx(idx);
                      }}
                      onDragLeave={() => setDragOverIdx(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverIdx(null);
                        const fromStr = e.dataTransfer.getData('text/plain');
                        const fromIdx = Number(fromStr);
                        if (!Number.isNaN(fromIdx) && fromIdx !== idx) {
                          swapSlots(fromIdx, idx);
                        }
                      }}
                      onClick={() => handleCellClick(idx)}
                      onPointerDown={(e) => handleCellPointerDown(e, idx)}
                      className="absolute overflow-hidden cursor-pointer transition-shadow"
                      style={{
                        left: `calc(${cell.x * 100}% + ${leftInset}px)`,
                        top: `calc(${cell.y * 100}% + ${topInset}px)`,
                        width: `calc(${cell.w * 100}% - ${leftInset + rightInset}px)`,
                        height: `calc(${cell.h * 100}% - ${topInset + bottomInset}px)`,
                        borderRadius: `${project.radius}px`,
                        boxShadow: isSwapSource
                          ? 'inset 0 0 0 3px #FF9933, 0 0 0 2px #D96500'
                          : isDragOver
                            ? 'inset 0 0 0 3px #16805A'
                            : isSelected
                              ? 'inset 0 0 0 3px #EE7800'
                              : 'inset 0 0 0 1px rgba(74,70,52,0.12)',
                      }}
                    >
                      {photo ? (
                        <img
                          src={photo.src}
                          alt={photo.name}
                          draggable={false}
                          className="w-full h-full object-cover pointer-events-none select-none"
                          style={{
                            filter: buildCssFilter(photo.edits),
                            transform: `translate(${slot.offsetX}%, ${slot.offsetY}%) scale(${totalZoom}) rotate(${totalRotation}deg) scaleX(${totalFlipH ? -1 : 1}) scaleY(${totalFlipV ? -1 : 1})`,
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-[#DDD592]/90 flex flex-col items-center justify-center gap-1 text-[#6C664C]">
                          <ImagePlus className="w-6 h-6" />
                          <span className="font-mono-num text-[11px] font-bold">
                            #{idx + 1}
                          </span>
                        </div>
                      )}

                      {/* Slot Order Index Badge */}
                      <span
                        className="absolute top-1.5 left-1.5 w-6 h-6 rounded-[8px] font-mono-num text-[11px] font-extrabold flex items-center justify-center pointer-events-none shadow-xs"
                        style={{
                          backgroundColor: isSwapSource
                            ? '#D96500'
                            : isSelected
                              ? '#EE7800'
                              : 'rgba(74, 70, 52, 0.72)',
                          color: '#FFFFFF',
                        }}
                      >
                        {idx + 1}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Draggable Text & Sticker Overlays */}
              {project.overlays.map((ov) => {
                const isSelected = selectedOverlayId === ov.id;
                return (
                  <div
                    key={ov.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOverlayId(ov.id);
                      setPanel(ov.type === 'text' ? 'text' : 'stickers');
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedOverlayId(ov.id);
                      overlayDragRef.current = {
                        id: ov.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: ov.x,
                        origY: ov.y,
                      };
                    }}
                    className="absolute cursor-grab active:cursor-grabbing select-none"
                    style={{
                      left: `${ov.x}%`,
                      top: `${ov.y}%`,
                      transform: `translate(-50%, -50%) scale(${ov.scale}) rotate(${ov.rotation}deg)`,
                      zIndex: isSelected ? 25 : 15,
                    }}
                  >
                    <div
                      className={`rounded-[10px] transition-shadow ${
                        isSelected ? 'ring-2 ring-[#EE7800] ring-offset-2' : ''
                      }`}
                    >
                      {ov.type === 'sticker' ? (
                        <StickerSvg stickerId={ov.stickerId || 'heart'} size={54} />
                      ) : (
                        <span
                          className="inline-block px-3 py-1 rounded-[10px] whitespace-nowrap font-bold text-base sm:text-lg"
                          style={{
                            color: ov.textColor || '#4A4634',
                            backgroundColor:
                              ov.bgColor && ov.bgColor !== 'transparent'
                                ? ov.bgColor
                                : 'transparent',
                            fontFamily:
                              ov.fontStyle === 'mono'
                                ? '"JetBrains Mono", monospace'
                                : '"M PLUS Rounded 1c", sans-serif',
                            fontWeight: ov.fontStyle === 'bold' ? 800 : 700,
                            border:
                              ov.bgColor && ov.bgColor !== 'transparent'
                                ? '1.5px solid rgba(74,70,52,0.22)'
                                : 'none',
                            textShadow:
                              !ov.bgColor || ov.bgColor === 'transparent'
                                ? '0 2px 6px rgba(0,0,0,0.45)'
                                : 'none',
                          }}
                        >
                          {ov.text}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact Quick Position Action Bar directly under Canvas */}
            <div className="mt-3 w-full max-w-[460px] flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => shiftSlotOrder(-1)}
                  aria-label="Mover foto para posição anterior"
                  title="Mover ordem para trás"
                  className="btn-cushion !p-0 w-11 h-11 shrink-0"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSwapSourceIdx(
                      swapSourceIdx === selectedSlotIdx ? null : selectedSlotIdx
                    )
                  }
                  aria-label="Trocar posição com outra célula"
                  title="Trocar posição"
                  className={`min-h-[44px] px-3 rounded-[14px] flex items-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                    swapSourceIdx !== null ? 'chip-active' : 'btn-cushion'
                  }`}
                >
                  <ArrowLeftRight className="w-4 h-4 text-[#D96500] shrink-0" />
                  <span className="font-mono-num">#{selectedSlotIdx + 1}</span>
                </button>
                <button
                  type="button"
                  onClick={() => shiftSlotOrder(1)}
                  aria-label="Mover foto para próxima posição"
                  title="Mover ordem para frente"
                  className="btn-cushion !p-0 w-11 h-11 shrink-0"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={shuffleSlots}
                  aria-label="Embaralhar ordem das fotos"
                  title="Embaralhar ordem"
                  className="btn-cushion !p-0 w-11 h-11"
                >
                  <Shuffle className="w-4 h-4 text-[#7C44B8]" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPhotoPicker(selectedSlotIdx)}
                  aria-label="Trocar foto desta célula"
                  title="Escolher foto"
                  className="btn-cushion !p-0 w-11 h-11"
                >
                  <ImagePlus className="w-5 h-5 text-[#1D78B8]" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Icon-First Tool Dock */}
        <div className="surface-card p-3.5 sm:p-4 space-y-4 min-w-0">
          {/* 5 Compact Icon Panel Tabs */}
          <div className="grid grid-cols-5 gap-1.5 min-w-0">
            {(
              [
                { id: 'layout', label: 'Grade', color: '#D96500', icon: LayoutGrid },
                { id: 'position', label: 'Ordem', color: '#1D78B8', icon: Move },
                { id: 'frame', label: 'Borda', color: '#16805A', icon: Frame },
                { id: 'text', label: 'Texto', color: '#C93B62', icon: Type },
                { id: 'stickers', label: 'Selo', color: '#7C44B8', icon: Sparkles },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = panel === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPanel(t.id)}
                  aria-label={t.label}
                  title={t.label}
                  className={`min-h-[50px] px-1 rounded-[12px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform active:translate-y-[1px] ${
                    active ? 'chip-active' : 'btn-cushion !px-1'
                  }`}
                >
                  <Icon
                    className="w-5 h-5 shrink-0"
                    style={{ color: active ? '#D96500' : t.color }}
                  />
                  <span className="text-[10px] font-extrabold leading-none">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="divider-dotted" />

          {/* PANEL 1: Templates & Aspect Ratio */}
          {panel === 'layout' && (
            <div className="space-y-4 min-w-0">
              {/* Slot count filter */}
              <div className="grid grid-cols-5 gap-1.5 min-w-0">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: '2', label: '2' },
                    { id: '3', label: '3' },
                    { id: '4', label: '4' },
                    { id: '5+', label: '5–9' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSlotFilter(f.id)}
                    className={`min-h-[44px] font-mono-num text-xs font-bold cursor-pointer ${
                      slotFilter === f.id ? 'chip-active' : 'chip-idle'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Templates Grid */}
              <div className="grid grid-cols-3 gap-2 min-w-0">
                {filteredTemplates.map((tpl) => {
                  const active = tpl.id === project.templateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`p-2 rounded-[14px] flex flex-col items-center gap-1.5 cursor-pointer min-w-0 ${
                        active ? 'chip-active' : 'chip-idle'
                      }`}
                    >
                      <TemplateMiniGlyph template={tpl} active={active} />
                      <span className="text-[11px] font-bold truncate w-full text-center">
                        {tpl.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="divider-dotted" />

              {/* Aspect Ratio Selector */}
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#6C664C] mb-2">
                  Proporção do Mosaico
                </p>
                <div className="grid grid-cols-5 gap-1.5 min-w-0">
                  {ASPECT_RATIOS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => updateProject({ aspectRatio: r.id as AspectRatioId })}
                      className={`min-h-[44px] flex flex-col items-center justify-center cursor-pointer ${
                        project.aspectRatio === r.id ? 'chip-active' : 'chip-idle'
                      }`}
                    >
                      <span className="font-mono-num text-xs font-bold leading-none">
                        {r.label}
                      </span>
                      <span className="text-[10px] font-bold opacity-75 mt-0.5 leading-none">
                        {r.sublabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PANEL 2: Slot Order, Position, Zoom, Rotate & Flip */}
          {panel === 'position' && (
            <div className="space-y-3.5 min-w-0">
              {/* Slot Quick Selector Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-w-0">
                {template.cells.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSlotIdx(idx)}
                    className={`min-w-[44px] min-h-[44px] font-mono-num text-xs font-extrabold shrink-0 cursor-pointer ${
                      selectedSlotIdx === idx ? 'chip-active' : 'chip-idle'
                    }`}
                  >
                    #{idx + 1}
                  </button>
                ))}
              </div>

              {/* Transform Icon Actions */}
              <div className="grid grid-cols-4 gap-2 min-w-0">
                <button
                  type="button"
                  disabled={!activeSlotPhoto}
                  onClick={() =>
                    updateSlot(selectedSlotIdx, {
                      rotation: (activeSlot.rotation + 90) % 360,
                    })
                  }
                  aria-label="Girar foto 90 graus"
                  title="Girar 90°"
                  className="btn-cushion !p-0"
                >
                  <RotateCw className="w-5 h-5 text-[#1D78B8]" />
                </button>
                <button
                  type="button"
                  disabled={!activeSlotPhoto}
                  onClick={() =>
                    updateSlot(selectedSlotIdx, { flipH: !activeSlot.flipH })
                  }
                  aria-label="Espelhar horizontal"
                  title="Espelhar H"
                  className={`min-h-[44px] flex items-center justify-center cursor-pointer ${
                    activeSlot.flipH ? 'chip-active' : 'btn-cushion !p-0'
                  }`}
                >
                  <FlipHorizontal2 className="w-5 h-5 text-[#16805A]" />
                </button>
                <button
                  type="button"
                  disabled={!activeSlotPhoto}
                  onClick={() =>
                    updateSlot(selectedSlotIdx, { flipV: !activeSlot.flipV })
                  }
                  aria-label="Espelhar vertical"
                  title="Espelhar V"
                  className={`min-h-[44px] flex items-center justify-center cursor-pointer ${
                    activeSlot.flipV ? 'chip-active' : 'btn-cushion !p-0'
                  }`}
                >
                  <FlipVertical2 className="w-5 h-5 text-[#C93B62]" />
                </button>
                <button
                  type="button"
                  disabled={!activeSlotPhoto}
                  onClick={() =>
                    updateSlot(selectedSlotIdx, {
                      photoId: null,
                      zoom: 1,
                      offsetX: 0,
                      offsetY: 0,
                      rotation: 0,
                      flipH: false,
                      flipV: false,
                    })
                  }
                  aria-label="Limpar célula"
                  title="Limpar célula"
                  className="btn-cushion !p-0"
                >
                  <Trash2 className="w-5 h-5 text-[#C93B62]" />
                </button>
              </div>

              {/* Zoom Stepper */}
              <div className="surface-inset p-3 space-y-2 min-w-0">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>Zoom na célula #{selectedSlotIdx + 1}</span>
                  <span className="font-mono-num text-[#9A3412]">
                    {Math.round(activeSlot.zoom * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    disabled={!activeSlotPhoto}
                    aria-label="Diminuir zoom"
                    onClick={() =>
                      updateSlot(selectedSlotIdx, {
                        zoom: Math.max(1, Number((activeSlot.zoom - 0.1).toFixed(2))),
                      })
                    }
                    className="btn-cushion !p-0 w-11 h-11 shrink-0"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={2.6}
                    step={0.05}
                    disabled={!activeSlotPhoto}
                    value={activeSlot.zoom}
                    onChange={(e) =>
                      updateSlot(selectedSlotIdx, { zoom: Number(e.target.value) })
                    }
                    className="flex-1 min-w-0 w-0 slider-tactile"
                  />
                  <button
                    type="button"
                    disabled={!activeSlotPhoto}
                    aria-label="Aumentar zoom"
                    onClick={() =>
                      updateSlot(selectedSlotIdx, {
                        zoom: Math.min(2.6, Number((activeSlot.zoom + 0.1).toFixed(2))),
                      })
                    }
                    className="btn-cushion !p-0 w-11 h-11 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] font-bold text-[#6C664C]">
                  Arraste a foto no mosaico para enquadrar ou toque em Trocar para mudar de lugar.
                </p>
              </div>

              {/* Open in Photo Editor / Replace Photo */}
              <div className="grid grid-cols-2 gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => onOpenPhotoPicker(selectedSlotIdx)}
                  className="btn-cushion text-xs"
                >
                  <ImagePlus className="w-4 h-4 text-[#1D78B8]" />
                  <span>Trocar Foto</span>
                </button>
                <button
                  type="button"
                  disabled={!activeSlotPhoto}
                  onClick={() => {
                    if (activeSlotPhoto) onEditPhoto(activeSlotPhoto.id);
                  }}
                  className="btn-primary text-xs"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Editar Foto</span>
                </button>
              </div>
            </div>
          )}

          {/* PANEL 3: Borders, Spacing & Background */}
          {panel === 'frame' && (
            <div className="space-y-3 min-w-0">
              {(
                [
                  { key: 'gap', label: 'Espaçamento', min: 0, max: 28 },
                  { key: 'padding', label: 'Margem Externa', min: 0, max: 32 },
                  { key: 'radius', label: 'Arredondamento', min: 0, max: 32 },
                ] as const
              ).map((item) => {
                const val = project[item.key];
                return (
                  <div key={item.key} className="surface-inset p-3 space-y-2 min-w-0">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>{item.label}</span>
                      <span className="font-mono-num text-[#9A3412]">{val}px</span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        aria-label={`Diminuir ${item.label}`}
                        onClick={() =>
                          updateProject({ [item.key]: Math.max(item.min, val - 2) })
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
                          updateProject({ [item.key]: Number(e.target.value) })
                        }
                        className="flex-1 min-w-0 w-0 slider-tactile"
                      />
                      <button
                        type="button"
                        aria-label={`Aumentar ${item.label}`}
                        onClick={() =>
                          updateProject({ [item.key]: Math.min(item.max, val + 2) })
                        }
                        className="btn-cushion !p-0 w-11 h-11 shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="divider-dotted" />

              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#6C664C] mb-2">
                  Fundo do Mosaico
                </p>
                <div className="grid grid-cols-5 gap-2 min-w-0">
                  {BACKGROUND_PRESETS.map((preset) => {
                    const isSelected =
                      project.background.type === preset.bg.type &&
                      project.background.colorA === preset.bg.colorA;
                    const bgCss =
                      preset.bg.type === 'gradient' && preset.bg.colorB
                        ? `linear-gradient(135deg, ${preset.bg.colorA}, ${preset.bg.colorB})`
                        : preset.bg.colorA;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.name}
                        aria-label={`Fundo ${preset.name}`}
                        onClick={() => updateProject({ background: { ...preset.bg } })}
                        className={`min-h-[44px] rounded-[12px] border-2 cursor-pointer transition-transform active:scale-95 ${
                          isSelected
                            ? 'border-[#D96500] ring-2 ring-[#EE7800]/35'
                            : 'border-[#B9B28E]'
                        }`}
                        style={{ background: bgCss }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PANEL 4: Text Overlays */}
          {panel === 'text' && (
            <div className="space-y-3.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="text"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddTextOverlay();
                  }}
                  placeholder="Digite uma legenda..."
                  className="input-tactile flex-1 min-w-0 w-0 text-sm font-bold"
                />
                <button
                  type="button"
                  disabled={!newText.trim()}
                  onClick={handleAddTextOverlay}
                  aria-label="Adicionar texto"
                  className="btn-primary !p-0 w-11 h-11 shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* Font & Color Choices */}
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'rounded', label: 'Redonda' },
                    { id: 'bold', label: 'Forte' },
                    { id: 'mono', label: 'Mono' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setNewTextFont(f.id);
                      if (activeOverlay?.type === 'text') {
                        updateOverlay(activeOverlay.id, { fontStyle: f.id });
                      }
                    }}
                    className={`min-h-[44px] text-xs font-extrabold cursor-pointer ${
                      (activeOverlay?.type === 'text'
                        ? activeOverlay.fontStyle
                        : newTextFont) === f.id
                        ? 'chip-active'
                        : 'chip-idle'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#6C664C]">Cor do texto</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Cor ${c}`}
                      onClick={() => {
                        setNewTextColor(c);
                        if (activeOverlay?.type === 'text') {
                          updateOverlay(activeOverlay.id, { textColor: c });
                        }
                      }}
                      className={`w-10 h-10 rounded-[10px] border-2 cursor-pointer ${
                        (activeOverlay?.type === 'text'
                          ? activeOverlay.textColor
                          : newTextColor) === c
                          ? 'border-[#D96500] scale-105'
                          : 'border-[#B9B28E]'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#6C664C]">Fundo da etiqueta</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {TEXT_BGS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Fundo ${c}`}
                      onClick={() => {
                        setNewTextBg(c);
                        if (activeOverlay?.type === 'text') {
                          updateOverlay(activeOverlay.id, { bgColor: c });
                        }
                      }}
                      className={`w-10 h-10 rounded-[10px] border-2 cursor-pointer text-[10px] font-bold flex items-center justify-center ${
                        (activeOverlay?.type === 'text'
                          ? activeOverlay.bgColor
                          : newTextBg) === c
                          ? 'border-[#D96500] scale-105'
                          : 'border-[#B9B28E]'
                      }`}
                      style={{
                        backgroundColor: c === 'transparent' ? '#EFE7A3' : c,
                      }}
                    >
                      {c === 'transparent' ? 'Sem' : ''}
                    </button>
                  ))}
                </div>
              </div>

              {activeOverlay && activeOverlay.type === 'text' && (
                <div className="surface-inset p-3 space-y-2.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold truncate">
                      Editando: "{activeOverlay.text}"
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOverlay(activeOverlay.id)}
                      aria-label="Remover texto"
                      className="btn-cushion !p-0 w-10 h-10 shrink-0"
                    >
                      <Trash2 className="w-4 h-4 text-[#C93B62]" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold w-14 shrink-0">Tamanho</span>
                    <input
                      type="range"
                      min={0.6}
                      max={2.2}
                      step={0.05}
                      value={activeOverlay.scale}
                      onChange={(e) =>
                        updateOverlay(activeOverlay.id, {
                          scale: Number(e.target.value),
                        })
                      }
                      className="flex-1 min-w-0 w-0 slider-tactile"
                    />
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold w-14 shrink-0">Giro</span>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={activeOverlay.rotation}
                      onChange={(e) =>
                        updateOverlay(activeOverlay.id, {
                          rotation: Number(e.target.value),
                        })
                      }
                      className="flex-1 min-w-0 w-0 slider-tactile"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PANEL 5: Decorative Vector Stickers */}
          {panel === 'stickers' && (
            <div className="space-y-3.5 min-w-0">
              <div className="grid grid-cols-4 gap-2 min-w-0">
                {STICKER_CATALOG.map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => handleAddStickerOverlay(stk.id)}
                    aria-label={`Adicionar adesivo ${stk.label}`}
                    title={stk.label}
                    className="chip-idle p-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:scale-95"
                  >
                    <StickerSvg stickerId={stk.id} size={38} />
                    <span className="text-[10px] font-bold truncate w-full text-center">
                      {stk.label}
                    </span>
                  </button>
                ))}
              </div>

              {activeOverlay && activeOverlay.type === 'sticker' && (
                <div className="surface-inset p-3 space-y-2.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">Adesivo selecionado</span>
                    <button
                      type="button"
                      onClick={() => removeOverlay(activeOverlay.id)}
                      aria-label="Remover adesivo"
                      className="btn-cushion !p-0 w-10 h-10 shrink-0"
                    >
                      <Trash2 className="w-4 h-4 text-[#C93B62]" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold w-14 shrink-0">Escala</span>
                    <input
                      type="range"
                      min={0.5}
                      max={2.4}
                      step={0.05}
                      value={activeOverlay.scale}
                      onChange={(e) =>
                        updateOverlay(activeOverlay.id, {
                          scale: Number(e.target.value),
                        })
                      }
                      className="flex-1 min-w-0 w-0 slider-tactile"
                    />
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold w-14 shrink-0">Giro</span>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      step={1}
                      value={activeOverlay.rotation}
                      onChange={(e) =>
                        updateOverlay(activeOverlay.id, {
                          rotation: Number(e.target.value),
                        })
                      }
                      className="flex-1 min-w-0 w-0 slider-tactile"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
