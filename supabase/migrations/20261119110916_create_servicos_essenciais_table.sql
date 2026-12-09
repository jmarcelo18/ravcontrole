/*
# Create servicos_essenciais table — Reserva Alta Vista essential services control (single-tenant, no auth)

1. New Tables
- `servicos_essenciais`
  - `id` (uuid, primary key) — identificador único do serviço
  - `tipo_servico` (text, not null) — tipo do serviço prestado (ex.: Dedetização, Elevadores, Sistemas de Prevenção a Incêndio, etc.)
  - `periodicidade_dias` (integer, not null) — intervalo em dias entre visitas/procedimentos (ex.: 30, 60, 90, 180, 365)
  - `ultima_visita` (date, not null) — data da última visita realizada
  - `responsavel` (text, nullable) — empresa ou pessoa responsável pelo serviço
  - `observacoes` (text, nullable) — anotações adicionais sobre o serviço
  - `created_at` (timestamptz, default now()) — data/hora de criação do registro
  - `updated_at` (timestamptz, default now()) — data/hora da última alteração

2. Indexes
- `idx_servicos_ultima_visita` on `ultima_visita` — ordenação por data da última visita
- `idx_servicos_tipo` on `tipo_servico` — filtros por tipo de serviço

3. Automation
- Trigger `set_servicos_updated_at` atualiza `updated_at` automaticamente a cada UPDATE.

4. Security
- Enable RLS on `servicos_essenciais`.
- Single-tenant app SEM login: dados intencionalmente compartilhados/públicos.
- 4 políticas (SELECT/INSERT/UPDATE/DELETE) com `TO anon, authenticated` e `USING (true)` porque
  todos os usuários do painel compartilham o mesmo conjunto de serviços (nenhum requisito de conta/login).
*/

CREATE TABLE IF NOT EXISTS servicos_essenciais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_servico text NOT NULL,
  periodicidade_dias integer NOT NULL CHECK (periodicidade_dias > 0),
  ultima_visita date NOT NULL DEFAULT CURRENT_DATE,
  responsavel text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_servicos_ultima_visita ON servicos_essenciais (ultima_visita);
CREATE INDEX IF NOT EXISTS idx_servicos_tipo ON servicos_essenciais (tipo_servico);

ALTER TABLE servicos_essenciais ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON servicos_essenciais TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_servicos_essenciais" ON servicos_essenciais;
CREATE POLICY "anon_select_servicos_essenciais" ON servicos_essenciais FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_servicos_essenciais" ON servicos_essenciais;
CREATE POLICY "anon_insert_servicos_essenciais" ON servicos_essenciais FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_servicos_essenciais" ON servicos_essenciais;
CREATE POLICY "anon_update_servicos_essenciais" ON servicos_essenciais FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_servicos_essenciais" ON servicos_essenciais;
CREATE POLICY "anon_delete_servicos_essenciais" ON servicos_essenciais FOR DELETE
  TO anon, authenticated USING (true);

-- updated_at auto-update trigger
CREATE OR REPLACE FUNCTION set_servicos_essenciais_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_servicos_essenciais_updated_at ON servicos_essenciais;
CREATE TRIGGER trg_servicos_essenciais_updated_at
  BEFORE UPDATE ON servicos_essenciais
  FOR EACH ROW
  EXECUTE FUNCTION set_servicos_essenciais_updated_at();