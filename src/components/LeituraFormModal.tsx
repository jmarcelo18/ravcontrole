import { useEffect, useState } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import type { LeituraDiaria, TipoLeitura } from '@/types/leituraDiaria';
import { formatarData } from '@/types/leituraDiaria';
import { useModalA11y } from '@/lib/useModalA11y';

interface LeituraFormModalProps {
  open: boolean;
  editando: LeituraDiaria | null;
  equipamentosGas: string[];
  onClose: () => void;
  onSave: (data: {
    data: string;
    tipo: TipoLeitura;
    equipamento: string;
    leitura: number;
    observacoes: string | null;
  }) => Promise<void>;
}

function hojeISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function LeituraFormModal({
  open,
  editando,
  equipamentosGas,
  onClose,
  onSave,
}: LeituraFormModalProps) {
  const [data, setData] = useState(hojeISO());
  const [tipo, setTipo] = useState<TipoLeitura>('agua');
  const [equipamento, setEquipamento] = useState('');
  const [leitura, setLeitura] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editando) {
        setData(editando.data);
        setTipo(editando.tipo);
        setEquipamento(editando.equipamento);
        setLeitura(String(editando.leitura));
        setObservacoes(editando.observacoes ?? '');
      } else {
        setData(hojeISO());
        setTipo('agua');
        setEquipamento('');
        setLeitura('');
        setObservacoes('');
      }
      setErro(null);
    }
  }, [open, editando]);

  useModalA11y(open, onClose);
  if (!open) return null;

  const handleTipoChange = (t: TipoLeitura) => {
    setTipo(t);
    if (t === 'agua') setEquipamento('Hidrômetro');
    else setEquipamento('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) { setErro('Informe a data da leitura.'); return; }
    const equip = tipo === 'agua' ? 'Hidrômetro' : equipamento.trim();
    if (!equip) { setErro('Informe o número do medidor de gás.'); return; }
    const leituraNum = parseFloat(leitura.replace(',', '.'));
    if (isNaN(leituraNum) || leituraNum < 0) { setErro('Informe a leitura em m³.'); return; }
    setSalvando(true);
    setErro(null);
    try {
      await onSave({ data, tipo, equipamento: equip, leitura: leituraNum, observacoes: observacoes.trim() || null });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao salvar a leitura.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-[fadeIn_0.15s_ease-out]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-[scaleIn_0.18s_ease-out] max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <h2 id="modal-title" className="text-lg font-semibold text-slate-800">
            {editando ? 'Editar leitura' : 'Nova leitura'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg p-1.5 transition-colors" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Data</label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Tipo</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTipoChange('agua')}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium ring-1 ring-inset transition-all ${
                    tipo === 'agua'
                      ? 'bg-sky-100 text-sky-700 ring-sky-300 shadow-sm'
                      : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Água
                </button>
                <button
                  type="button"
                  onClick={() => handleTipoChange('gas')}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium ring-1 ring-inset transition-all ${
                    tipo === 'gas'
                      ? 'bg-amber-100 text-amber-700 ring-amber-300 shadow-sm'
                      : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Gás
                </button>
              </div>
            </div>
          </div>

          {tipo === 'gas' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Medidor</label>
              <input
                type="text"
                list="equipamentos-gas"
                value={equipamento}
                onChange={(e) => setEquipamento(e.target.value)}
                placeholder="Número do medidor (ex.: Medidor 1)"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
              <datalist id="equipamentos-gas">
                {equipamentosGas.map((eq) => (
                  <option key={eq} value={eq} />
                ))}
              </datalist>
              <p className="mt-1.5 text-xs text-slate-400">
                Digite o número do equipamento. Sugestões dos medidores já cadastrados aparecerão ao digitar.
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Leitura (m³)
            </label>
            <input
              type="text" inputMode="decimal"
              value={leitura}
              onChange={(e) => setLeitura(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Observações</label>
            <textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={2}
              placeholder="Anotações (opcional)"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition resize-none"
            />
          </div>

          {editando && (
            <p className="text-xs text-slate-400">
              Editando leitura de {formatarData(editando.data)} · {editando.equipamento}
            </p>
          )}

          {erro && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">Cancelar</button>
            <button type="submit" disabled={salvando} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
              <Save size={18} />
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
