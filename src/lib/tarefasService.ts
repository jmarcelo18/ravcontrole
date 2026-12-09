import { supabase } from '@/lib/supabaseClient';
import { buscarTodasAsPaginas } from '@/lib/paginacao';
import type { Tarefa, TarefaInput, Prioridade, Status } from '@/types/tarefa';

const TABLE = 'tarefas';
const COLUNAS = 'id, descricao, data_cadastro, prioridade, status, data_finalizacao, responsavel, created_at, updated_at';

export async function fetchTarefas(): Promise<Tarefa[]> {
  return buscarTodasAsPaginas<Tarefa>((de, ate) =>
    supabase.from(TABLE).select(COLUNAS)
      .order('created_at', { ascending: false }).order('id').range(de, ate)
  );
}

export async function createTarefa(input: TarefaInput): Promise<Tarefa> {
  const payload = {
    descricao: input.descricao,
    data_cadastro: input.data_cadastro,
    prioridade: input.prioridade,
    status: input.status,
    data_finalizacao: input.data_finalizacao,
    responsavel: input.responsavel,
  };
  const { data, error } = await supabase
    .from(TABLE)
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Tarefa;
}

export async function updateTarefa(id: string, input: Partial<TarefaInput>): Promise<Tarefa> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Tarefa;
}

export async function deleteTarefa(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function alterarStatus(id: string, status: Status): Promise<Tarefa> {
  const data_finalizacao = status === 'Finalizado' ? new Date().toISOString() : null;
  return updateTarefa(id, { status, data_finalizacao });
}

export type FiltroChave =
  | 'Todas'
  | 'Pendentes'
  | 'Em andamento'
  | 'Aguardando aprovação'
  | 'Finalizadas'
  | 'Baixa'
  | 'Média'
  | 'Alta'
  | 'Urgente';

export function filtrarTarefas(
  tarefas: Tarefa[],
  filtro: FiltroChave,
  busca: string
): Tarefa[] {
  const termo = busca.trim().toLowerCase();
  return tarefas.filter((t) => {
    const matchBusca = !termo || t.descricao.toLowerCase().includes(termo);

    let matchFiltro = true;
    switch (filtro) {
      case 'Pendentes':
        matchFiltro = t.status === 'Pendente';
        break;
      case 'Em andamento':
        matchFiltro = t.status === 'Em andamento';
        break;
      case 'Aguardando aprovação':
        matchFiltro = t.status === 'Aguardando aprovação';
        break;
      case 'Finalizadas':
        matchFiltro = t.status === 'Finalizado';
        break;
      case 'Baixa':
      case 'Média':
      case 'Alta':
      case 'Urgente':
        matchFiltro = t.prioridade === (filtro as Prioridade);
        break;
      case 'Todas':
      default:
        matchFiltro = true;
    }
    return matchBusca && matchFiltro;
  });
}

export interface DashboardStats {
  total: number;
  pendentes: number;
  emAndamento: number;
  aguardando: number;
  finalizadas: number;
  urgentes: number;
}

export function calcularStats(tarefas: Tarefa[]): DashboardStats {
  return {
    total: tarefas.length,
    pendentes: tarefas.filter((t) => t.status === 'Pendente').length,
    emAndamento: tarefas.filter((t) => t.status === 'Em andamento').length,
    aguardando: tarefas.filter((t) => t.status === 'Aguardando aprovação').length,
    finalizadas: tarefas.filter((t) => t.status === 'Finalizado').length,
    urgentes: tarefas.filter((t) => t.prioridade === 'Urgente').length,
  };
}
