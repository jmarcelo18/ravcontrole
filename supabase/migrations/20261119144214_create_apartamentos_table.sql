/*
# Create apartamentos table — Painel de Ocupação (single-tenant, no auth)

1. New Tables
- `apartamentos`
  - `id` (uuid, primary key) — identificador único do apartamento
  - `torre` (text, not null) — torre do apartamento: 'Acqua' ou 'Natura'
  - `numero` (text, not null) — número do apartamento (ex.: 11, 12, 13, 14, 21, ..., 264)
  - `andar` (integer, not null) — número do andar (1 a 26 para Acqua, 1 a 25 para Natura)
  - `status` (text, not null, default 'Vazio') — situação: 'Vazio' | 'Morando' | 'Reforma'
  - `mobilidade_reduzida` (boolean, not null, default false) — indica se há moradores com mobilidade reduzida
  - `observacoes` (text, nullable) — anotações adicionais sobre o apartamento
  - `created_at` (timestamptz, default now()) — data/hora de criação
  - `updated_at` (timestamptz, default now()) — data/hora da última alteração
  - Unique constraint on (torre, numero)

2. Seed Data
- Gera automaticamente os 204 apartamentos:
  - Torre Acqua: 26 andares × 4 apartamentos = 104 apartamentos (11-14, 21-24, ..., 261-264)
  - Torre Natura: 25 andares × 4 apartamentos = 100 apartamentos (11-14, 21-24, ..., 251-254)
  - Todos começam com status 'Vazio' e mobilidade_reduzida = false

3. Indexes
- `idx_apartamentos_torre` on `torre`
- `idx_apartamentos_status` on `status`
- `idx_apartamentos_torre_andar` on (torre, andar)

4. Automation
- Trigger `set_apartamentos_updated_at` atualiza `updated_at` automaticamente a cada UPDATE.

5. Security
- Enable RLS on `apartamentos`.
- Single-tenant app SEM login: dados intencionalmente compartilhados/públicos.
- 4 políticas (SELECT/INSERT/UPDATE/DELETE) com `TO anon, authenticated`.
*/

CREATE TABLE IF NOT EXISTS apartamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  torre text NOT NULL CHECK (torre IN ('Acqua','Natura')),
  numero text NOT NULL,
  andar integer NOT NULL CHECK (andar > 0),
  status text NOT NULL DEFAULT 'Vazio'
    CHECK (status IN ('Vazio','Morando','Reforma')),
  mobilidade_reduzida boolean NOT NULL DEFAULT false,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (torre, numero)
);

CREATE INDEX IF NOT EXISTS idx_apartamentos_torre ON apartamentos (torre);
CREATE INDEX IF NOT EXISTS idx_apartamentos_status ON apartamentos (status);
CREATE INDEX IF NOT EXISTS idx_apartamentos_torre_andar ON apartamentos (torre, andar);

ALTER TABLE apartamentos ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON apartamentos TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_apartamentos" ON apartamentos;
CREATE POLICY "anon_select_apartamentos" ON apartamentos FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_apartamentos" ON apartamentos;
CREATE POLICY "anon_insert_apartamentos" ON apartamentos FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_apartamentos" ON apartamentos;
CREATE POLICY "anon_update_apartamentos" ON apartamentos FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_apartamentos" ON apartamentos;
CREATE POLICY "anon_delete_apartamentos" ON apartamentos FOR DELETE
  TO anon, authenticated USING (true);

-- updated_at auto-update trigger
CREATE OR REPLACE FUNCTION set_apartamentos_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_apartamentos_updated_at ON apartamentos;
CREATE TRIGGER trg_apartamentos_updated_at
  BEFORE UPDATE ON apartamentos
  FOR EACH ROW
  EXECUTE FUNCTION set_apartamentos_updated_at();

-- Seed: generate all 204 apartments if the table is empty
DO $$
DECLARE
  torre text;
  max_andar integer;
  andar integer;
  unidade integer;
  numero_text text;
  count_existing integer;
BEGIN
  SELECT COUNT(*) INTO count_existing FROM apartamentos;
  IF count_existing > 0 THEN RETURN; END IF;

  -- Torre Acqua: 26 andares
  torre := 'Acqua';
  max_andar := 26;
  FOR andar IN 1..max_andar LOOP
    FOR unidade IN 1..4 LOOP
      numero_text := (andar * 10 + unidade)::text;
      INSERT INTO apartamentos (torre, numero, andar, status, mobilidade_reduzida)
      VALUES (torre, numero_text, andar, 'Vazio', false);
    END LOOP;
  END LOOP;

  -- Torre Natura: 25 andares
  torre := 'Natura';
  max_andar := 25;
  FOR andar IN 1..max_andar LOOP
    FOR unidade IN 1..4 LOOP
      numero_text := (andar * 10 + unidade)::text;
      INSERT INTO apartamentos (torre, numero, andar, status, mobilidade_reduzida)
      VALUES (torre, numero_text, andar, 'Vazio', false);
    END LOOP;
  END LOOP;
END;
$$;