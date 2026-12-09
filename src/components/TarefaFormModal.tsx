import { useEffect, useState } from 'react';
import { X, Save, AlertCircle, User } from 'lucide-react';
import { PRIORIDADES, STATUS_LIST } from '@/types/tarefa';
import type { Prioridade, Status, Tarefa } from '@/types/tarefa';
import { useModalA11y } from '@/lib/useModalA11y';

interface TarefaFormModalProps {
  open: boolean;
  tarefaEditando: Tarefa | null;
  onClose: () => void;
  onSave: (data: {
    descricao: string;
    data_cadastro: string;
    prioridade: Prioridade;
    status: Status;
    responsavel: string | null;
  }) => Promise<void>;
}

function todayISO(): string {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

export default function TarefaFormModal({
  open,
  tarefaEditando,
  onClose,
  onSave,
}: TarefaFormModalProps) {
  const [descricao, setDescricao] = useState('');
  const [dataCadastro, setDataCadastro] = useState(todayISO());
  const [prioridade, setPrioridade] = useState<Prioridade>('Baixa');
  const [status, setStatus] = useState<Status>('Pendente');
  const [responsavel, setResponsavel] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (tarefaEditando) {
        setDescricao(tarefaEditando.descricao);
        setDataCadastro(tarefaEditando.data_cadastro);
        setPrioridade(tarefaEditando.prioridade);
        setStatus(tarefaEditando.status);
        setResponsavel(tarefaEditando.responsavel ?? '');
      } else {
        setDescricao('');
        setDataCadastro(todayISO());
        setPrioridade('Baixa');
        setStatus('Pendente');
        setResponsavel('');
      }
      setErro(null);
    }
  }, [open, tarefaEditando]);

  useModalA11y(open, onClose);
  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      setErro('Informe a descrição da tarefa.');
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      await onSave({
        descricao: descricao.trim(),
        data_cadastro: dataCadastro,
        prioridade,
        status,
        responsavel: responsavel.trim() || null,
      });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao salvar a tarefa.');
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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[scaleIn_0.18s_ease-out] max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <h2 id="modal-title" className="text-lg font-semibold text-slate-800">
            {tarefaEditando ? 'Editar tarefa' : 'Nova tarefa'}
          </h2>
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
              Descrição
            </label>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              placeholder="Ex.: Verificar iluminação do hall da Torre Acqua."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition resize-none"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Responsável
            </label>
            <div className="relative">
              <User
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
                placeholder="Quem irá tratar do assunto (opcional)"
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Data de cadastro
              </label>
              <input
                type="date"
                value={dataCadastro}
                onChange={(e) => setDataCadastro(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Prioridade
              </label>
              <select
                value={prioridade}
                onChange={(e) => setPrioridade(e.target.value as Prioridade)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition bg-white"
              >
                {PRIORIDADES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition bg-white"
            >
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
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
