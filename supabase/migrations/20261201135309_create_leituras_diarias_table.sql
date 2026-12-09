/*
# Create leituras_diarias table — daily meter readings (single-tenant, no auth)

1. New Tables
- `leituras_diarias`
  - `id` (uuid, primary key)
  - `data` (date, not null) — data da leitura
  - `tipo` (text, not null) — 'agua' (hidrômetro) ou 'gas' (medidor de gás)
  - `equipamento` (text, not null) — identificação do equipamento: 'Hidrômetro' para água; para gás, o número do medidor (ex.: 'Medidor 1' ou o número de série digitado pelo usuário)
  - `leitura` (numeric, not null) — valor da leitura do medidor em m³
  - `observacoes` (text, nullable)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())
  - Unique constraint on (data, tipo, equipamento) — uma leitura por equipamento por dia

2. Indexes
- `idx_leituras_diarias_data` on `data`
- `idx_leituras_diarias_tipo` on `tipo`
- `idx_leituras_diarias_equipamento` on (tipo, equipamento, data)

3. Automation
- Trigger `set_leituras_diarias_updated_at` atualiza `updated_at` a cada UPDATE.

4. Security
- RLS enabled.
- Single-tenant sem login: 4 políticas com `TO anon, authenticated`, `USING (true)`.
- O cálculo do consumo diário é feito no frontend: consumo = leitura do dia − leitura do dia anterior do mesmo equipamento (se houver).
*/

CREATE TABLE IF NOT EXISTS leituras_diarias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data date NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('agua','gas')),
  equipamento text NOT NULL,
  leitura numeric NOT NULL DEFAULT 0,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (data, tipo, equipamento)
);

CREATE INDEX IF NOT EXISTS idx_leituras_diarias_data ON leituras_diarias (data);
CREATE INDEX IF NOT EXISTS idx_leituras_diarias_tipo ON leituras_diarias (tipo);
CREATE INDEX IF NOT EXISTS idx_leituras_diarias_equipamento ON leituras_diarias (tipo, equipamento, data);

ALTER TABLE leituras_diarias ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON leituras_diarias TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_leituras_diarias" ON leituras_diarias;
CREATE POLICY "anon_select_leituras_diarias" ON leituras_diarias FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_leituras_diarias" ON leituras_diarias;
CREATE POLICY "anon_insert_leituras_diarias" ON leituras_diarias FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_leituras_diarias" ON leituras_diarias;
CREATE POLICY "anon_update_leituras_diarias" ON leituras_diarias FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_leituras_diarias" ON leituras_diarias;
CREATE POLICY "anon_delete_leituras_diarias" ON leituras_diarias FOR DELETE
  TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION set_leituras_diarias_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS trg_leituras_diarias_updated_at ON leituras_diarias;
CREATE TRIGGER trg_leituras_diarias_updated_at BEFORE UPDATE ON leituras_diarias
  FOR EACH ROW EXECUTE FUNCTION set_leituras_diarias_updated_at();