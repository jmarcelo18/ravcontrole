import { useEffect, useState } from 'react';
import { X, Save, AlertCircle, Accessibility, FileText } from 'lucide-react';
import type { Apartamento, StatusApartamento } from '@/types/apartamento';
import { STATUS_APARTAMENTO_LIST } from '@/types/apartamento';
import { useModalA11y } from '@/lib/useModalA11y';

interface ApartamentoDetailModalProps {
  open: boolean;
  apartamento: Apartamento | null;
  onClose: () => void;
  onSave: (id: string, data: {
    status: StatusApartamento;
    mobilidade_reduzida: boolean;
    observacoes: string | null;
  }) => Promise<void>;
}

const STATUS_STYLES: Record<StatusApartamento, string> = {
  Vazio: 'bg-slate-100 text-slate-700 ring-slate-200',
  Morando: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  Reforma: 'bg-amber-100 text-amber-700 ring-amber-200',
};

export default function ApartamentoDetailModal({
  open,
  apartamento,
  onClose,
  onSave,
}: ApartamentoDetailModalProps) {
  const [status, setStatus] = useState<StatusApartamento>('Vazio');
  const [mobilidade, setMobilidade] = useState(false);
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open && apartamento) {
      setStatus(apartamento.status);
      setMobilidade(apartamento.mobilidade_reduzida);
      setObservacoes(apartamento.observacoes ?? '');
      setErro(null);
    }
  }, [open, apartamento]);

  useModalA11y(open, onClose);
  if (!open || !apartamento) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      await onSave(apartamento.id, {
        status,
        mobilidade_reduzida: mobilidade,
        observacoes: observacoes.trim() || null,
      });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao salvar.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-[fadeIn_0.15s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-[scaleIn_0.18s_ease-out] max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-slate-800">
              Apartamento {apartamento.numero}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Torre {apartamento.torre} · {apartamento.andar}º andar
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg p-1.5 transition-colors"
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_APARTAMENTO_LIST.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium ring-1 ring-inset transition-all ${
                    status === s
                      ? STATUS_STYLES[s] + ' scale-105 shadow-sm'
                      : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setMobilidade(!mobilidade)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all ${
                mobilidade
                  ? 'border-sky-400 bg-sky-50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                mobilidade ? 'bg-sky-100' : 'bg-slate-100'
              }`}>
                <Accessibility
                  size={20}
                  className={mobilidade ? 'text-sky-600' : 'text-slate-400'}
                />
              </div>
              <div className="flex-1 text-left">
                <p className={`text-sm font-medium ${mobilidade ? 'text-sky-800' : 'text-slate-700'}`}>
                  Mobilidade reduzida
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Moradores com alguma questão de mobilidade que precisam de atenção
                </p>
              </div>
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                mobilidade ? 'border-sky-500 bg-sky-500' : 'border-slate-300'
              }`}>
                {mobilidade && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Observações
            </label>
            <div className="relative">
              <FileText
                size={18}
                className="absolute left-3 top-4 text-slate-400 pointer-events-none"
              />
              <textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={3}
                placeholder="Anotações sobre o apartamento (opcional)"
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition resize-none"
              />
            </div>
          </div>

          {erro && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              <Save size={18} />
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
