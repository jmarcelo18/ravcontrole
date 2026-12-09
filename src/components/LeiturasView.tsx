import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus, Loader2, AlertCircle, RefreshCw, Pencil, Trash2, Droplets, Flame, CalendarDays, FileBarChart, X,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  fetchLeituras, createLeitura, updateLeitura, deleteLeitura,
} from '@/lib/leiturasService';
import type { LeituraDiaria } from '@/types/leituraDiaria';
import {
  calcularConsumoDiario, calcularConsumoMensal, filtrarConsumoPorMes, listarEquipamentosGas, listarMesesDisponiveis, formatarData, formatarMes, formatarMesLongo,
} from '@/types/leituraDiaria';
import LeituraFormModal from '@/components/LeituraFormModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import BarChart from '@/components/BarChart';
import { exportarPDFLeituras } from '@/lib/leiturasExportUtils';
import type { ToastKind } from '@/components/Toast';

type AbaLeitura = 'diario' | 'agua' | 'gas';

export default function LeiturasView({ onToast }: { onToast: (kind: ToastKind, message: string) => void }) {
  const [leituras, setLeituras] = useState<LeituraDiaria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<LeituraDiaria | null>(null);
  const [confirmDel, setConfirmDel] = useState<LeituraDiaria | null>(null);
  const [aba, setAba] = useState<AbaLeitura>('diario');
  const [mesSelecionado, setMesSelecionado] = useState<string | 'todos'>('todos');

  const jaCarregou = useRef(false);

  const carregar = useCallback(async () => {
    if (!jaCarregou.current) setCarregando(true);
    setErroCarga(null);
    try {
      const data = await fetchLeituras();
      setLeituras(data);
      jaCarregou.current = true;
    } catch (err) {
      setErroCarga(err instanceof Error ? err.message : 'Não foi possível carregar as leituras.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
    const channel = supabase
      .channel('leituras-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leituras_diarias' }, () => carregar())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [carregar]);

  const equipamentosGas = useMemo(() => listarEquipamentosGas(leituras), [leituras]);
  const consumoDiario = useMemo(() => calcularConsumoDiario(leituras), [leituras]);
  const mesesDisponiveis = useMemo(() => listarMesesDisponiveis(consumoDiario), [consumoDiario]);

  const leiturasFiltradas = useMemo(() => {
    if (mesSelecionado === 'todos') return leituras;
    return leituras.filter((l) => l.data.slice(0, 7) === mesSelecionado);
  }, [leituras, mesSelecionado]);

  const consumoDiarioFiltrado = useMemo(
    () => filtrarConsumoPorMes(consumoDiario, mesSelecionado === 'todos' ? null : mesSelecionado),
    [consumoDiario, mesSelecionado]
  );
  const consumoMensal = useMemo(() => calcularConsumoMensal(consumoDiarioFiltrado), [consumoDiarioFiltrado]);

  const chartData = useMemo(() => {
    const ultimos = consumoMensal.slice(-12);
    return {
      labels: ultimos.map((m) => formatarMes(m.anoMes)),
      series: [
        { label: 'Água (m³)', values: ultimos.map((m) => m.agua), color: '#0ea5e9' },
        { label: 'Gás (m³)', values: ultimos.map((m) => m.gas), color: '#f59e0b' },
      ],
    };
  }, [consumoMensal]);

  const ultimosDias = useMemo(() => [...consumoDiarioFiltrado].reverse().slice(0, 30), [consumoDiarioFiltrado]);

  const totais = useMemo(() => {
    const agua = consumoDiarioFiltrado.reduce((s, d) => s + (d.agua ?? 0), 0);
    const gas = consumoDiarioFiltrado.reduce((s, d) => s + (d.gasTotal ?? 0), 0);
    return { agua, gas };
  }, [consumoDiarioFiltrado]);

  const handleSalvar = async (data: {
    data: string;
    tipo: 'agua' | 'gas';
    equipamento: string;
    leitura: number;
    observacoes: string | null;
  }) => {
    if (editando) {
      await updateLeitura(editando.id, data);
      onToast('success', 'Leitura atualizada com sucesso.');
    } else {
      await createLeitura(data);
      onToast('success', 'Leitura cadastrada com sucesso.');
    }
    setModalOpen(false);
    await carregar();
  };

  const handleConfirmDelete = async () => {
    if (!confirmDel) return;
    try {
      await deleteLeitura(confirmDel.id);
      onToast('success', 'Leitura excluída com sucesso.');
      await carregar();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao excluir a leitura.');
    } finally {
      setConfirmDel(null);
    }
  };

  if (carregando) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
        <Loader2 size={28} className="mx-auto text-sky-500 animate-spin mb-3" />
        <p className="text-sm text-slate-500">Carregando leituras...</p>
      </div>
    );
  }

  if (erroCarga) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-red-200 p-8 text-center">
        <AlertCircle size={28} className="mx-auto text-red-500 mb-3" />
        <p className="text-sm font-medium text-red-700 mb-1">Não foi possível carregar as leituras</p>
        <p className="text-xs text-red-500 mb-4">{erroCarga}</p>
        <button onClick={carregar} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors">
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary cards + chart side by side */}
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4 lg:w-72 flex-shrink-0">
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm ring-1 ring-sky-200">
            <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center"><Droplets size={20} className="text-sky-600" /></div>
            <p className="mt-3 text-2xl font-bold text-slate-800 tabular-nums">{totais.agua.toFixed(1)} m³</p>
            <p className="text-xs text-slate-500 mt-0.5">Consumo total de água (calculado)</p>
          </div>
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm ring-1 ring-amber-200">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center"><Flame size={20} className="text-amber-600" /></div>
            <p className="mt-3 text-2xl font-bold text-slate-800 tabular-nums">{totais.gas.toFixed(1)} m³</p>
            <p className="text-xs text-slate-500 mt-0.5">Consumo total de gás (calculado)</p>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          {consumoMensal.length > 0 ? (
            <BarChart labels={chartData.labels} series={chartData.series} unit="m³" height={260} />
          ) : (
            <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-8 text-center h-full flex flex-col items-center justify-center">
              <p className="text-slate-400 text-sm">O gráfico mensal aparece a partir da segunda leitura de cada equipamento.</p>
            </div>
          )}
        </div>
      </div>

      {/* Month filter */}
      {mesesDisponiveis.length > 0 && (
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-2">
          <CalendarDays size={18} className="text-slate-400" />
          <span className="text-sm font-medium text-slate-600 mr-2">Mês:</span>
          <button
            onClick={() => setMesSelecionado('todos')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              mesSelecionado === 'todos'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todos
          </button>
          {mesesDisponiveis.slice().reverse().map((m) => (
            <button
              key={m}
              onClick={() => setMesSelecionado(m)}
              className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                mesSelecionado === m
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {formatarMes(m)}
              {mesSelecionado === m && (
                <X size={12} className="text-slate-400" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Monthly chart moved above — placeholder removed */}

      {/* Sub-nav */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-2 shadow-sm flex gap-1">
        {([
          { key: 'diario', label: 'Consumo diário', icon: CalendarDays },
          { key: 'agua', label: 'Hidrômetro (água)', icon: Droplets },
          { key: 'gas', label: `Medidores de gás (${equipamentosGas.length})`, icon: Flame },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setAba(key)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              aba === key
                ? 'bg-slate-800 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={16} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {leiturasFiltradas.length} de {leituras.length} {leituras.length === 1 ? 'leitura' : 'leituras'}
          {mesSelecionado !== 'todos' && ` · ${formatarMesLongo(mesSelecionado)}`}
        </p>
        <div className="flex items-center gap-2">
          {leiturasFiltradas.length > 0 && (
            <button onClick={() => {
              const ok = exportarPDFLeituras(leituras, mesSelecionado === 'todos' ? null : mesSelecionado);
              if (ok) onToast('info', 'Na janela de impressão, escolha "Salvar como PDF".');
              else onToast('error', 'Não foi possível abrir a impressão. Tente novamente.');
            }} className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
              <FileBarChart size={18} /><span className="hidden sm:inline">Relatório PDF</span>
            </button>
          )}
          <button onClick={() => { setEditando(null); setModalOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 transition-colors shadow-sm">
            <Plus size={18} /><span className="hidden sm:inline">Nova leitura</span><span className="sm:hidden">Nova</span>
          </button>
        </div>
      </div>

      {/* DAILY CONSUMPTION VIEW */}
      {aba === 'diario' && (
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Data</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600 whitespace-nowrap">Água (m³)</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600 whitespace-nowrap">Gás — total (m³)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ultimosDias.map((d) => (
                  <tr key={d.data} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{formatarData(d.data)}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                      {d.agua === null ? <span className="text-slate-300">—</span> : d.agua.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                      {d.gasTotal === null ? <span className="text-slate-300">—</span> : d.gasTotal.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ultimosDias.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-12">
              Nenhuma leitura ainda. O consumo diário aparece a partir da segunda leitura de cada equipamento.
            </p>
          )}
        </div>
      )}

      {/* WATER VIEW */}
      {aba === 'agua' && (
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Data</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">Leitura (m³)</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">Consumo (m³)</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Observações</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600 w-24">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leiturasFiltradas.filter((l) => l.tipo === 'agua').map((l) => {
                  const dia = consumoDiario.find((d) => d.data === l.data);
                  const consumo = dia?.agua ?? null;
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{formatarData(l.data)}</td>
                      <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{l.leitura}</td>
                      <td className={`px-4 py-3 text-right tabular-nums font-semibold ${consumo === null ? 'text-slate-300' : 'text-sky-700'}`}>
                        {consumo === null ? '—' : consumo.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs max-w-xs truncate">{l.observacoes ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => { setEditando(l); setModalOpen(true); }} title="Editar" className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"><Pencil size={18} /></button>
                          <button onClick={() => setConfirmDel(l)} title="Excluir" className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={18} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {leiturasFiltradas.filter((l) => l.tipo === 'agua').length === 0 && (
            <p className="text-center text-sm text-slate-400 py-12">Nenhuma leitura do hidrômetro ainda.</p>
          )}
        </div>
      )}

      {/* GAS VIEW */}
      {aba === 'gas' && (
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Data</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Medidor</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">Leitura (m³)</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">Consumo (m³)</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Observações</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600 w-24">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leiturasFiltradas.filter((l) => l.tipo === 'gas').map((l) => {
                  const dia = consumoDiario.find((d) => d.data === l.data);
                  const consumo = dia?.gasPorEquipamento[l.equipamento] ?? null;
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{formatarData(l.data)}</td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{l.equipamento}</td>
                      <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{l.leitura}</td>
                      <td className={`px-4 py-3 text-right tabular-nums font-semibold ${consumo === null ? 'text-slate-300' : 'text-amber-700'}`}>
                        {consumo === null ? '—' : consumo.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs max-w-xs truncate">{l.observacoes ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => { setEditando(l); setModalOpen(true); }} title="Editar" className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"><Pencil size={18} /></button>
                          <button onClick={() => setConfirmDel(l)} title="Excluir" className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={18} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {leiturasFiltradas.filter((l) => l.tipo === 'gas').length === 0 && (
            <p className="text-center text-sm text-slate-400 py-12">Nenhuma leitura de gás ainda. Cadastre informando o número do medidor.</p>
          )}
        </div>
      )}

      <LeituraFormModal
        open={modalOpen}
        editando={editando}
        equipamentosGas={equipamentosGas}
        onClose={() => setModalOpen(false)}
        onSave={handleSalvar}
      />
      <ConfirmDialog
        open={confirmDel !== null}
        title="Excluir leitura"
        message="Tem certeza que deseja excluir esta leitura? O consumo calculado dos dias seguintes será recalculado. Esta ação não pode ser desfeita."
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}
