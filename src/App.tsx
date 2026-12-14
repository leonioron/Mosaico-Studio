import { useCallback, useEffect, useRef, useState } from 'react';
import { BackupView } from './components/BackupView';
import { ConfirmModal } from './components/ConfirmModal';
import { ExportModal } from './components/ExportModal';
import { GalleryView } from './components/GalleryView';
import { MosaicStudio } from './components/MosaicStudio';
import { BottomNav, TopHeader } from './components/Navigation';
import { PhotoEditor } from './components/PhotoEditor';
import { PhotoPickerModal } from './components/PhotoPickerModal';
import { ToastBar } from './components/ToastBar';
import {
  DEFAULT_PHOTO_EDITS,
  MOSAIC_TEMPLATES,
  createEmptySlot,
} from './data/catalog';
import {
  getInitialState,
  loadPersistedState,
  savePersistedState,
} from './services/storage';
import type {
  AppDataState,
  AppSettings,
  AppTab,
  MosaicProject,
  PhotoAsset,
  PhotoEdits,
  ToastMessage,
} from './types';
import {
  processUploadedImageFile,
  renderEditedPhotoToDataUrl,
} from './utils/canvasEngine';
import { generateId, getLocalDateISO, sanitizeTitle } from './utils/format';

export default function App() {
  const [state, setState] = useState<AppDataState>(() => getInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('mosaic');
  const [editorPhotoId, setEditorPhotoId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Modals
  const [pickerSlotIdx, setPickerSlotIdx] = useState<number | null>(null);
  const [exportProject, setExportProject] = useState<MosaicProject | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: generateId('toast'), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    []
  );

  // Hydrate offline IndexedDB + localStorage state
  useEffect(() => {
    let mounted = true;
    loadPersistedState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setEditorPhotoId(loaded.photos[0]?.id || null);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-persist every state change after hydration
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      savePersistedState(state);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [state, hydrated]);

  const activeProject =
    state.projects.find((p) => p.id === state.activeProjectId) ||
    state.projects[0];

  const handleUpdateActiveProject = useCallback((updated: MosaicProject) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === updated.id ? updated : p)),
    }));
  }, []);

  const handleUploadFiles = useCallback(
    async (files: FileList): Promise<PhotoAsset[]> => {
      const created: PhotoAsset[] = [];
      const today = getLocalDateISO();
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        try {
          const processed = await processUploadedImageFile(file);
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'Foto';
          created.push({
            id: generateId('photo'),
            name: sanitizeTitle(baseName, 'Minha Foto'),
            src: processed.src,
            thumbnail: processed.thumbnail,
            width: processed.width,
            height: processed.height,
            createdAt: today,
            edits: { ...DEFAULT_PHOTO_EDITS },
          });
        } catch {
          // Skip unreadable image file
        }
      }

      if (created.length > 0) {
        setState((prev) => ({
          ...prev,
          photos: [...created, ...prev.photos],
        }));
        showToast(
          created.length === 1
            ? 'Foto adicionada à biblioteca!'
            : `${created.length} fotos adicionadas!`,
          'success'
        );
      } else {
        showToast('Nenhuma imagem válida selecionada.', 'warning');
      }
      return created;
    },
    [showToast]
  );

  const handleUploadMultipleToMosaic = useCallback(
    async (files: FileList) => {
      const added = await handleUploadFiles(files);
      if (added.length === 0 || !activeProject) return;

      // Pick a fitting template if user uploaded multiple photos
      let nextTemplateId = activeProject.templateId;
      if (added.length >= 2) {
        const match =
          MOSAIC_TEMPLATES.find((t) => t.slotCount === added.length) ||
          MOSAIC_TEMPLATES.find((t) => t.slotCount >= added.length) ||
          MOSAIC_TEMPLATES[MOSAIC_TEMPLATES.length - 1];
        if (match) nextTemplateId = match.id;
      }

      const tpl =
        MOSAIC_TEMPLATES.find((t) => t.id === nextTemplateId) ||
        MOSAIC_TEMPLATES[5];
      const nextSlots = Array.from({ length: tpl.slotCount }, (_, i) => {
        if (added[i]) return createEmptySlot(i, added[i].id);
        return activeProject.slots[i]
          ? { ...activeProject.slots[i], index: i }
          : createEmptySlot(i, null);
      });

      handleUpdateActiveProject({
        ...activeProject,
        templateId: nextTemplateId,
        slots: nextSlots,
        updatedAt: getLocalDateISO(),
      });
    },
    [activeProject, handleUploadFiles, handleUpdateActiveProject]
  );

  const handleCreateNewProject = useCallback(() => {
    const today = getLocalDateISO();
    const newProj: MosaicProject = {
      id: generateId('proj'),
      title: `Mosaico ${state.projects.length + 1}`,
      templateId: '4-grid',
      aspectRatio: '1:1',
      slots: [
        createEmptySlot(0, state.photos[0]?.id || null),
        createEmptySlot(1, state.photos[1]?.id || null),
        createEmptySlot(2, state.photos[2]?.id || null),
        createEmptySlot(3, state.photos[3]?.id || null),
      ],
      gap: 10,
      padding: 14,
      radius: 16,
      background: { type: 'solid', colorA: '#FFFFFF' },
      overlays: [],
      createdAt: today,
      updatedAt: today,
    };

    setState((prev) => ({
      ...prev,
      projects: [newProj, ...prev.projects],
      activeProjectId: newProj.id,
    }));
    setActiveTab('mosaic');
    showToast('Novo mosaico criado!', 'success');
  }, [state.photos, state.projects.length, showToast]);

  const handleDuplicateProject = useCallback(
    (projectId: string) => {
      const target = state.projects.find((p) => p.id === projectId);
      if (!target) return;
      const today = getLocalDateISO();
      const copy: MosaicProject = {
        ...target,
        id: generateId('proj'),
        title: sanitizeTitle(`${target.title} (Cópia)`),
        slots: target.slots.map((s) => ({ ...s })),
        overlays: target.overlays.map((o) => ({ ...o, id: generateId('ov') })),
        createdAt: today,
        updatedAt: today,
      };
      setState((prev) => ({
        ...prev,
        projects: [copy, ...prev.projects],
      }));
      showToast('Mosaico duplicado!', 'success');
    },
    [state.projects, showToast]
  );

  const handleUpdatePhotoEdits = useCallback(
    (photoId: string, edits: PhotoEdits) => {
      setState((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === photoId ? { ...p, edits: { ...edits } } : p
        ),
      }));
      showToast('Edição salva na foto!', 'success');
    },
    [showToast]
  );

  const handleSavePhotoAsCopy = useCallback(
    async (photo: PhotoAsset, edits: PhotoEdits) => {
      try {
        const rendered = await renderEditedPhotoToDataUrl(photo.src, edits, 1280);
        const thumb = await renderEditedPhotoToDataUrl(photo.src, edits, 320);
        const copy: PhotoAsset = {
          id: generateId('photo'),
          name: sanitizeTitle(`${photo.name} Editada`, 'Foto Editada'),
          src: rendered.dataUrl,
          thumbnail: thumb.dataUrl,
          width: rendered.width,
          height: rendered.height,
          createdAt: getLocalDateISO(),
          edits: { ...DEFAULT_PHOTO_EDITS },
        };
        setState((prev) => ({
          ...prev,
          photos: [copy, ...prev.photos],
        }));
        setEditorPhotoId(copy.id);
        showToast('Nova cópia editada salva na galeria!', 'success');
      } catch {
        showToast('Erro ao gerar cópia editada.', 'error');
      }
    },
    [showToast]
  );

  const handleUsePhotoInMosaic = useCallback(
    (photoId: string) => {
      if (!activeProject) return;
      const emptyIdx = activeProject.slots.findIndex((s) => !s.photoId);
      const targetIdx = emptyIdx !== -1 ? emptyIdx : 0;
      const nextSlots = activeProject.slots.map((s, i) =>
        i === targetIdx
          ? { ...s, photoId, zoom: 1, offsetX: 0, offsetY: 0 }
          : s
      );
      handleUpdateActiveProject({
        ...activeProject,
        slots: nextSlots,
        updatedAt: getLocalDateISO(),
      });
      setActiveTab('mosaic');
      showToast(`Foto aplicada na posição #${targetIdx + 1}!`, 'success');
    },
    [activeProject, handleUpdateActiveProject, showToast]
  );

  const handleImportData = useCallback(
    (incoming: Partial<AppDataState>, mode: 'merge' | 'replace') => {
      const execute = () => {
        setState((prev) => {
          const inPhotos = incoming.photos || [];
          const inProjects = incoming.projects || [];

          if (mode === 'replace') {
            const nextPhotos = inPhotos.length > 0 ? inPhotos : prev.photos;
            const nextProjects =
              inProjects.length > 0 ? inProjects : prev.projects;
            return {
              ...prev,
              photos: nextPhotos,
              projects: nextProjects,
              activeProjectId: nextProjects[0]?.id || prev.activeProjectId,
            };
          }

          const photoMap = new Map(prev.photos.map((p) => [p.id, p]));
          inPhotos.forEach((p) => photoMap.set(p.id, p));

          const projMap = new Map(prev.projects.map((pr) => [pr.id, pr]));
          inProjects.forEach((pr) => projMap.set(pr.id, pr));

          return {
            ...prev,
            photos: Array.from(photoMap.values()),
            projects: Array.from(projMap.values()),
          };
        });
        showToast(
          mode === 'merge'
            ? 'Backup mesclado com sucesso!'
            : 'Dados substituídos pelo backup!',
          'success'
        );
      };

      if (mode === 'replace') {
        setConfirmDialog({
          title: 'Substituir todos os dados?',
          description:
            'As fotos e projetos atuais serão substituídos pelos registros do backup selecionado.',
          confirmLabel: 'Substituir',
          danger: true,
          onConfirm: () => {
            setConfirmDialog(null);
            execute();
          },
        });
      } else {
        execute();
      }
    },
    [showToast]
  );

  const handleUpdateSettings = useCallback(
    (settings: AppSettings) => {
      setState((prev) => ({ ...prev, settings }));
      showToast('Preferências atualizadas.', 'info');
    },
    [showToast]
  );

  return (
    <div className="min-h-screen flex flex-col min-w-0">
      <TopHeader activeTab={activeTab} onChangeTab={setActiveTab} />

      <main className="flex-1 pb-mobile-nav min-w-0">
        {activeTab === 'mosaic' && activeProject && (
          <MosaicStudio
            project={activeProject}
            photos={state.photos}
            onChangeProject={handleUpdateActiveProject}
            onSaveProjectSnapshot={() => {
              savePersistedState(state);
              showToast('Mosaico salvo offline!', 'success');
            }}
            onCreateNewProject={handleCreateNewProject}
            onOpenExport={() => setExportProject(activeProject)}
            onOpenPhotoPicker={(slotIdx) => setPickerSlotIdx(slotIdx)}
            onEditPhoto={(photoId) => {
              setEditorPhotoId(photoId);
              setActiveTab('editor');
            }}
            onUploadMultipleToMosaic={handleUploadMultipleToMosaic}
            onNotify={showToast}
          />
        )}

        {activeTab === 'editor' && (
          <PhotoEditor
            photos={state.photos}
            selectedPhotoId={editorPhotoId}
            onSelectPhoto={setEditorPhotoId}
            onUpdatePhotoEdits={handleUpdatePhotoEdits}
            onSaveAsCopy={handleSavePhotoAsCopy}
            onUploadFiles={handleUploadFiles}
            onSendToMosaic={handleUsePhotoInMosaic}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryView
            photos={state.photos}
            projects={state.projects}
            activeProjectId={state.activeProjectId}
            onUploadFiles={handleUploadFiles}
            onEditPhoto={(photoId) => {
              setEditorPhotoId(photoId);
              setActiveTab('editor');
            }}
            onUsePhotoInMosaic={handleUsePhotoInMosaic}
            onRequestDeletePhoto={(photo) =>
              setConfirmDialog({
                title: 'Excluir foto?',
                description: `Deseja remover "${photo.name}" da biblioteca local?`,
                confirmLabel: 'Excluir',
                danger: true,
                onConfirm: () => {
                  setConfirmDialog(null);
                  setState((prev) => ({
                    ...prev,
                    photos: prev.photos.filter((p) => p.id !== photo.id),
                    projects: prev.projects.map((pr) => ({
                      ...pr,
                      slots: pr.slots.map((s) =>
                        s.photoId === photo.id ? { ...s, photoId: null } : s
                      ),
                    })),
                  }));
                  showToast('Foto removida.', 'info');
                },
              })
            }
            onOpenProject={(projectId) => {
              setState((prev) => ({ ...prev, activeProjectId: projectId }));
              setActiveTab('mosaic');
              showToast('Projeto carregado no estúdio.', 'info');
            }}
            onDuplicateProject={handleDuplicateProject}
            onExportProject={(project) => setExportProject(project)}
            onCreateNewProject={handleCreateNewProject}
            onRequestDeleteProject={(project) => {
              if (state.projects.length <= 1) {
                showToast('Mantenha ao menos um projeto de mosaico.', 'warning');
                return;
              }
              setConfirmDialog({
                title: 'Excluir mosaico?',
                description: `Deseja apagar o projeto "${project.title}"?`,
                confirmLabel: 'Excluir',
                danger: true,
                onConfirm: () => {
                  setConfirmDialog(null);
                  setState((prev) => {
                    const remaining = prev.projects.filter(
                      (p) => p.id !== project.id
                    );
                    return {
                      ...prev,
                      projects: remaining,
                      activeProjectId:
                        prev.activeProjectId === project.id
                          ? remaining[0].id
                          : prev.activeProjectId,
                    };
                  });
                  showToast('Projeto removido.', 'info');
                },
              });
            }}
          />
        )}

        {activeTab === 'backup' && (
          <BackupView
            state={state}
            onImportData={handleImportData}
            onUpdateSettings={handleUpdateSettings}
            onRequestResetFactory={() =>
              setConfirmDialog({
                title: 'Restaurar acervo inicial?',
                description:
                  'Isso recarregará as 8 fotos de demonstração e os 6 mosaicos iniciais padrão.',
                confirmLabel: 'Restaurar',
                danger: true,
                onConfirm: () => {
                  setConfirmDialog(null);
                  const fresh = getInitialState();
                  setState(fresh);
                  setEditorPhotoId(fresh.photos[0]?.id || null);
                  showToast('Acervo inicial restaurado!', 'success');
                },
              })
            }
            onNotify={showToast}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {/* Modals */}
      <PhotoPickerModal
        open={pickerSlotIdx !== null}
        photos={state.photos}
        currentPhotoId={
          pickerSlotIdx !== null && activeProject
            ? activeProject.slots[pickerSlotIdx]?.photoId || null
            : null
        }
        slotIndex={pickerSlotIdx}
        onSelect={(photoId) => {
          if (pickerSlotIdx === null || !activeProject) return;
          const nextSlots = activeProject.slots.map((s, idx) =>
            idx === pickerSlotIdx
              ? { ...s, photoId, zoom: 1, offsetX: 0, offsetY: 0 }
              : s
          );
          handleUpdateActiveProject({
            ...activeProject,
            slots: nextSlots,
            updatedAt: getLocalDateISO(),
          });
          showToast(`Foto inserida na posição #${pickerSlotIdx + 1}!`, 'success');
        }}
        onUploadFiles={handleUploadFiles}
        onClose={() => setPickerSlotIdx(null)}
      />

      <ExportModal
        open={exportProject !== null}
        project={exportProject}
        photos={state.photos}
        settings={state.settings}
        onClose={() => setExportProject(null)}
        onSuccess={(msg) => showToast(msg, 'success')}
        onError={(msg) => showToast(msg, 'error')}
      />

      <ConfirmModal
        open={confirmDialog !== null}
        title={confirmDialog?.title || ''}
        description={confirmDialog?.description || ''}
        confirmLabel={confirmDialog?.confirmLabel}
        danger={confirmDialog?.danger}
        onConfirm={() => confirmDialog?.onConfirm()}
        onCancel={() => setConfirmDialog(null)}
      />

      <ToastBar toast={toast} />
    </div>
  );
}
