import { describe, expect, it } from 'vitest';
import {
  calcularConsumoDiario, calcularConsumoMensal, filtrarConsumoPorMes, listarEquipamentosGas,
  type LeituraDiaria,
} from '@/types/leituraDiaria';

let n = 0;
const leitura = (data: string, tipo: 'agua' | 'gas', equipamento: string, valor: number): LeituraDiaria => ({
  id: String(++n), data, tipo, equipamento, leitura: valor, observacoes: null, created_at: '', updated_at: '',
});

const base: LeituraDiaria[] = [
  leitura('2026-11-29', 'agua', 'Hidrômetro', 100),
  leitura('2026-11-30', 'agua', 'Hidrômetro', 110),
  leitura('2026-12-01', 'agua', 'Hidrômetro', 125), // consumo do dia 1 = 15 (depende de novembro)
  leitura('2026-12-02', 'agua', 'Hidrômetro', 130),
];

describe('consumo', () => {
  it('calcula consumo diário como diferença para a leitura anterior', () => {
    const dias = calcularConsumoDiario(base);
    expect(dias.map((d) => d.agua)).toEqual([null, 10, 15, 5]);
  });

  it('soma os medidores de gás no mesmo dia', () => {
    const dias = calcularConsumoDiario([
      leitura('2026-12-01', 'gas', 'Gás 1', 10), leitura('2026-12-01', 'gas', 'Gás 2', 20),
      leitura('2026-12-02', 'gas', 'Gás 1', 13), leitura('2026-12-02', 'gas', 'Gás 2', 25),
    ]);
    expect(dias[1].gasTotal).toBe(8);
  });

  it('REGRESSÃO: filtrar o mês DEPOIS de calcular mantém o consumo do dia 1', () => {
    const dezembro = filtrarConsumoPorMes(calcularConsumoDiario(base), '2026-12');
    const total = calcularConsumoMensal(dezembro)[0].agua;
    expect(total).toBe(20); // 15 (dia 1) + 5 (dia 2)
  });

  it('o jeito antigo (filtrar leituras antes) perdia o consumo do dia 1', () => {
    const soDezembro = base.filter((l) => l.data.startsWith('2026-12'));
    const total = calcularConsumoMensal(calcularConsumoDiario(soDezembro))[0].agua;
    expect(total).toBe(5);
  });

  it('sem mês selecionado devolve tudo', () => {
    const dias = calcularConsumoDiario(base);
    expect(filtrarConsumoPorMes(dias, null)).toHaveLength(4);
  });

  it('ordena equipamentos de gás numericamente', () => {
    const r = listarEquipamentosGas([
      leitura('2026-12-01', 'gas', 'Gás 10', 1), leitura('2026-12-01', 'gas', 'Gás 2', 1),
    ]);
    expect(r).toEqual(['Gás 2', 'Gás 10']);
  });
});
