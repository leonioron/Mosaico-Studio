import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastBarProps {
  toast: ToastMessage | null;
}

export const ToastBar: React.FC<ToastBarProps> = ({ toast }) => {
  if (!toast) return null;

  const toneConfig = {
    success: { icon: CheckCircle2, color: '#16805A', bg: '#E6F7F0', border: '#16805A' },
    info: { icon: Info, color: '#1D78B8', bg: '#E8F4FD', border: '#1D78B8' },
    warning: { icon: AlertTriangle, color: '#D96500', bg: '#FFF4E5', border: '#D96500' },
    error: { icon: XCircle, color: '#C93B62', bg: '#FCE8EE', border: '#C93B62' },
  }[toast.tone];

  const Icon = toneConfig.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-sm pointer-events-none"
    >
      <div
        className="flex items-center gap-2.5 px-4 py-3 rounded-[14px] border-2 shadow-lg font-bold text-sm text-[#4A4634]"
        style={{
          backgroundColor: toneConfig.bg,
          borderColor: toneConfig.border,
          boxShadow: '0 4px 12px rgba(74,70,52,0.18)',
        }}
      >
        <Icon className="w-5 h-5 shrink-0" style={{ color: toneConfig.color }} />
        <span className="min-w-0 break-words leading-snug">{toast.text}</span>
      </div>
    </div>
  );
};
