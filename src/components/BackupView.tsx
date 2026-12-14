import React, { useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Database,
  Download,
  FileSpreadsheet,
  FileUp,
  RotateCcw,
  Settings2,
} from 'lucide-react';
import type { AppDataState, AppSettings } from '../types';
import { exportTextFile } from '../utils/exportHelper';
import {
  buildProjectsCsv,
  estimateBytesSize,
  getLocalFileStamp,
  validateBackupPayload,
} from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

interface BackupViewProps {
  state: AppDataState;
  onImportData: (
    data: Partial<AppDataState>,
    mode: 'merge' | 'replace'
  ) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onRequestResetFactory: () => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const BackupView: React.FC<BackupViewProps> = ({
  state,
  onImportData,
  onUpdateSettings,
  onRequestResetFactory,
  onNotify,
}) => {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [jsonText, setJsonText] = useState('');
  const [showTextBox, setShowTextBox] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const storageSize = estimateBytesSize(state);

  const handleExportJson = async () => {
    try {
      const payload = JSON.stringify(state, null, 2);
      const filename = `mosaico-studio-backup-${getLocalFileStamp()}.json`;
      const mode = await exportTextFile(
        payload,
        filename,
        'application/json;charset=utf-8',
        'Backup Mosaico Studio (.json)'
      );
      onNotify(
        mode === 'native'
          ? 'Backup JSON aberto na folha de compartilhamento.'
          : 'Backup JSON baixado com sucesso!',
        'success'
      );
    } catch {
      onNotify('Erro ao exportar backup JSON.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = buildProjectsCsv(state.projects, state.photos);
      const filename = `mosaico-studio-relatorio-${getLocalFileStamp()}.csv`;
      const mode = await exportTextFile(
        csv,
        filename,
        'text/csv;charset=utf-8',
        'Relatório de Mosaicos (.csv)'
      );
      onNotify(
        mode === 'native'
          ? 'Relatório CSV compartilhado.'
          : 'Relatório CSV baixado com sucesso!',
        'success'
      );
    } catch {
      onNotify('Erro ao gerar relatório CSV.', 'error');
    }
  };

  const processJsonString = (rawText: string) => {
    try {
      const parsed = JSON.parse(rawText);
      const validation = validateBackupPayload(parsed);
      if (!validation.valid || !validation.data) {
        onNotify(validation.error || 'JSON inválido.', 'error');
        return;
      }
      onImportData(validation.data, importMode);
      setJsonText('');
    } catch {
      onNotify('Não foi possível interpretar o arquivo JSON.', 'error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      processJsonString(text);
    } catch {
      onNotify('Erro ao ler arquivo selecionado.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyJsonText = async () => {
    try {
      const payload = JSON.stringify(state);
      await navigator.clipboard.writeText(payload);
      onNotify('JSON copiado para a área de transferência.', 'success');
    } catch {
      setShowTextBox(true);
      setJsonText(JSON.stringify(state));
      onNotify('Texto JSON preenchido abaixo para cópia manual.', 'info');
    }
  };

  return (
    <section className="pt-8 max-w-5xl mx-auto px-3 sm:px-6 space-y-4 min-w-0">
      {/* Offline Storage Overview */}
      <div className="surface-card p-4 sm:p-5 space-y-3 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-[10px] bg-[#E8F4FD] text-[#1D78B8] flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-[#4A4634] truncate">
              Armazenamento Local Offline
            </h2>
            <p className="text-xs font-bold text-[#6C664C]">
              IndexedDB principal + sincronização automática em localStorage
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 min-w-0">
          <div className="surface-inset p-3 text-center">
            <p className="font-mono-num text-lg font-bold text-[#4A4634]">
              {state.photos.length}
            </p>
            <p className="text-xs font-bold text-[#6C664C]">Fotos</p>
          </div>
          <div className="surface-inset p-3 text-center">
            <p className="font-mono-num text-lg font-bold text-[#4A4634]">
              {state.projects.length}
            </p>
            <p className="text-xs font-bold text-[#6C664C]">Mosaicos</p>
          </div>
          <div className="surface-inset p-3 text-center">
            <p className="font-mono-num text-lg font-bold text-[#9A3412]">
              {storageSize}
            </p>
            <p className="text-xs font-bold text-[#6C664C]">Espaço</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start min-w-0">
        {/* Export & Import JSON / CSV */}
        <div className="surface-card p-4 sm:p-5 space-y-4 min-w-0">
          <h3 className="text-base font-extrabold text-[#4A4634]">
            Portabilidade (.json e .csv)
          </h3>

          <div className="grid grid-cols-2 gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleExportJson}
              className="btn-primary text-xs sm:text-sm"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Exportar JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-cushion text-xs sm:text-sm"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#16805A] shrink-0" />
              <span>Relatório CSV</span>
            </button>
          </div>

          <div className="divider-dotted" />

          {/* Import Mode */}
          <div className="space-y-2.5 min-w-0">
            <p className="text-xs font-extrabold text-[#6C664C]">
              Modo ao importar backup JSON
            </p>
            <div className="grid grid-cols-2 gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`min-h-[44px] px-3 text-xs font-extrabold cursor-pointer ${
                  importMode === 'merge' ? 'chip-active' : 'chip-idle'
                }`}
              >
                Mesclar dados
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`min-h-[44px] px-3 text-xs font-extrabold cursor-pointer ${
                  importMode === 'replace' ? 'chip-active' : 'chip-idle'
                }`}
              >
                Substituir tudo
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-cushion w-full text-xs sm:text-sm"
            >
              <FileUp className="w-4 h-4 text-[#1D78B8]" />
              <span>Importar Arquivo .json</span>
            </button>
          </div>

          <div className="divider-dotted" />

          {/* WebView Fallback Copy/Paste JSON */}
          <div className="space-y-2.5 min-w-0">
            <div className="grid grid-cols-2 gap-2 min-w-0">
              <button
                type="button"
                onClick={handleCopyJsonText}
                className="btn-cushion text-xs"
              >
                <ClipboardCopy className="w-4 h-4 text-[#7C44B8]" />
                <span>Copiar JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTextBox((v) => !v)}
                className={`min-h-[44px] px-3 rounded-[14px] flex items-center justify-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                  showTextBox ? 'chip-active' : 'btn-cushion'
                }`}
              >
                <ClipboardPaste className="w-4 h-4 text-[#D96500]" />
                <span>Colar JSON</span>
              </button>
            </div>

            {showTextBox && (
              <div className="space-y-2 min-w-0">
                <textarea
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  rows={4}
                  placeholder="Cole aqui o texto JSON do backup..."
                  className="input-tactile w-full py-2.5 text-xs font-mono-num resize-y"
                />
                <button
                  type="button"
                  disabled={!jsonText.trim()}
                  onClick={() => processJsonString(jsonText)}
                  className="btn-primary w-full text-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    Aplicar JSON ({importMode === 'merge' ? 'Mesclar' : 'Substituir'})
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Default Export Preferences & App Controls */}
        <div className="surface-card p-4 sm:p-5 space-y-4 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Settings2 className="w-5 h-5 text-[#D96500] shrink-0" />
            <h3 className="text-base font-extrabold text-[#4A4634] truncate">
              Preferências de Exportação
            </h3>
          </div>

          <div className="space-y-3 min-w-0">
            <div>
              <p className="text-xs font-extrabold text-[#6C664C] mb-1.5">
                Formato padrão
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['png', 'jpeg'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...state.settings, defaultFormat: fmt })
                    }
                    className={`min-h-[44px] font-mono-num text-xs font-bold cursor-pointer ${
                      state.settings.defaultFormat === fmt
                        ? 'chip-active'
                        : 'chip-idle'
                    }`}
                  >
                    {fmt === 'png' ? 'PNG' : 'JPG'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold text-[#6C664C] mb-1.5">
                Resolução padrão
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([1080, 1600, 2160] as const).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...state.settings, defaultResolution: res })
                    }
                    className={`min-h-[44px] font-mono-num text-xs font-bold cursor-pointer ${
                      state.settings.defaultResolution === res
                        ? 'chip-active'
                        : 'chip-idle'
                    }`}
                  >
                    {res}px
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divider-dotted" />

          <PWAInstallButton />

          <button
            type="button"
            onClick={onRequestResetFactory}
            className="btn-cushion w-full text-xs text-[#C93B62]"
          >
            <RotateCcw className="w-4 h-4 text-[#C93B62]" />
            <span>Restaurar acervo inicial</span>
          </button>
        </div>
      </div>
    </section>
  );
};
