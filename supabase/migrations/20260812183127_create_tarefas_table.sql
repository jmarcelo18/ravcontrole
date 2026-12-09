/*
# Create tarefas table — Reserva Alta Vista task control (single-tenant, no auth)

1. New Tables
- `tarefas`
  - `id` (uuid, primary key) — identificador único da tarefa
  - `descricao` (text, not null) — descrição detalhada da tarefa
  - `data_cadastro` (date, not null) — data em que a tarefa foi cadastrada (padrão: hoje)
  - `prioridade` (text, not null, default 'Baixa') — prioridade: Baixa | Média | Alta | Urgente
  - `status` (text, not null, default 'Pendente') — situação: Pendente | Em andamento | Finalizado
  - `data_finalizacao` (timestamptz, nullable) — data/hora em que foi finalizada; NULL quando não finalizada
  - `created_at` (timestamptz, default now()) — data/hora de criação do registro
  - `updated_at` (timestamptz, default now()) — data/hora da última alteração

2. Indexes
- `idx_tarefas_status` on `status` — filros por status no dashboard
- `idx_tarefas_prioridade` on `prioridade` — filtros por prioridade
- `idx_tarefas_data_cadastro` on `data_cadastro` — ordenação por data
- `idx_tarefas_descricao` (GIN trigram) on `descricao` — busca textual pela descrição

3. Automation
- Trigger `set_tarefas_updated_at` atualiza `updated_at` automaticamente a cada UPDATE.

4. Security
- Enable RLS on `tarefas`.
- Single-tenant app SEM login: dados intencionalmente compartilhados/publicos.
- 4 politicas (SELECT/INSERT/UPDATE/DELETE) com `TO anon, authenticated` e `USING (true)` porque
  todos os usuarios do painel compartilham o mesmo conjunto de tarefas (nenhum requisito de conta/login).

5. Future expansion notes
- A arquitetura desta tabela permite adicionar futuramente colunas como: responsavel_id, local,
  empresa_responsavel, prazo, data_prevista, fotos, documentos, comentarios, historico, recorrencia,
  notificacoes, relatorios, etc. Nenhum desses recursos foi implementado agora — apenas a base.
*/

CREATE TABLE IF NOT EXISTS tarefas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  descricao text NOT NULL,
  data_cadastro date NOT NULL DEFAULT CURRENT_DATE,
  prioridade text NOT NULL DEFAULT 'Baixa'
    CHECK (prioridade IN ('Baixa','Média','Alta','Urgente')),
  status text NOT NULL DEFAULT 'Pendente'
    CHECK (status IN ('Pendente','Em andamento','Finalizado')),
  data_finalizacao timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tarefas_status ON tarefas (status);
CREATE INDEX IF NOT EXISTS idx_tarefas_prioridade ON tarefas (prioridade);
CREATE INDEX IF NOT EXISTS idx_tarefas_data_cadastro ON tarefas (data_cadastro);
-- GIN trigram index for fast ILIKE search on descricao (requires pg_trgm)
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_tarefas_descricao_trgm ON tarefas USING GIN (descricao gin_trgm_ops);

ALTER TABLE tarefas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_tarefas" ON tarefas;
CREATE POLICY "anon_select_tarefas" ON tarefas FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_tarefas" ON tarefas;
CREATE POLICY "anon_insert_tarefas" ON tarefas FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_tarefas" ON tarefas;
CREATE POLICY "anon_update_tarefas" ON tarefas FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_tarefas" ON tarefas;
CREATE POLICY "anon_delete_tarefas" ON tarefas FOR DELETE
  TO anon, authenticated USING (true);

-- updated_at auto-update trigger
CREATE OR REPLACE FUNCTION set_tarefas_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  -- Auto-fill data_finalizacao when status becomes Finalizado and it's empty
  IF NEW.status = 'Finalizado' AND NEW.data_finalizacao IS NULL THEN
    NEW.data_finalizacao = now();
  END IF;
  -- Clear data_finalizacao when status leaves Finalizado
  IF NEW.status <> 'Finalizado' AND NEW.data_finalizacao IS NOT NULL THEN
    NEW.data_finalizacao = NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tarefas_updated_at ON tarefas;
CREATE TRIGGER trg_tarefas_updated_at
  BEFORE UPDATE ON tarefas
  FOR EACH ROW
  EXECUTE FUNCTION set_tarefas_updated_at();
