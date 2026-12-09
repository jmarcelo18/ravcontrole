import { useEffect, useRef, useState } from 'react';
import { X, Save, AlertCircle, Paperclip, FileText } from 'lucide-react';
import type { Orcamento } from '@/types/orcamento';
import { useModalA11y } from '@/lib/useModalA11y';

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

interface OrcamentoFormModalProps {
  open: boolean;
  editando: Orcamento | null;
  onClose: () => void;
  onSave: (data: { descricao: string; valor: number | null; arquivos: File[] }) => Promise<void>;
}

export default function OrcamentoFormModal({
  open,
  editando,
  onClose,
  onSave,
}: OrcamentoFormModalProps) {
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      if (editando) {
        setDescricao(editando.descricao);
        setValor(editando.valor !== null ? String(editando.valor) : '');
      } else {
        setDescricao('');
        setValor('');
      }
      setArquivos([]);
      setErro(null);
    }
  }, [open, editando]);

  useModalA11y(open, onClose);
  if (!open) return null;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    // IMPORTANTE: copiar para um array ANTES de qualquer outra coisa.
    // O FileList do <input> é "vivo": ao limpar o input (value = ''), ele esvazia.
    // Como o setState abaixo executa depois, ele enxergaria a lista vazia.
    const selecionados = Array.from(files);
    const grandes = selecionados.filter((f) => f.size > MAX_FILE_BYTES);
    const validos = selecionados.filter((f) => f.size <= MAX_FILE_BYTES);
    setErro(
      grandes.length > 0
        ? `Não anexado (acima de 20 MB): ${grandes.map((f) => f.name).join(', ')}`
        : null
    );
    setArquivos((prev) => {
      const chave = (f: File) => `${f.name}:${f.size}:${f.lastModified}`;
      const existentes = new Set(prev.map(chave));
      return [...prev, ...validos.filter((f) => !existentes.has(chave(f)))];
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setArrastando(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      setErro('Informe a descrição do orçamento.');
      return;
    }
    let valorNum: number | null = null;
    if (valor.trim()) {
      valorNum = parseFloat(valor.replace(',', '.'));
      if (isNaN(valorNum) || valorNum < 0) {
        setErro('Informe um valor válido.');
        return;
      }
    }
    setSalvando(true);
    setErro(null);
    try {
      await onSave({ descricao: descricao.trim(), valor: valorNum, arquivos });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao salvar o orçamento.');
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
            {editando ? 'Editar orçamento' : 'Novo orçamento'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg p-1.5 transition-colors" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Descrição</label>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              placeholder="Descreva o orçamento (ex.: reforma da área da piscina)"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Valor (R$)</label>
            <input
              type="text" inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0,00 (opcional)"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Anexos</label>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
              onDragLeave={() => setArrastando(false)}
              onDrop={handleDrop}
              className={`w-full flex flex-col items-center justify-center gap-1 px-4 py-4 rounded-xl border-2 border-dashed text-sm font-medium transition-colors ${
                arrastando
                  ? 'border-sky-500 text-sky-600 bg-sky-50'
                  : 'border-slate-300 text-slate-600 hover:border-sky-400 hover:text-sky-600 hover:bg-sky-50'
              }`}
            >
              <Paperclip size={18} />
              Anexar arquivos
              <span className="text-xs font-normal text-slate-400">Selecione vários arquivos de uma vez ou arraste-os aqui</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
            />
            {arquivos.length > 0 && (
              <ul className="mt-3 space-y-2">
                {arquivos.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2">
                    <FileText size={16} className="text-slate-400 flex-shrink-0" />
                    <span className="text-xs text-slate-700 truncate flex-1">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setArquivos((prev) => prev.filter((_, j) => j !== i))}
                      className="text-slate-400 hover:text-red-600 transition-colors flex-shrink-0"
                      title="Remover"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1.5 text-xs text-slate-400">
              {arquivos.length > 0
                ? `${arquivos.length} ${arquivos.length === 1 ? 'arquivo selecionado' : 'arquivos selecionados'} · até 20 MB cada`
                : 'Nenhum arquivo. Você pode anexar vários de uma vez (até 20 MB cada). Os anexos são salvos ao clicar em Salvar.'}
            </p>
          </div>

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
