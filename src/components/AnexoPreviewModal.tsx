import { X, Download } from 'lucide-react';
import { useModalA11y } from '@/lib/useModalA11y';
import type { TipoPreview } from '@/types/orcamento';

interface AnexoPreviewModalProps {
  nome: string;
  url: string;
  tipo: Exclude<TipoPreview, null>;
  onClose: () => void;
  onDownload: () => void;
}

export default function AnexoPreviewModal({ nome, url, tipo, onClose, onDownload }: AnexoPreviewModalProps) {
  useModalA11y(true, onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 animate-[fadeIn_0.15s_ease-out]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden animate-[scaleIn_0.18s_ease-out]">
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-200 flex-shrink-0">
          <h2 id="modal-title" className="text-sm font-semibold text-slate-800 truncate">{nome}</h2>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={onDownload} title="Baixar" className="p-2 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors">
              <Download size={18} />
            </button>
            <button onClick={onClose} aria-label="Fechar" className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 bg-slate-100 flex items-center justify-center">
          {tipo === 'imagem' ? (
            <img src={url} alt={nome} className="max-w-full max-h-full object-contain" />
          ) : (
            <iframe src={url} title={nome} className="w-full h-full border-0" />
          )}
        </div>
      </div>
    </div>
  );
}
