import { useEffect } from 'react';
import { CheckCircle2, XCircle, X, Info } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastData {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastProps {
  toasts: ToastData[];
  onDismiss: (id: number) => void;
}

export default function ToastContainer({ toasts, onDismiss }: ToastProps) {
  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastData;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const config = {
    success: {
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-800',
      icon: CheckCircle2,
      iconColor: 'text-emerald-500',
    },
    error: {
      bg: 'bg-red-50 border-red-200',
      text: 'text-red-800',
      icon: XCircle,
      iconColor: 'text-red-500',
    },
    info: {
      bg: 'bg-sky-50 border-sky-200',
      text: 'text-sky-800',
      icon: Info,
      iconColor: 'text-sky-500',
    },
  }[toast.kind];
  const Icon = config.icon;

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${config.bg} px-4 py-3 shadow-lg animate-[slideIn_0.2s_ease-out]`}
    >
      <Icon size={20} className={`flex-shrink-0 mt-0.5 ${config.iconColor}`} />
      <p className={`text-sm font-medium ${config.text} flex-1`}>{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className={`flex-shrink-0 ${config.text} opacity-50 hover:opacity-100 transition-opacity`}
        aria-label="Fechar"
      >
        <X size={16} />
      </button>
    </div>
  );
}
