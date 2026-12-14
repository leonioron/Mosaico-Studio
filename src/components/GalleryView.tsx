import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FolderOpen,
  Images,
  LayoutGrid,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { MOSAIC_TEMPLATES } from '../data/catalog';
import type { MosaicProject, PhotoAsset } from '../types';
import { buildCssFilter } from '../utils/canvasEngine';
import { formatLocalDateBR } from '../utils/format';
import { InfiniteScrollSentinel } from './InfiniteScrollSentinel';

interface GalleryViewProps {
  photos: PhotoAsset[];
  projects: MosaicProject[];
  activeProjectId: string;
  onUploadFiles: (files: FileList) => Promise<PhotoAsset[]>;
  onEditPhoto: (photoId: string) => void;
  onUsePhotoInMosaic: (photoId: string) => void;
  onRequestDeletePhoto: (photo: PhotoAsset) => void;
  onOpenProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onExportProject: (project: MosaicProject) => void;
  onCreateNewProject: () => void;
  onRequestDeleteProject: (project: MosaicProject) => void;
}

const PAGE_SIZE = 5;

const MiniMosaicThumb: React.FC<{
  project: MosaicProject;
  photoMap: Map<string, PhotoAsset>;
}> = ({ project, photoMap }) => {
  const tpl =
    MOSAIC_TEMPLATES.find((t) => t.id === project.templateId) || MOSAIC_TEMPLATES[5];
  const bgStyle: React.CSSProperties =
    project.background.type === 'gradient' && project.background.colorB
      ? {
          background: `linear-gradient(135deg, ${project.background.colorA}, ${project.background.colorB})`,
        }
      : { backgroundColor: project.background.colorA || '#FFFFFF' };

  return (
    <div
      className="w-20 h-20 rounded-[12px] border-2 border-[#B9B28E] overflow-hidden relative shrink-0 p-1"
      style={bgStyle}
    >
      <div className="relative w-full h-full">
        {tpl.cells.map((cell, idx) => {
          const slot = project.slots[idx];
          const photo = slot?.photoId ? photoMap.get(slot.photoId) : undefined;
          return (
            <div
              key={idx}
              className="absolute overflow-hidden rounded-[4px] bg-[#DDD592]"
              style={{
                left: `calc(${cell.x * 100}% + 1px)`,
                top: `calc(${cell.y * 100}% + 1px)`,
                width: `calc(${cell.w * 100}% - 2px)`,
                height: `calc(${cell.h * 100}% - 2px)`,
              }}
            >
              {photo && (
                <img
                  src={photo.thumbnail}
                  alt={photo.name}
                  className="w-full h-full object-cover"
                  style={{ filter: buildCssFilter(photo.edits) }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const GalleryView: React.FC<GalleryViewProps> = ({
  photos,
  projects,
  activeProjectId,
  onUploadFiles,
  onEditPhoto,
  onUsePhotoInMosaic,
  onRequestDeletePhoto,
  onOpenProject,
  onDuplicateProject,
  onExportProject,
  onCreateNewProject,
  onRequestDeleteProject,
}) => {
  const [section, setSection] = useState<'photos' | 'projects'>('photos');
  const [visiblePhotosCount, setVisiblePhotosCount] = useState(PAGE_SIZE);
  const [visibleProjectsCount, setVisibleProjectsCount] = useState(PAGE_SIZE);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setVisiblePhotosCount(PAGE_SIZE);
    setVisibleProjectsCount(PAGE_SIZE);
  }, [section]);

  const photoMap = new Map(photos.map((p) => [p.id, p]));
  const visiblePhotos = photos.slice(0, visiblePhotosCount);
  const visibleProjects = projects.slice(0, visibleProjectsCount);

  const loadMorePhotos = () => {
    if (loadingPhotos || visiblePhotosCount >= photos.length) return;
    setLoadingPhotos(true);
    setTimeout(() => {
      setVisiblePhotosCount((prev) => Math.min(prev + PAGE_SIZE, photos.length));
      setLoadingPhotos(false);
    }, 360);
  };

  const loadMoreProjects = () => {
    if (loadingProjects || visibleProjectsCount >= projects.length) return;
    setLoadingProjects(true);
    setTimeout(() => {
      setVisibleProjectsCount((prev) => Math.min(prev + PAGE_SIZE, projects.length));
      setLoadingProjects(false);
    }, 360);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    try {
      await onUploadFiles(e.target.files);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <section className="pt-8 max-w-5xl mx-auto px-3 sm:px-6 space-y-4 min-w-0">
      {/* Top Switcher + Quick Action */}
      <div className="surface-card p-3 flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setSection('photos')}
            className={`flex-1 sm:flex-none min-h-[44px] px-3.5 rounded-[12px] flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap ${
              section === 'photos' ? 'chip-active' : 'btn-cushion'
            }`}
          >
            <Images className="w-4 h-4 text-[#16805A] shrink-0" />
            <span>Fotos</span>
            <span className="font-mono-num opacity-80">{photos.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('projects')}
            className={`flex-1 sm:flex-none min-h-[44px] px-3.5 rounded-[12px] flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap ${
              section === 'projects' ? 'chip-active' : 'btn-cushion'
            }`}
          >
            <LayoutGrid className="w-4 h-4 text-[#D96500] shrink-0" />
            <span>Mosaicos</span>
            <span className="font-mono-num opacity-80">{projects.length}</span>
          </button>
        </div>

        {section === 'photos' ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleUpload}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Importar fotos do dispositivo"
              title="Importar fotos"
              className="btn-primary !px-3.5 text-xs shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Lendo...' : 'Importar'}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onCreateNewProject}
            aria-label="Criar novo mosaico"
            title="Novo mosaico"
            className="btn-primary !px-3.5 text-xs shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Novo</span>
          </button>
        )}
      </div>

      {/* Photos List (5 items + infinite scroll) */}
      {section === 'photos' && (
        <div className="space-y-3 min-w-0">
          {visiblePhotos.map((photo) => (
            <article
              key={photo.id}
              className="surface-card p-3 flex items-center gap-3 min-w-0"
            >
              <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-[12px] overflow-hidden border-2 border-[#B9B28E] bg-[#DDD592] shrink-0">
                <img
                  src={photo.thumbnail}
                  alt={photo.name}
                  className="w-full h-full object-cover"
                  style={{ filter: buildCssFilter(photo.edits) }}
                />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-[#4A4634] truncate">
                  {photo.name}
                </h3>
                <p className="mt-1 text-xs font-bold text-[#6C664C] font-mono-num truncate">
                  {photo.width}×{photo.height} · {formatLocalDateBR(photo.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditPhoto(photo.id)}
                  aria-label={`Editar ${photo.name}`}
                  title="Editar foto"
                  className="btn-cushion !p-0 w-11 h-11"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#1D78B8]" />
                </button>
                <button
                  type="button"
                  onClick={() => onUsePhotoInMosaic(photo.id)}
                  aria-label={`Adicionar ${photo.name} ao mosaico`}
                  title="Usar no mosaico"
                  className="btn-cushion !p-0 w-11 h-11"
                >
                  <LayoutGrid className="w-4 h-4 text-[#D96500]" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeletePhoto(photo)}
                  aria-label={`Excluir ${photo.name}`}
                  title="Excluir foto"
                  className="btn-cushion !p-0 w-11 h-11"
                >
                  <Trash2 className="w-4 h-4 text-[#C93B62]" />
                </button>
              </div>
            </article>
          ))}

          <InfiniteScrollSentinel
            hasMore={visiblePhotosCount < photos.length}
            isLoading={loadingPhotos}
            onLoadMore={loadMorePhotos}
            visibleCount={visiblePhotos.length}
            totalCount={photos.length}
          />
        </div>
      )}

      {/* Projects List (5 items + infinite scroll) */}
      {section === 'projects' && (
        <div className="space-y-3 min-w-0">
          {visibleProjects.map((project) => {
            const tpl = MOSAIC_TEMPLATES.find((t) => t.id === project.templateId);
            const isActive = project.id === activeProjectId;
            return (
              <article
                key={project.id}
                className={`surface-card p-3 flex items-center gap-3 min-w-0 ${
                  isActive ? 'ring-2 ring-[#EE7800]/45' : ''
                }`}
              >
                <MiniMosaicThumb project={project} photoMap={photoMap} />

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#4A4634] truncate">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-xs font-bold text-[#6C664C] truncate">
                    {tpl?.name || 'Grade'} ·{' '}
                    <span className="font-mono-num">{project.aspectRatio}</span> ·{' '}
                    <span className="font-mono-num">
                      {formatLocalDateBR(project.updatedAt)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    aria-label={`Abrir ${project.title}`}
                    title="Abrir no estúdio"
                    className="btn-primary !p-0 w-11 h-11"
                  >
                    <FolderOpen className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(project.id)}
                    aria-label={`Duplicar ${project.title}`}
                    title="Duplicar"
                    className="btn-cushion !p-0 w-11 h-11"
                  >
                    <Copy className="w-4 h-4 text-[#7C44B8]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportProject(project)}
                    aria-label={`Exportar ${project.title}`}
                    title="Exportar PNG/JPG"
                    className="btn-cushion !p-0 w-11 h-11"
                  >
                    <Download className="w-4 h-4 text-[#16805A]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteProject(project)}
                    aria-label={`Excluir ${project.title}`}
                    title="Excluir projeto"
                    className="btn-cushion !p-0 w-11 h-11"
                  >
                    <Trash2 className="w-4 h-4 text-[#C93B62]" />
                  </button>
                </div>
              </article>
            );
          })}

          <InfiniteScrollSentinel
            hasMore={visibleProjectsCount < projects.length}
            isLoading={loadingProjects}
            onLoadMore={loadMoreProjects}
            visibleCount={visibleProjects.length}
            totalCount={projects.length}
          />
        </div>
      )}
    </section>
  );
};
