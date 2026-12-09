import { describe, expect, it } from 'vitest';
import { calcularStats, filtrarTarefas } from '@/lib/tarefasService';
import type { Tarefa } from '@/types/tarefa';

const t = (o: Partial<Tarefa>): Tarefa => ({
  id: Math.random().toString(), descricao: 'x', data_cadastro: '2026-12-01', prioridade: 'Baixa',
  status: 'Pendente', data_finalizacao: null, responsavel: null, created_at: '', updated_at: '', ...o,
});

const lista = [
  t({ descricao: 'Trocar lâmpada do hall', status: 'Pendente', prioridade: 'Urgente' }),
  t({ descricao: 'Pintar muro', status: 'Em andamento' }),
  t({ descricao: 'Limpar piscina', status: 'Finalizado', prioridade: 'Alta' }),
  t({ descricao: 'Revisar portão', status: 'Aguardando aprovação' }),
];

describe('tarefas', () => {
  it('filtra por status', () => {
    expect(filtrarTarefas(lista, 'Finalizadas', '')).toHaveLength(1);
    expect(filtrarTarefas(lista, 'Aguardando aprovação', '')).toHaveLength(1);
  });
  it('filtra por prioridade', () => {
    expect(filtrarTarefas(lista, 'Urgente', '')[0].descricao).toContain('lâmpada');
  });
  it('busca ignorando maiúsculas', () => {
    expect(filtrarTarefas(lista, 'Todas', 'PISCINA')).toHaveLength(1);
  });
  it('calcula estatísticas', () => {
    expect(calcularStats(lista)).toEqual({
      total: 4, pendentes: 1, emAndamento: 1, aguardando: 1, finalizadas: 1, urgentes: 1,
    });
  });
});
