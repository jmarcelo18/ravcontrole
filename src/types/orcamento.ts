export type StatusOrcamento = 'Pendente' | 'Aprovado' | 'Recusado';

export const STATUS_ORCAMENTO_LIST: StatusOrcamento[] = ['Pendente', 'Aprovado', 'Recusado'];

export interface Orcamento {
  id: string;
  descricao: string;
  valor: number | null;
  status: StatusOrcamento;
  created_at: string;
  updated_at: string;
}

export interface OrcamentoAnexo {
  path: string;
  nome: string;
  tamanho: number;
}

export type TipoPreview = 'imagem' | 'pdf' | null;

/** Define se o anexo pode ser visualizado no navegador (imagem ou PDF). */
export function tipoPreview(nome: string): TipoPreview {
  const ext = nome.toLowerCase().split('.').pop() ?? '';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'imagem';
  if (ext === 'pdf') return 'pdf';
  return null;
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatarDataHora(iso: string): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
