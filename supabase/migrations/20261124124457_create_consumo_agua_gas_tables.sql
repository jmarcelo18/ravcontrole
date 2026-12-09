/*
# Create consumo_agua and consumo_gas tables — Reserva Alta Vista (single-tenant, no auth)

1. New Tables
- `consumo_agua`
  - `id` (uuid, primary key)
  - `ano_mes` (text, not null) — formato 'YYYY-MM' (ex.: 2026-11). Unique.
  - `aavj_m3` (numeric, not null) — consumo em m³ da AAVJ
  - `aavj_valor` (numeric, not null) — valor da conta em reais da AAVJ
  - `reserva_m3` (numeric, not null) — consumo em m³ do Reserva
  - `reserva_valor` (numeric, not null) — valor da conta em reais do Reserva
  - `observacoes` (text, nullable)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

- `consumo_gas`
  - `id` (uuid, primary key)
  - `ano_mes` (text, not null) — formato 'YYYY-MM'. Unique.
  - `consumo_m3` (numeric, not null) — consumo em m³
  - `valor_reais` (numeric, not null) — valor da conta em reais
  - `observacoes` (text, nullable)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

2. Indexes
- `idx_consumo_agua_ano_mes` on `ano_mes`
- `idx_consumo_gas_ano_mes` on `ano_mes`

3. Automation
- Triggers `set_consumo_agua_updated_at` e `set_consumo_gas_updated_at`.

4. Security
- RLS enabled on both tables.
- Single-tenant, no auth: 4 policies each with `TO anon, authenticated`, `USING (true)`.
*/

CREATE TABLE IF NOT EXISTS consumo_agua (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ano_mes text NOT NULL,
  aavj_m3 numeric NOT NULL DEFAULT 0,
  aavj_valor numeric NOT NULL DEFAULT 0,
  reserva_m3 numeric NOT NULL DEFAULT 0,
  reserva_valor numeric NOT NULL DEFAULT 0,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ano_mes)
);

CREATE INDEX IF NOT EXISTS idx_consumo_agua_ano_mes ON consumo_agua (ano_mes);

ALTER TABLE consumo_agua ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON consumo_agua TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_consumo_agua" ON consumo_agua;
CREATE POLICY "anon_select_consumo_agua" ON consumo_agua FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_consumo_agua" ON consumo_agua;
CREATE POLICY "anon_insert_consumo_agua" ON consumo_agua FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_consumo_agua" ON consumo_agua;
CREATE POLICY "anon_update_consumo_agua" ON consumo_agua FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_consumo_agua" ON consumo_agua;
CREATE POLICY "anon_delete_consumo_agua" ON consumo_agua FOR DELETE
  TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION set_consumo_agua_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS trg_consumo_agua_updated_at ON consumo_agua;
CREATE TRIGGER trg_consumo_agua_updated_at BEFORE UPDATE ON consumo_agua
  FOR EACH ROW EXECUTE FUNCTION set_consumo_agua_updated_at();

CREATE TABLE IF NOT EXISTS consumo_gas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ano_mes text NOT NULL,
  consumo_m3 numeric NOT NULL DEFAULT 0,
  valor_reais numeric NOT NULL DEFAULT 0,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ano_mes)
);

CREATE INDEX IF NOT EXISTS idx_consumo_gas_ano_mes ON consumo_gas (ano_mes);

ALTER TABLE consumo_gas ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON consumo_gas TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_consumo_gas" ON consumo_gas;
CREATE POLICY "anon_select_consumo_gas" ON consumo_gas FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_consumo_gas" ON consumo_gas;
CREATE POLICY "anon_insert_consumo_gas" ON consumo_gas FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_consumo_gas" ON consumo_gas;
CREATE POLICY "anon_update_consumo_gas" ON consumo_gas FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_consumo_gas" ON consumo_gas;
CREATE POLICY "anon_delete_consumo_gas" ON consumo_gas FOR DELETE
  TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION set_consumo_gas_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS trg_consumo_gas_updated_at ON consumo_gas;
CREATE TRIGGER trg_consumo_gas_updated_at BEFORE UPDATE ON consumo_gas
  FOR EACH ROW EXECUTE FUNCTION set_consumo_gas_updated_at();