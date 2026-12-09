export interface ServicoEssencial {
  id: string;
  tipo_servico: string;
  periodicidade_dias: number;
  ultima_visita: string;
  responsavel: string | null;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

export type ServicoEssencialInput = {
  tipo_servico: string;
  periodicidade_dias: number;
  ultima_visita: string;
  responsavel: string | null;
  observacoes: string | null;
};

export interface ServicoCalculado extends ServicoEssencial {
  proxima_visita: string;
  dias_restantes: number;
  status: 'em_dia' | 'atencao' | 'vencido';
}

export function calcularProximaVisita(ultimaVisita: string, periodicidadeDias: number): string {
  if (!ultimaVisita || !/^\d{4}-\d{2}-\d{2}$/.test(ultimaVisita)) return '';
  const base = new Date(ultimaVisita + 'T00:00:00');
  if (isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + periodicidadeDias);
  return base.toISOString().slice(0, 10);
}

export function calcularDiasRestantes(proximaVisita: string): number {
  if (!proximaVisita || !/^\d{4}-\d{2}-\d{2}$/.test(proximaVisita)) return 0;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const proxima = new Date(proximaVisita + 'T00:00:00');
  if (isNaN(proxima.getTime())) return 0;
  const diff = proxima.getTime() - hoje.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function calcularStatusServico(diasRestantes: number): 'em_dia' | 'atencao' | 'vencido' {
  if (diasRestantes < 0) return 'vencido';
  if (diasRestantes <= 30) return 'atencao';
  return 'em_dia';
}

export function enriquecerServico(servico: ServicoEssencial): ServicoCalculado {
  const proxima_visita = calcularProximaVisita(servico.ultima_visita, servico.periodicidade_dias);
  const dias_restantes = calcularDiasRestantes(proxima_visita);
  const status = calcularStatusServico(dias_restantes);
  return { ...servico, proxima_visita, dias_restantes, status };
}
