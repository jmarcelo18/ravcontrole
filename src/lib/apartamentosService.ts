import { supabase } from '@/lib/supabaseClient';
import { buscarTodasAsPaginas } from '@/lib/paginacao';
import type { Apartamento, ApartamentoInput } from '@/types/apartamento';

const TABLE = 'apartamentos';
const COLUNAS = 'id, torre, numero, andar, status, mobilidade_reduzida, observacoes, created_at, updated_at';

export async function fetchApartamentos(): Promise<Apartamento[]> {
  return buscarTodasAsPaginas<Apartamento>((de, ate) =>
    supabase.from(TABLE).select(COLUNAS)
      .order('torre', { ascending: true })
      .order('andar', { ascending: true })
      .order('numero', { ascending: true })
      .order('id').range(de, ate)
  );
}

export async function updateApartamento(
  id: string,
  input: Partial<ApartamentoInput>
): Promise<Apartamento> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Apartamento;
}
