import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Upload, X } from 'lucide-react';
import type { PhotoAsset } from '../types';
import { buildCssFilter } from '../utils/canvasEngine';
import { InfiniteScrollSentinel } from './InfiniteScrollSentinel';

interface PhotoPickerModalProps {
  open: boolean;
  photos: PhotoAsset[];
  currentPhotoId: string | null;
  slotIndex: number | null;
  onSelect: (photoId: string) => void;
  onUploadFiles: (files: FileList) => Promise<PhotoAsset[]>;
  onClose: () => void;
}

const PAGE_SIZE = 5;

export const PhotoPickerModal: React.FC<PhotoPickerModalProps> = ({
  open,
  photos,
  currentPhotoId,
  slotIndex,
  onSelect,
  onUploadFiles,
  onClose,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setVisibleCount(PAGE_SIZE);
      setIsLoadingMore(false);
    }
  }, [open]);

  if (!open) return null;

  const visiblePhotos = photos.slice(0, visibleCount);
  const hasMore = visibleCount < photos.length;

  const handleLoadMore = () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, photos.length));
      setIsLoadingMore(false);
    }, 340);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    try {
      const added = await onUploadFiles(e.target.files);
      if (added.length > 0) {
        onSelect(added[0].id);
        onClose();
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 pt-safe-top pb-safe-bottom bg-[#4A4634]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-picker-title"
    >
      <div className="surface-card w-full max-w-lg max-h-[85vh] min-w-0 flex flex-col overflow-hidden">
        <div className="p-4 flex items-center justify-between gap-3 border-b-2 border-dotted border-[#BDB377] min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[10px] bg-[#E8F4FD] text-[#1D78B8] flex items-center justify-center shrink-0">
              <ImagePlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="photo-picker-title"
                className="font-extrabold text-base text-[#4A4634] truncate"
              >
                Escolher Foto
              </h3>
              {slotIndex !== null && (
                <p className="text-xs font-bold text-[#6C664C] font-mono-num">
                  Posição #{slotIndex + 1}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Importar foto do dispositivo"
              title="Importar foto"
              className="btn-primary !px-3 text-xs shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">{uploading ? 'Lendo...' : 'Nova'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="btn-cushion !p-0 w-11 h-11 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1 min-w-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 min-w-0">
            {visiblePhotos.map((photo) => {
              const selected = photo.id === currentPhotoId;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => {
                    onSelect(photo.id);
                    onClose();
                  }}
                  className={`group relative rounded-[14px] overflow-hidden border-2 text-left transition-transform active:scale-[0.97] min-w-0 cursor-pointer ${
                    selected
                      ? 'border-[#D96500] ring-2 ring-[#EE7800]/30'
                      : 'border-[#B9B28E]'
                  }`}
                >
                  <div className="aspect-square w-full bg-[#DDD592] overflow-hidden">
                    <img
                      src={photo.thumbnail}
                      alt={photo.name}
                      className="w-full h-full object-cover"
                      style={{ filter: buildCssFilter(photo.edits) }}
                    />
                  </div>
                  <div className="px-2.5 py-2 bg-[#FAF8F0] border-t border-[#D8D1B5]">
                    <p className="text-xs font-bold text-[#4A4634] truncate">
                      {photo.name}
                    </p>
                  </div>
                  {selected && (
                    <span className="absolute top-2 right-2 w-7 h-7 rounded-[10px] bg-[#EE7800] text-white flex items-center justify-center shadow">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <InfiniteScrollSentinel
            hasMore={hasMore}
            isLoading={isLoadingMore}
            onLoadMore={handleLoadMore}
            visibleCount={visiblePhotos.length}
            totalCount={photos.length}
          />
        </div>
      </div>
    </div>
  );
};
