const TAMANHO_PAGINA = 1000; // limite padrão do PostgREST/Supabase por requisição

interface Resposta {
  data: unknown[] | null;
  error: { message: string } | null;
}

/**
 * O Supabase devolve no máximo 1000 linhas por consulta, SEM avisar que cortou.
 * Esta função busca página por página até acabar, para que totais, gráficos e
 * cálculos de consumo nunca fiquem silenciosamente incompletos.
 */
export async function buscarTodasAsPaginas<T>(
  consulta: (de: number, ate: number) => PromiseLike<Resposta>
): Promise<T[]> {
  const resultado: T[] = [];
  for (let de = 0; ; de += TAMANHO_PAGINA) {
    const { data, error } = await consulta(de, de + TAMANHO_PAGINA - 1);
    if (error) throw new Error(error.message);
    const pagina = (data ?? []) as T[];
    resultado.push(...pagina);
    if (pagina.length < TAMANHO_PAGINA) break;
  }
  return resultado;
}
