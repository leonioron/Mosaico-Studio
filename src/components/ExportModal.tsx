import React, { useEffect, useState } from 'react';
import { Download, Loader2, Share2, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { ASPECT_RATIOS } from '../data/catalog';
import type { AppSettings, AspectRatioId, MosaicProject, PhotoAsset } from '../types';
import { renderMosaicToDataUrl } from '../utils/canvasEngine';
import { exportImageDataUrl } from '../utils/exportHelper';
import { getLocalFileStamp } from '../utils/format';

interface ExportModalProps {
  open: boolean;
  project: MosaicProject | null;
  photos: PhotoAsset[];
  settings: AppSettings;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const RESOLUTIONS: { value: 1080 | 1600 | 2160; label: string }[] = [
  { value: 1080, label: 'HD' },
  { value: 1600, label: 'FHD' },
  { value: 2160, label: '2K' },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  photos,
  settings,
  onClose,
  onSuccess,
  onError,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg'>(settings.defaultFormat);
  const [resolution, setResolution] = useState<1080 | 1600 | 2160>(
    settings.defaultResolution
  );
  const [quality, setQuality] = useState<number>(Math.round(settings.defaultQuality * 100));
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>(
    project?.aspectRatio || '1:1'
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!open || !project) return;
    setFormat(settings.defaultFormat);
    setResolution(settings.defaultResolution);
    setQuality(Math.round(settings.defaultQuality * 100));
    setAspectRatio(project.aspectRatio);
  }, [open, project, settings]);

  useEffect(() => {
    if (!open || !project) return;
    let active = true;
    renderMosaicToDataUrl(project, photos, {
      format: 'jpeg',
      quality: 0.8,
      resolution: 1080,
      aspectRatio,
    })
      .then((url) => {
        if (active) setPreviewUrl(url);
      })
      .catch(() => {
        if (active) setPreviewUrl(null);
      });
    return () => {
      active = false;
    };
  }, [open, project, photos, aspectRatio]);

  if (!open || !project) return null;

  const ratioObj =
    ASPECT_RATIOS.find((r) => r.id === aspectRatio) || ASPECT_RATIOS[0];
  const outW =
    ratioObj.w >= ratioObj.h
      ? resolution
      : Math.round((resolution * ratioObj.w) / ratioObj.h);
  const outH =
    ratioObj.h >= ratioObj.w
      ? resolution
      : Math.round((resolution * ratioObj.h) / ratioObj.w);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await renderMosaicToDataUrl(project, photos, {
        format,
        quality: quality / 100,
        resolution,
        aspectRatio,
      });
      const ext = format === 'png' ? 'png' : 'jpg';
      const safeName = project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'mosaico';
      const filename = `${safeName}-${getLocalFileStamp()}.${ext}`;
      const mode = await exportImageDataUrl(dataUrl, filename, project.title);
      onSuccess(
        mode === 'native'
          ? `Mosaico compartilhado (${outW}×${outH} ${ext.toUpperCase()})`
          : `Imagem salva (${outW}×${outH} ${ext.toUpperCase()})`
      );
      onClose();
    } catch {
      onError('Não foi possível gerar a imagem do mosaico.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 pt-safe-top pb-safe-bottom bg-[#4A4634]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="surface-card w-full max-w-md max-h-[90vh] min-w-0 flex flex-col overflow-hidden">
        <div className="p-4 flex items-center justify-between gap-3 border-b-2 border-dotted border-[#BDB377] min-w-0">
          <div className="min-w-0">
            <h3
              id="export-modal-title"
              className="font-extrabold text-base text-[#4A4634] truncate"
            >
              Exportar Mosaico
            </h3>
            <p className="text-xs font-bold text-[#6C664C] font-mono-num">
              {outW} × {outH} px · {format.toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="btn-cushion !p-0 w-11 h-11 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4 min-w-0">
          {/* Live Rendered Preview */}
          <div className="surface-inset p-3 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Prévia do mosaico final"
                className="max-h-48 w-auto rounded-[10px] shadow-sm border border-[#B9B28E]"
              />
            ) : (
              <div className="h-36 flex items-center justify-center text-xs font-bold text-[#6C664C]">
                Renderizando prévia...
              </div>
            )}
          </div>

          {/* Aspect Ratio */}
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#6C664C] mb-2">
              Proporção para redes sociais
            </p>
            <div className="grid grid-cols-5 gap-1.5 min-w-0">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAspectRatio(r.id)}
                  className={`min-h-[44px] px-1 flex flex-col items-center justify-center cursor-pointer ${
                    aspectRatio === r.id ? 'chip-active' : 'chip-idle'
                  }`}
                >
                  <span className="font-mono-num text-xs font-bold leading-none">
                    {r.label}
                  </span>
                  <span className="text-[10px] font-bold opacity-80 mt-0.5 leading-none">
                    {r.sublabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Format + Resolution */}
          <div className="grid grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#6C664C] mb-2">Formato</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['png', 'jpeg'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`min-h-[44px] font-mono-num text-xs font-bold cursor-pointer ${
                      format === fmt ? 'chip-active' : 'chip-idle'
                    }`}
                  >
                    {fmt === 'png' ? 'PNG' : 'JPG'}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#6C664C] mb-2">Resolução</p>
              <div className="grid grid-cols-3 gap-1">
                {RESOLUTIONS.map((res) => (
                  <button
                    key={res.value}
                    type="button"
                    onClick={() => setResolution(res.value)}
                    className={`min-h-[44px] font-mono-num text-xs font-bold cursor-pointer ${
                      resolution === res.value ? 'chip-active' : 'chip-idle'
                    }`}
                  >
                    {res.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* JPG Quality */}
          {format === 'jpeg' && (
            <div className="surface-inset p-3 min-w-0">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span>Qualidade JPG</span>
                <span className="font-mono-num text-[#9A3412]">{quality}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={100}
                step={2}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full slider-tactile"
              />
            </div>
          )}
        </div>

        <div className="p-4 border-t-2 border-dotted border-[#BDB377] flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="btn-primary w-full text-sm"
          >
            {isExporting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : Capacitor.isNativePlatform() ? (
              <Share2 className="w-5 h-5" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            <span>
              {isExporting
                ? 'Renderizando...'
                : Capacitor.isNativePlatform()
                  ? 'Salvar / Compartilhar'
                  : `Baixar ${format.toUpperCase()}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
