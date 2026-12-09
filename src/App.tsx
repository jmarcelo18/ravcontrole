import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  FileBarChart,
  ClipboardList,
  Wrench,
  Building2,
  Gauge,
  DollarSign,
  LogOut,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  fetchTarefas,
  createTarefa,
  updateTarefa,
  deleteTarefa,
  alterarStatus,
  filtrarTarefas,
  calcularStats,
  type FiltroChave,
} from '@/lib/tarefasService';
import type { Tarefa, Prioridade, Status } from '@/types/tarefa';
import DashboardCards from '@/components/DashboardCards';
import TarefaList from '@/components/TarefaList';
import TarefaFormModal from '@/components/TarefaFormModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import RelatorioModal from '@/components/RelatorioModal';
import GraficoFinalizadas from '@/components/GraficoFinalizadas';
import ServicosEssenciaisView from '@/components/ServicosEssenciaisView';
import PainelOcupacaoView from '@/components/PainelOcupacaoView';
import LeiturasView from '@/components/LeiturasView';
import OrcamentosView from '@/components/OrcamentosView';
import ToastContainer, { type ToastData, type ToastKind } from '@/components/Toast';
import LogoMark from '@/components/LogoMark';

const FILTROS: FiltroChave[] = [
  'Todas',
  'Pendentes',
  'Em andamento',
  'Aguardando aprovação',
  'Finalizadas',
  'Baixa',
  'Média',
  'Alta',
  'Urgente',
];

type AbaAtiva = 'tarefas' | 'servicos' | 'ocupacao' | 'leituras' | 'orcamentos';

const ABAS: { chave: AbaAtiva; rotulo: string; Icone: typeof ClipboardList }[] = [
  { chave: 'tarefas', rotulo: 'Tarefas', Icone: ClipboardList },
  { chave: 'servicos', rotulo: 'Serviços Essenciais', Icone: Wrench },
  { chave: 'ocupacao', rotulo: 'Painel de Ocupação', Icone: Building2 },
  { chave: 'leituras', rotulo: 'Leitura Água e Gás', Icone: Gauge },
  { chave: 'orcamentos', rotulo: 'Orçamentos', Icone: DollarSign },
];

const TAREFAS_POR_PAGINA = 25;

interface AppProps {
  /** Presentes só quando o login está ligado (VITE_EXIGIR_LOGIN=true). */
  usuarioEmail?: string;
  onSair?: () => void;
}

export default function App({ usuarioEmail, onSair }: AppProps) {
  const [aba, setAba] = useState<AbaAtiva>('tarefas');
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [filtro, setFiltro] = useState<FiltroChave>('Todas');
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(TAREFAS_POR_PAGINA);

  const [modalOpen, setModalOpen] = useState(false);
  const [tarefaEditando, setTarefaEditando] = useState<Tarefa | null>(null);

  const [confirmDel, setConfirmDel] = useState<Tarefa | null>(null);
  const [relatorioOpen, setRelatorioOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastData[]>([]);

  const pushToast = useCallback((kind: ToastKind, message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, kind, message }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const jaCarregou = useRef(false);

  const carregar = useCallback(async () => {
    if (!jaCarregou.current) setCarregando(true);
    setErroCarga(null);
    try {
      const data = await fetchTarefas();
      setTarefas(data);
      jaCarregou.current = true;
    } catch (err) {
      setErroCarga(
        err instanceof Error ? err.message : 'Não foi possível carregar as tarefas.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();

    const channel = supabase
      .channel('tarefas-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tarefas' },
        () => carregar()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [carregar]);

  const stats = useMemo(() => calcularStats(tarefas), [tarefas]);
  const tarefasFiltradas = useMemo(
    () => filtrarTarefas(tarefas, filtro, busca),
    [tarefas, filtro, busca]
  );

  // volta para a 1ª página quando o filtro ou a busca mudam
  useEffect(() => { setLimite(TAREFAS_POR_PAGINA); }, [filtro, busca]);
  const tarefasVisiveis = useMemo(() => tarefasFiltradas.slice(0, limite), [tarefasFiltradas, limite]);

  const handleNovaTarefa = () => {
    setTarefaEditando(null);
    setModalOpen(true);
  };

  const handleEditar = (t: Tarefa) => {
    setTarefaEditando(t);
    setModalOpen(true);
  };

  const handleSalvar = async (data: {
    descricao: string;
    data_cadastro: string;
    prioridade: Prioridade;
    status: Status;
    responsavel: string | null;
  }) => {
    const data_finalizacao = data.status === 'Finalizado' ? new Date().toISOString() : null;
    if (tarefaEditando) {
      await updateTarefa(tarefaEditando.id, { ...data, data_finalizacao });
      pushToast('success', 'Tarefa atualizada com sucesso.');
    } else {
      await createTarefa({ ...data, data_finalizacao });
      pushToast('success', 'Tarefa cadastrada com sucesso.');
    }
    setModalOpen(false);
    await carregar();
  };

  const handleStatusChange = async (t: Tarefa, status: Status) => {
    try {
      await alterarStatus(t.id, status);
      pushToast('success', `Status alterado para "${status}".`);
      await carregar();
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Falha ao alterar o status.'
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDel) return;
    try {
      await deleteTarefa(confirmDel.id);
      pushToast('success', 'Tarefa excluída com sucesso.');
      await carregar();
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Falha ao excluir a tarefa.'
      );
    } finally {
      setConfirmDel(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-28 sm:w-36 h-11 flex items-center justify-center flex-shrink-0">
                <LogoMark className="w-full h-full" label="Reserva Alta Vista" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight truncate">
                  RESERVA ALTA VISTA
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 -mt-0.5">
                  Gestão Residencial
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {onSair && (
                <button
                  onClick={onSair}
                  title={`Sair (${usuarioEmail ?? ''})`}
                  aria-label="Sair"
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <LogOut size={18} />
                  <span className="hidden md:inline">Sair</span>
                </button>
              )}
              {aba === 'tarefas' && (
                <>
                  <button
                    onClick={() => setRelatorioOpen(true)}
                    className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    <FileBarChart size={18} />
                    <span className="hidden sm:inline">Relatório</span>
                  </button>
                  <button
                    onClick={handleNovaTarefa}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 transition-colors shadow-sm"
                  >
                    <Plus size={18} />
                    <span className="hidden sm:inline">Nova tarefa</span>
                    <span className="sm:hidden">Nova</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Navigation tabs */}
          <nav className="flex gap-1 -mb-px overflow-x-auto" aria-label="Seções">
            {ABAS.map(({ chave, rotulo, Icone }) => (
              <button
                key={chave}
                onClick={() => setAba(chave)}
                aria-current={aba === chave ? 'page' : undefined}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  aba === chave
                    ? 'border-sky-600 text-sky-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                <Icone size={18} />
                {rotulo}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {aba === 'ocupacao' ? (
          <PainelOcupacaoView onToast={pushToast} />
        ) : aba === 'servicos' ? (
          <ServicosEssenciaisView onToast={pushToast} />
        ) : aba === 'leituras' ? (
          <LeiturasView onToast={pushToast} />
        ) : aba === 'orcamentos' ? (
          <OrcamentosView onToast={pushToast} />
        ) : (
          <>
        {/* Dashboard cards + chart */}
        <DashboardCards stats={stats} />
        <GraficoFinalizadas stats={stats} />

        {/* Filters + search */}
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 shadow-sm">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Pesquisar tarefa..."
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {FILTROS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFiltro(f)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    filtro === f
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loading / error / list */}
        {carregando ? (
          <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
            <Loader2 size={28} className="mx-auto text-sky-500 animate-spin mb-3" />
            <p className="text-sm text-slate-500">Carregando tarefas...</p>
          </div>
        ) : erroCarga ? (
          <div className="bg-white rounded-2xl ring-1 ring-red-200 p-8 text-center">
            <AlertCircle size={28} className="mx-auto text-red-500 mb-3" />
            <p className="text-sm font-medium text-red-700 mb-1">
              Não foi possível carregar as tarefas
            </p>
            <p className="text-xs text-red-500 mb-4">{erroCarga}</p>
            <button
              onClick={carregar}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
            >
              <RefreshCw size={16} />
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                {tarefasFiltradas.length}{' '}
                {tarefasFiltradas.length === 1 ? 'tarefa' : 'tarefas'}
                {filtro !== 'Todas' && ` · ${filtro}`}
              </p>
            </div>
            <TarefaList
              tarefas={tarefasVisiveis}
              onEdit={handleEditar}
              onDelete={(t) => setConfirmDel(t)}
              onStatusChange={handleStatusChange}
            />
            {tarefasFiltradas.length > limite && (
              <div className="flex justify-center">
                <button
                  onClick={() => setLimite((l) => l + TAREFAS_POR_PAGINA)}
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-white ring-1 ring-slate-300 hover:bg-slate-50 transition-colors"
                >
                  Mostrar mais ({tarefasFiltradas.length - limite} restantes)
                </button>
              </div>
            )}
          </>
        )}
          </>
        )}
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center">
        <p className="text-xs text-slate-400">
          Reserva Alta Vista — Controle de Tarefas e Serviços
        </p>
      </footer>

      <TarefaFormModal
        open={modalOpen}
        tarefaEditando={tarefaEditando}
        onClose={() => setModalOpen(false)}
        onSave={handleSalvar}
      />

      <RelatorioModal
        open={relatorioOpen}
        tarefas={tarefas}
        onClose={() => setRelatorioOpen(false)}
        onToast={pushToast}
      />

      <ConfirmDialog
        open={confirmDel !== null}
        title="Excluir tarefa"
        message="Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita."
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDel(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
