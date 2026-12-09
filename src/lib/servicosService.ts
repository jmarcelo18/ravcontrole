import { supabase } from '@/lib/supabaseClient';
import { buscarTodasAsPaginas } from '@/lib/paginacao';
import type { ServicoEssencial, ServicoEssencialInput } from '@/types/servicoEssencial';

const TABLE = 'servicos_essenciais';
const COLUNAS = 'id, tipo_servico, periodicidade_dias, ultima_visita, responsavel, observacoes, created_at, updated_at';

export async function fetchServicos(): Promise<ServicoEssencial[]> {
  return buscarTodasAsPaginas<ServicoEssencial>((de, ate) =>
    supabase.from(TABLE).select(COLUNAS)
      .order('ultima_visita', { ascending: false }).order('id').range(de, ate)
  );
}

export async function createServico(input: ServicoEssencialInput): Promise<ServicoEssencial> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      tipo_servico: input.tipo_servico,
      periodicidade_dias: input.periodicidade_dias,
      ultima_visita: input.ultima_visita,
      responsavel: input.responsavel,
      observacoes: input.observacoes,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ServicoEssencial;
}

export async function updateServico(
  id: string,
  input: Partial<ServicoEssencialInput>
): Promise<ServicoEssencial> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ServicoEssencial;
}

export async function deleteServico(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}
