import { describe, expect, it } from 'vitest';
import { buscarTodasAsPaginas } from '@/lib/paginacao';

const fonte = (total: number) => (de: number, ate: number) =>
  Promise.resolve({
    data: Array.from({ length: Math.max(0, Math.min(ate + 1, total) - de) }, (_, i) => de + i),
    error: null,
  });

describe('buscarTodasAsPaginas', () => {
  it('REGRESSÃO: traz mais de 1000 linhas (limite silencioso do Supabase)', async () => {
    const r = await buscarTodasAsPaginas<number>(fonte(2500));
    expect(r).toHaveLength(2500);
    expect(r[2499]).toBe(2499);
  });
  it('para quando a última página é parcial', async () => {
    let chamadas = 0;
    const f = fonte(1500);
    await buscarTodasAsPaginas<number>((a, b) => { chamadas++; return f(a, b); });
    expect(chamadas).toBe(2);
  });
  it('lida com tabela vazia', async () => {
    expect(await buscarTodasAsPaginas<number>(fonte(0))).toEqual([]);
  });
  it('propaga erro', async () => {
    await expect(
      buscarTodasAsPaginas(() => Promise.resolve({ data: null, error: { message: 'falhou' } }))
    ).rejects.toThrow('falhou');
  });
});
