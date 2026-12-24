import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const ToastBanner: React.FC<{
  toast: ToastState | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'bg-[#d5e8dc] border-[#9ec5ad] text-[#0b3523] dark:bg-[#123829] dark:border-[#245c45] dark:text-[#a7f3d0]'
      : toast.type === 'error'
        ? 'bg-[#f0d9dc] border-[#d4a3aa] text-[#6b1424] dark:bg-rose-950/90 dark:border-rose-700/70 dark:text-rose-200'
        : 'bg-[var(--color-surface)] border-[var(--color-line-strong)] text-[var(--color-ink)]';

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed top-20 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg transition-all ${styles}`}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <p className="text-sm leading-snug flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup pemberitahuan"
        className="opacity-60 hover:opacity-100 p-0.5 -m-0.5 transition-opacity"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ open, title, onClose, maxWidthClass = 'max-w-lg', children }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl shadow-2xl max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-line)] shrink-0">
          <h3 className="text-base font-semibold text-[var(--color-heading)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="text-[var(--color-ink-muted)] hover:text-[var(--color-heading)] p-1 rounded-md transition-colors duration-150"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Hapus',
  busy = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidthClass="max-w-sm">
      <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed mb-6">{message}</p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors duration-150 disabled:opacity-50"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors disabled:opacity-50"
        >
          {busy ? 'Memproses...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
