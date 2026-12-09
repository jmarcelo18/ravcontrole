import { useEffect, useState } from 'react';
import { X, Save, AlertCircle, User, FileText, Calendar, Repeat } from 'lucide-react';
import type { ServicoEssencial } from '@/types/servicoEssencial';
import { calcularProximaVisita } from '@/types/servicoEssencial';
import { useModalA11y } from '@/lib/useModalA11y';

interface ServicoFormModalProps {
  open: boolean;
  servicoEditando: ServicoEssencial | null;
  onClose: () => void;
  onSave: (data: {
    tipo_servico: string;
    periodicidade_dias: number;
    ultima_visita: string;
    responsavel: string | null;
    observacoes: string | null;
  }) => Promise<void>;
}

function todayISO(): string {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

function formatDateBR(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}

const PERIODICIDADES_PREDEFINIDAS = [
  { label: 'Mensal (30 dias)', value: 30 },
  { label: 'Bimestral (60 dias)', value: 60 },
  { label: 'Trimestral (90 dias)', value: 90 },
  { label: 'Quadrimestral (120 dias)', value: 120 },
  { label: 'Semestral (180 dias)', value: 180 },
  { label: 'Anual (365 dias)', value: 365 },
];

export default function ServicoFormModal({
  open,
  servicoEditando,
  onClose,
  onSave,
}: ServicoFormModalProps) {
  const [tipoServico, setTipoServico] = useState('');
  const [periodicidadeDias, setPeriodicidadeDias] = useState(30);
  const [periodicidadeCustom, setPeriodicidadeCustom] = useState(false);
  const [ultimaVisita, setUltimaVisita] = useState(todayISO());
  const [responsavel, setResponsavel] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (servicoEditando) {
        setTipoServico(servicoEditando.tipo_servico);
        setPeriodicidadeDias(servicoEditando.periodicidade_dias);
        const predef = PERIODICIDADES_PREDEFINIDAS.find((p) => p.value === servicoEditando.periodicidade_dias);
        setPeriodicidadeCustom(!predef);
        setUltimaVisita(servicoEditando.ultima_visita);
        setResponsavel(servicoEditando.responsavel ?? '');
        setObservacoes(servicoEditando.observacoes ?? '');
      } else {
        setTipoServico('');
        setPeriodicidadeDias(30);
        setPeriodicidadeCustom(false);
        setUltimaVisita(todayISO());
        setResponsavel('');
        setObservacoes('');
      }
      setErro(null);
    }
  }, [open, servicoEditando]);

  useModalA11y(open, onClose);
  if (!open) return null;

  const proximaVisitaPreview = calcularProximaVisita(ultimaVisita, periodicidadeDias);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipoServico.trim()) {
      setErro('Informe o tipo de serviço.');
      return;
    }
    if (!periodicidadeDias || periodicidadeDias <= 0) {
      setErro('A periodicidade deve ser maior que zero.');
      return;
    }
    if (!ultimaVisita) {
      setErro('Informe a data da última visita.');
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      await onSave({
        tipo_servico: tipoServico.trim(),
        periodicidade_dias: periodicidadeDias,
        ultima_visita: ultimaVisita,
        responsavel: responsavel.trim() || null,
        observacoes: observacoes.trim() || null,
      });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao salvar o serviço.');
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
            {servicoEditando ? 'Editar serviço' : 'Novo serviço essencial'}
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
              Tipo de serviço
            </label>
            <input
              type="text"
              value={tipoServico}
              onChange={(e) => setTipoServico(e.target.value)}
              placeholder="Ex.: Dedetização, Manutenção de elevadores, SPI..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Periodicidade
            </label>
            {!periodicidadeCustom ? (
              <div className="flex gap-2">
                <select
                  value={periodicidadeDias}
                  onChange={(e) => setPeriodicidadeDias(Number(e.target.value))}
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition bg-white"
                >
                  {PERIODICIDADES_PREDEFINIDAS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPeriodicidadeCustom(true)}
                  className="px-3 py-2.5 rounded-lg text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 transition-colors whitespace-nowrap"
                >
                  Personalizada
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Repeat
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="number"
                    min={1}
                    value={periodicidadeDias}
                    onChange={(e) => setPeriodicidadeDias(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 pl-10 pr-16 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
                    dias
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPeriodicidadeCustom(false);
                    if (!PERIODICIDADES_PREDEFINIDAS.find((p) => p.value === periodicidadeDias)) {
                      setPeriodicidadeDias(30);
                    }
                  }}
                  className="px-3 py-2.5 rounded-lg text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Predefinidas
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Última visita
            </label>
            <div className="relative">
              <Calendar
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
              />
              <input
                type="date"
                value={ultimaVisita}
                onChange={(e) => setUltimaVisita(e.target.value)}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
            </div>
            <p className="mt-2 text-xs text-slate-500 bg-sky-50 border border-sky-100 rounded-lg px-3 py-2">
              Próxima visita calculada:{' '}
              <span className="font-semibold text-sky-700">
                {proximaVisitaPreview ? formatDateBR(proximaVisitaPreview) : '—'}
              </span>
            </p>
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
                placeholder="Empresa ou pessoa responsável (opcional)"
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
            </div>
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
                placeholder="Anotações adicionais sobre o serviço (opcional)"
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
