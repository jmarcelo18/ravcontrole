import { supabase } from '@/lib/supabaseClient';
import { buscarTodasAsPaginas } from '@/lib/paginacao';
import type { LeituraDiaria, LeituraDiariaInput } from '@/types/leituraDiaria';

const TABLE = 'leituras_diarias';
const COLUNAS = 'id, data, tipo, equipamento, leitura, observacoes, created_at, updated_at';

export async function fetchLeituras(): Promise<LeituraDiaria[]> {
  return buscarTodasAsPaginas<LeituraDiaria>((de, ate) =>
    supabase.from(TABLE).select(COLUNAS)
      .order('data', { ascending: false })
      .order('equipamento', { ascending: true })
      .order('id').range(de, ate)
  );
}

export async function createLeitura(input: LeituraDiariaInput): Promise<LeituraDiaria> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert(input)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as LeituraDiaria;
}

export async function updateLeitura(id: string, input: Partial<LeituraDiariaInput>): Promise<LeituraDiaria> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as LeituraDiaria;
}

export async function deleteLeitura(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}
