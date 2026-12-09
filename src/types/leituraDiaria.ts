export type TipoLeitura = 'agua' | 'gas';

export interface LeituraDiaria {
  id: string;
  data: string;
  tipo: TipoLeitura;
  equipamento: string;
  leitura: number;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

export type LeituraDiariaInput = {
  data: string;
  tipo: TipoLeitura;
  equipamento: string;
  leitura: number;
  observacoes: string | null;
};

export interface LeituraComConsumo extends LeituraDiaria {
  consumo: number | null;
  leituraAnterior: number | null;
}

export interface ConsumoDiario {
  data: string;
  agua: number | null;
  gasTotal: number | null;
  gasPorEquipamento: Record<string, number | null>;
}

/** Calcula consumo por equipamento: leitura do dia − leitura anterior do mesmo equipamento. */
export function calcularConsumoPorEquipamento(registros: LeituraDiaria[]): LeituraComConsumo[] {
  const ordenados = [...registros].sort((a, b) => {
    if (a.equipamento !== b.equipamento) return a.equipamento.localeCompare(b.equipamento);
    return a.data.localeCompare(b.data);
  });

  const ultimaLeitura = new Map<string, { data: string; leitura: number }>();

  return ordenados.map((r) => {
    const anterior = ultimaLeitura.get(r.equipamento);
    const consumo = anterior ? Number(r.leitura) - anterior.leitura : null;
    ultimaLeitura.set(r.equipamento, { data: r.data, leitura: Number(r.leitura) });
    return { ...r, consumo, leituraAnterior: anterior?.leitura ?? null };
  });
}

/** Agrupa o consumo calculado por data, somando os medidores de gás. */
export function calcularConsumoDiario(registros: LeituraDiaria[]): ConsumoDiario[] {
  const comConsumo = calcularConsumoPorEquipamento(registros);

  const porData = new Map<string, ConsumoDiario>();
  for (const r of comConsumo) {
    if (!porData.has(r.data)) {
      porData.set(r.data, { data: r.data, agua: null, gasTotal: null, gasPorEquipamento: {} });
    }
    const dia = porData.get(r.data)!;
    if (r.tipo === 'agua') {
      dia.agua = r.consumo;
    } else {
      dia.gasPorEquipamento[r.equipamento] = r.consumo;
      if (r.consumo !== null) {
        dia.gasTotal = (dia.gasTotal ?? 0) + r.consumo;
      }
    }
  }

  return Array.from(porData.values()).sort((a, b) => a.data.localeCompare(b.data));
}

/**
 * Filtra o consumo diário por mês (YYYY-MM). O consumo deve ser calculado com TODO o
 * histórico ANTES de filtrar: o consumo do dia 1 depende da leitura do último dia do mês anterior.
 */
export function filtrarConsumoPorMes(consumoDiario: ConsumoDiario[], anoMes: string | null): ConsumoDiario[] {
  if (!anoMes) return consumoDiario;
  return consumoDiario.filter((d) => d.data.slice(0, 7) === anoMes);
}

/** Lista de equipamentos de gás distintos cadastrados (para colunas da tabela). */
export function listarEquipamentosGas(registros: LeituraDiaria[]): string[] {
  const set = new Set<string>(
    registros.filter((r) => r.tipo === 'gas').map((r) => r.equipamento)
  );
  return Array.from(set).sort((a, b) => {
    const na = a.match(/\d+/g)?.map(Number) ?? [];
    const nb = b.match(/\d+/g)?.map(Number) ?? [];
    for (let i = 0; i < Math.min(na.length, nb.length); i++) {
      if (na[i] !== nb[i]) return na[i] - nb[i];
    }
    return a.localeCompare(b);
  });
}

export interface ConsumoMensal {
  anoMes: string;
  agua: number;
  gas: number;
}

/** Agrupa o consumo diário por mês (YYYY-MM), somando água e gás. */
export function calcularConsumoMensal(consumoDiario: ConsumoDiario[]): ConsumoMensal[] {
  const porMes = new Map<string, ConsumoMensal>();
  for (const dia of consumoDiario) {
    const anoMes = dia.data.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(anoMes)) continue;
    if (!porMes.has(anoMes)) {
      porMes.set(anoMes, { anoMes, agua: 0, gas: 0 });
    }
    const mes = porMes.get(anoMes)!;
    if (dia.agua !== null) mes.agua += dia.agua;
    if (dia.gasTotal !== null) mes.gas += dia.gasTotal;
  }
  return Array.from(porMes.values()).sort((a, b) => a.anoMes.localeCompare(b.anoMes));
}

export function formatarMes(anoMes: string): string {
  if (!anoMes || !/^\d{4}-\d{2}$/.test(anoMes)) return anoMes;
  const [ano, mes] = anoMes.split('-');
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const idx = parseInt(mes, 10) - 1;
  if (idx < 0 || idx > 11) return anoMes;
  return `${nomes[idx]}/${ano.slice(2)}`;
}

export function formatarMesLongo(anoMes: string): string {
  if (!anoMes || !/^\d{4}-\d{2}$/.test(anoMes)) return anoMes;
  const [ano, mes] = anoMes.split('-');
  const nomes = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const idx = parseInt(mes, 10) - 1;
  if (idx < 0 || idx > 11) return anoMes;
  return `${nomes[idx]} de ${ano}`;
}

/** Lista de meses (YYYY-MM) com leituras registradas, ordenados. */
export function listarMesesDisponiveis(consumoDiario: ConsumoDiario[]): string[] {
  const set = new Set<string>();
  for (const dia of consumoDiario) {
    const anoMes = dia.data.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(anoMes)) set.add(anoMes);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function formatarData(data: string): string {
  if (!data) return '-';
  const [ano, mes, dia] = data.split('-');
  if (!ano || !mes || !dia) return data;
  return `${dia}/${mes}/${ano}`;
}
