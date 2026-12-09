import { supabase } from '@/lib/supabaseClient';
import { buscarTodasAsPaginas } from '@/lib/paginacao';
import type { Orcamento, OrcamentoAnexo, StatusOrcamento } from '@/types/orcamento';

const TABLE = 'orcamentos';
const COLUNAS = 'id, descricao, valor, status, created_at, updated_at';
const BUCKET = 'orcamentos-anexos';
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function fetchOrcamentos(): Promise<Orcamento[]> {
  return buscarTodasAsPaginas<Orcamento>((de, ate) =>
    supabase.from(TABLE).select(COLUNAS)
      .order('created_at', { ascending: false }).order('id').range(de, ate)
  );
}

export async function createOrcamento(descricao: string, valor: number | null, arquivos: File[]): Promise<Orcamento> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert({ descricao, valor })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  const orcamento = data as Orcamento;

  if (arquivos.length > 0) {
    try {
      await uploadAnexos(orcamento.id, arquivos);
    } catch (err) {
      throw new Error(
        `Orçamento criado, mas houve falha ao enviar os anexos: ${err instanceof Error ? err.message : 'erro desconhecido'}`
      );
    }
  }
  return orcamento;
}

export async function updateOrcamento(
  id: string,
  input: { descricao: string; valor: number | null; status: StatusOrcamento }
): Promise<Orcamento> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Orcamento;
}

export async function deleteOrcamento(id: string): Promise<void> {
  // Remove attachments first, then the record
  await deleteAllAnexos(id);
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// O Supabase Storage rejeita (erro "Invalid key") chaves com certos caracteres.
// Nomes em português costumam ter acentos, então normalizamos antes de enviar.
export function nomeSeguro(nome: string): string {
  const semAcento = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const limpo = semAcento.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  return (limpo || 'arquivo').slice(-120);
}

export async function uploadAnexos(orcamentoId: string, arquivos: File[]): Promise<void> {
  for (const arquivo of arquivos) {
    if (arquivo.size > MAX_FILE_BYTES) {
      throw new Error(`Arquivo "${arquivo.name}" excede o limite de 20 MB.`);
    }
    const caminho = `${orcamentoId}/${Date.now()}-${nomeSeguro(arquivo.name)}`;
    const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw new Error(error.message);
  }
}

function anexoFromObject(obj: { name: string; id?: string; metadata?: { size?: number } }): OrcamentoAnexo {
  return {
    path: obj.name,
    nome: obj.name.replace(/^\d+-/, ''),
    tamanho: obj.metadata?.size ?? 0,
  };
}

export async function listAnexos(orcamentoId: string): Promise<OrcamentoAnexo[]> {
  const { data, error } = await supabase.storage.from(BUCKET).list(orcamentoId, {
    limit: 100,
    sortBy: { column: 'created_at', order: 'desc' },
  });
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((f) => f.name !== '.emptyFolderPlaceholder')
    .map((f) => anexoFromObject(f));
}

export async function downloadAnexo(orcamentoId: string, anexo: OrcamentoAnexo): Promise<void> {
  const caminho = `${orcamentoId}/${anexo.path}`;
  const { data, error } = await supabase.storage.from(BUCKET).download(caminho);
  if (error) throw new Error(error.message);

  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = anexo.nome;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** URL temporária (5 min) para visualizar um anexo do bucket privado. */
export async function urlAssinadaAnexo(orcamentoId: string, anexo: OrcamentoAnexo): Promise<string> {
  const caminho = `${orcamentoId}/${anexo.path}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(caminho, 300);
  if (error || !data) throw new Error(error?.message ?? 'Não foi possível gerar o link do arquivo.');
  return data.signedUrl;
}

export async function deleteAnexo(orcamentoId: string, anexo: OrcamentoAnexo): Promise<void> {
  const caminho = `${orcamentoId}/${anexo.path}`;
  const { error } = await supabase.storage.from(BUCKET).remove([caminho]);
  if (error) throw new Error(error.message);
}

async function deleteAllAnexos(orcamentoId: string): Promise<void> {
  const anexos = await listAnexos(orcamentoId);
  if (anexos.length === 0) return;
  const caminhos = anexos.map((a) => `${orcamentoId}/${a.path}`);
  const { error } = await supabase.storage.from(BUCKET).remove(caminhos);
  if (error) throw new Error(error.message);
}
