export type Prioridade = 'Baixa' | 'Média' | 'Alta' | 'Urgente';
export type Status = 'Pendente' | 'Em andamento' | 'Aguardando aprovação' | 'Finalizado';

export const PRIORIDADES: Prioridade[] = ['Baixa', 'Média', 'Alta', 'Urgente'];
export const STATUS_LIST: Status[] = [
  'Pendente',
  'Em andamento',
  'Aguardando aprovação',
  'Finalizado',
];

export interface Tarefa {
  id: string;
  descricao: string;
  data_cadastro: string;
  prioridade: Prioridade;
  status: Status;
  data_finalizacao: string | null;
  responsavel: string | null;
  created_at: string;
  updated_at: string;
}

export type TarefaInput = {
  descricao: string;
  data_cadastro: string;
  prioridade: Prioridade;
  status: Status;
  data_finalizacao: string | null;
  responsavel: string | null;
};
