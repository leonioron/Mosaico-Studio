import React from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-safe-top pb-safe-bottom bg-[#4A4634]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="surface-card w-full max-w-md min-w-0 p-5">
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0"
              style={{
                backgroundColor: danger ? '#FCE8EE' : '#FFF4E5',
                color: danger ? '#C93B62' : '#D96500',
              }}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3
              id="confirm-modal-title"
              className="text-base font-extrabold text-[#4A4634] truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar"
            className="btn-cushion !p-0 w-11 h-11 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#6C664C] leading-relaxed">{description}</p>

        <div className="mt-5 pt-4 divider-dotted flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="btn-cushion px-4 text-sm"
          >
            <X className="w-4 h-4" />
            <span>Cancelar</span>
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-primary px-4 text-sm"
            style={
              danger
                ? {
                    background:
                      'linear-gradient(180deg, #E6557B 0%, #C93B62 60%, #AA284B 100%)',
                    borderColor: '#9E2244',
                    borderBottomColor: '#7A1833',
                    borderTopColor: '#FF9EB7',
                  }
                : undefined
            }
          >
            <Check className="w-4 h-4" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
