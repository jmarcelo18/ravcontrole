import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Plus, Loader2, AlertCircle, RefreshCw, Pencil, Trash2, FileText, Download, Paperclip, ClipboardList, Eye,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  fetchOrcamentos, createOrcamento, updateOrcamento, deleteOrcamento, uploadAnexos,
  listAnexos, downloadAnexo, deleteAnexo, urlAssinadaAnexo,
} from '@/lib/orcamentosService';
import type { Orcamento, OrcamentoAnexo } from '@/types/orcamento';
import { formatarDataHora, formatarTamanho, tipoPreview, type TipoPreview } from '@/types/orcamento';
import AnexoPreviewModal from '@/components/AnexoPreviewModal';
import OrcamentoFormModal from '@/components/OrcamentoFormModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { ToastKind } from '@/components/Toast';

const STATUS_STYLE: Record<string, string> = {
  Pendente: 'bg-amber-100 text-amber-700 ring-amber-200',
  Aprovado: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  Recusado: 'bg-red-100 text-red-700 ring-red-200',
};

export default function OrcamentosView({ onToast }: { onToast: (kind: ToastKind, message: string) => void }) {
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Orcamento | null>(null);
  const [confirmDel, setConfirmDel] = useState<Orcamento | null>(null);
  const [anexos, setAnexos] = useState<Record<string, OrcamentoAnexo[]>>({});
  const [anexosCarregando, setAnexosCarregando] = useState<Record<string, boolean>>({});
  const [baixando, setBaixando] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    orcamento: Orcamento; anexo: OrcamentoAnexo; url: string; tipo: Exclude<TipoPreview, null>;
  } | null>(null);

  const jaCarregou = useRef(false);

  const carregarAnexos = useCallback(async (id: string) => {
    setAnexosCarregando((prev) => ({ ...prev, [id]: true }));
    try {
      const lista = await listAnexos(id);
      setAnexos((prev) => ({ ...prev, [id]: lista }));
    } catch {
      setAnexos((prev) => ({ ...prev, [id]: [] }));
    } finally {
      setAnexosCarregando((prev) => ({ ...prev, [id]: false }));
    }
  }, []);

  const carregar = useCallback(async () => {
    // Spinner de tela cheia só na 1ª carga. Nas recargas (realtime, após salvar)
    // atualizamos "por baixo", senão o modal é desmontado e os arquivos escolhidos somem.
    if (!jaCarregou.current) setCarregando(true);
    setErroCarga(null);
    try {
      const data = await fetchOrcamentos();
      setOrcamentos(data);
      jaCarregou.current = true;
      // Carrega os anexos de todos os cards (antes só carregava ao passar o mouse,
      // o que não funciona em celular/tablet).
      data.forEach((o) => { void carregarAnexos(o.id); });
    } catch (err) {
      setErroCarga(err instanceof Error ? err.message : 'Não foi possível carregar os orçamentos.');
    } finally {
      setCarregando(false);
    }
  }, [carregarAnexos]);

  useEffect(() => {
    carregar();
    const channel = supabase
      .channel('orcamentos-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orcamentos' }, () => carregar())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [carregar]);

  const handleSalvar = async (data: { descricao: string; valor: number | null; arquivos: File[] }) => {
    try {
      if (editando) {
        await updateOrcamento(editando.id, { descricao: data.descricao, valor: data.valor, status: editando.status });
        if (data.arquivos.length > 0) {
          await uploadAnexos(editando.id, data.arquivos);
        }
        onToast('success', 'Orçamento atualizado com sucesso.');
        await carregarAnexos(editando.id);
      } else {
        const novo = await createOrcamento(data.descricao, data.valor, data.arquivos);
        onToast('success', 'Orçamento cadastrado com sucesso.');
        if (data.arquivos.length > 0) await carregarAnexos(novo.id);
      }
      setModalOpen(false);
      await carregar();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao salvar o orçamento.');
      throw err;
    }
  };

  const handleStatusChange = async (o: Orcamento, status: Orcamento['status']) => {
    try {
      await updateOrcamento(o.id, { descricao: o.descricao, valor: o.valor, status });
      onToast('success', `Status alterado para "${status}".`);
      await carregar();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao alterar o status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDel) return;
    try {
      await deleteOrcamento(confirmDel.id);
      onToast('success', 'Orçamento excluído com sucesso.');
      await carregar();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao excluir o orçamento.');
    } finally {
      setConfirmDel(null);
    }
  };

  const handleDownload = async (o: Orcamento, anexo: OrcamentoAnexo) => {
    setBaixando(anexo.path);
    try {
      await downloadAnexo(o.id, anexo);
      onToast('success', `Download iniciado: ${anexo.nome}`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao baixar o arquivo.');
    } finally {
      setBaixando(null);
    }
  };

  const handleVisualizar = async (o: Orcamento, anexo: OrcamentoAnexo) => {
    const tipo = tipoPreview(anexo.nome);
    if (!tipo) return;
    try {
      const url = await urlAssinadaAnexo(o.id, anexo);
      setPreview({ orcamento: o, anexo, url, tipo });
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao abrir o arquivo.');
    }
  };

  const handleRemoverAnexo = async (o: Orcamento, anexo: OrcamentoAnexo) => {
    try {
      await deleteAnexo(o.id, anexo);
      onToast('success', 'Anexo removido.');
      await carregarAnexos(o.id);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao remover o anexo.');
    }
  };

  if (carregando) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
        <Loader2 size={28} className="mx-auto text-sky-500 animate-spin mb-3" />
        <p className="text-sm text-slate-500">Carregando orçamentos...</p>
      </div>
    );
  }

  if (erroCarga) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-red-200 p-8 text-center">
        <AlertCircle size={28} className="mx-auto text-red-500 mb-3" />
        <p className="text-sm font-medium text-red-700 mb-1">Não foi possível carregar os orçamentos</p>
        <p className="text-xs text-red-500 mb-4">{erroCarga}</p>
        <button onClick={carregar} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors">
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {orcamentos.length} {orcamentos.length === 1 ? 'orçamento' : 'orçamentos'}
        </p>
        <button onClick={() => { setEditando(null); setModalOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 transition-colors shadow-sm">
          <Plus size={18} /><span className="hidden sm:inline">Novo orçamento</span><span className="sm:hidden">Novo</span>
        </button>
      </div>

      {orcamentos.length === 0 && (
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
          <ClipboardList size={32} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm text-slate-400">Nenhum orçamento cadastrado ainda. Clique em "Novo orçamento" para começar.</p>
        </div>
      )}

      {/* Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {orcamentos.map((o) => {
          const lista = anexos[o.id];
          const carregandoAnexos = anexosCarregando[o.id];
          return (
            <div key={o.id} className="bg-white rounded-2xl ring-1 ring-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap break-words">{o.descricao}</p>
                  <p className="text-xs text-slate-400 mt-1.5">{formatarDataHora(o.created_at)}</p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => { setEditando(o); setModalOpen(true); }} title="Editar" className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"><Pencil size={18} /></button>
                  <button onClick={() => setConfirmDel(o)} title="Excluir" className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={18} /></button>
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {(['Pendente', 'Aprovado', 'Recusado'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(o, s)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-inset transition-all ${STATUS_STYLE[s]} ${
                        o.status === s ? 'opacity-100 scale-105 shadow-sm' : 'opacity-40 hover:opacity-70'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {o.valor !== null && (
                  <p className="text-lg font-bold text-slate-800 tabular-nums">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(o.valor)}
                  </p>
                )}
              </div>

              {/* Attachments */}
              <div className="mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                  <Paperclip size={14} />
                  Anexos {carregandoAnexos ? '· carregando...' : lista ? `(${lista.length})` : ''}
                </div>
                {lista && lista.length > 0 && (
                  <ul className="space-y-2">
                    {lista.map((a) => (
                      <li key={a.path} className="flex items-center gap-2 rounded-lg bg-slate-50 ring-1 ring-slate-200 px-3 py-2">
                        <FileText size={16} className="text-slate-400 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-slate-700 truncate">{a.nome}</p>
                          {a.tamanho > 0 && <p className="text-[10px] text-slate-400">{formatarTamanho(a.tamanho)}</p>}
                        </div>
                        {tipoPreview(a.nome) && (
                          <button
                            onClick={() => handleVisualizar(o, a)}
                            title="Visualizar"
                            aria-label={`Visualizar ${a.nome}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors flex-shrink-0"
                          >
                            <Eye size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDownload(o, a)}
                          disabled={baixando === a.path}
                          title="Baixar"
                          className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors disabled:opacity-50 flex-shrink-0"
                        >
                          <Download size={16} />
                        </button>
                        <button
                          onClick={() => handleRemoverAnexo(o, a)}
                          title="Remover anexo"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {lista && lista.length === 0 && !carregandoAnexos && (
                  <p className="text-xs text-slate-400">Nenhum anexo.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {preview && (
        <AnexoPreviewModal
          nome={preview.anexo.nome}
          url={preview.url}
          tipo={preview.tipo}
          onClose={() => setPreview(null)}
          onDownload={() => handleDownload(preview.orcamento, preview.anexo)}
        />
      )}
      <OrcamentoFormModal open={modalOpen} editando={editando} onClose={() => setModalOpen(false)} onSave={handleSalvar} />
      <ConfirmDialog open={confirmDel !== null} title="Excluir orçamento" message="Tem certeza que deseja excluir este orçamento e seus anexos? Esta ação não pode ser desfeita." onConfirm={handleConfirmDelete} onCancel={() => setConfirmDel(null)} />
    </div>
  );
}
