export type StatusApartamento = 'Vazio' | 'Morando' | 'Reforma';

export const STATUS_APARTAMENTO_LIST: StatusApartamento[] = ['Vazio', 'Morando', 'Reforma'];

export interface Apartamento {
  id: string;
  torre: 'Acqua' | 'Natura';
  numero: string;
  andar: number;
  status: StatusApartamento;
  mobilidade_reduzida: boolean;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

export type ApartamentoInput = {
  status: StatusApartamento;
  mobilidade_reduzida: boolean;
  observacoes: string | null;
};

export interface OcupacaoStats {
  total: number;
  morando: number;
  vazio: number;
  reforma: number;
  mobilidade: number;
  percentualOcupacao: number;
  percentualAcqua: number;
  percentualNatura: number;
  acquaTotal: number;
  acquaMorando: number;
  naturaTotal: number;
  naturaMorando: number;
}

export function calcularOcupacao(apartamentos: Apartamento[]): OcupacaoStats {
  const total = apartamentos.length;
  const morando = apartamentos.filter((a) => a.status === 'Morando').length;
  const vazio = apartamentos.filter((a) => a.status === 'Vazio').length;
  const reforma = apartamentos.filter((a) => a.status === 'Reforma').length;
  const mobilidade = apartamentos.filter((a) => a.mobilidade_reduzida).length;

  const acqua = apartamentos.filter((a) => a.torre === 'Acqua');
  const natura = apartamentos.filter((a) => a.torre === 'Natura');
  const acquaTotal = acqua.length;
  const acquaMorando = acqua.filter((a) => a.status === 'Morando').length;
  const naturaTotal = natura.length;
  const naturaMorando = natura.filter((a) => a.status === 'Morando').length;

  return {
    total,
    morando,
    vazio,
    reforma,
    mobilidade,
    percentualOcupacao: total > 0 ? Math.round((morando / total) * 100) : 0,
    percentualAcqua: acquaTotal > 0 ? Math.round((acquaMorando / acquaTotal) * 100) : 0,
    percentualNatura: naturaTotal > 0 ? Math.round((naturaMorando / naturaTotal) * 100) : 0,
    acquaTotal,
    acquaMorando,
    naturaTotal,
    naturaMorando,
  };
}
