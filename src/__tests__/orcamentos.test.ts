import { describe, expect, it } from 'vitest';
import { nomeSeguro } from '@/lib/orcamentosService';
import { formatarTamanho, tipoPreview } from '@/types/orcamento';

describe('nomeSeguro (chave do Storage)', () => {
  it('remove acentos e símbolos', () => {
    expect(nomeSeguro('Orçamento Pintura nº1.pdf')).toBe('Orcamento_Pintura_n_1.pdf');
  });
  it('mantém extensão e caracteres válidos', () => {
    expect(nomeSeguro('planilha-2026_v2.xlsx')).toBe('planilha-2026_v2.xlsx');
  });
  it('nunca devolve vazio', () => {
    expect(nomeSeguro('???')).toBe('arquivo');
  });
  it('limita nomes enormes', () => {
    expect(nomeSeguro('a'.repeat(300) + '.pdf').length).toBeLessThanOrEqual(120);
    expect(nomeSeguro('a'.repeat(300) + '.pdf').endsWith('.pdf')).toBe(true);
  });
});

describe('tipoPreview', () => {
  it('identifica imagens e PDF (sem diferenciar maiúsculas)', () => {
    expect(tipoPreview('foto.JPG')).toBe('imagem');
    expect(tipoPreview('contrato.pdf')).toBe('pdf');
  });
  it('não oferece preview para outros formatos', () => {
    expect(tipoPreview('planilha.xlsx')).toBeNull();
    expect(tipoPreview('semextensao')).toBeNull();
  });
});

describe('formatarTamanho', () => {
  it('formata B, KB e MB', () => {
    expect(formatarTamanho(512)).toBe('512 B');
    expect(formatarTamanho(2048)).toBe('2.0 KB');
    expect(formatarTamanho(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
