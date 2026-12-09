/*
# Create orcamentos table and storage bucket for attachments

1. New Tables
- `orcamentos`
  - `id` (uuid, primary key)
  - `descricao` (text, not null) — descrição do orçamento
  - `valor` (numeric, nullable) — valor do orçamento em reais (opcional)
  - `status` (text, not null, default 'Pendente') — 'Pendente' | 'Aprovado' | 'Recusado'
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

2. Storage
- Bucket `orcamentos-anexos` (privado) para os arquivos anexados.
- Objeto segue o padrão `{orcamento_id}/{filename}`.
- Políticas de storage para anon + authenticated (app single-tenant sem login):
  SELECT, INSERT, UPDATE, DELETE no bucket.
- Bucket criado de forma idempotente via INSERT ... ON CONFLICT.

3. Security
- RLS enabled on `orcamentos`.
- Single-tenant sem login: 4 políticas com `TO anon, authenticated`, `USING (true)`.
*/

CREATE TABLE IF NOT EXISTS orcamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  descricao text NOT NULL,
  valor numeric,
  status text NOT NULL DEFAULT 'Pendente'
    CHECK (status IN ('Pendente','Aprovado','Recusado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE orcamentos ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON orcamentos TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_orcamentos" ON orcamentos;
CREATE POLICY "anon_select_orcamentos" ON orcamentos FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_orcamentos" ON orcamentos;
CREATE POLICY "anon_insert_orcamentos" ON orcamentos FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_orcamentos" ON orcamentos;
CREATE POLICY "anon_update_orcamentos" ON orcamentos FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_orcamentos" ON orcamentos;
CREATE POLICY "anon_delete_orcamentos" ON orcamentos FOR DELETE
  TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION set_orcamentos_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS trg_orcamentos_updated_at ON orcamentos;
CREATE TRIGGER trg_orcamentos_updated_at BEFORE UPDATE ON orcamentos
  FOR EACH ROW EXECUTE FUNCTION set_orcamentos_updated_at();

-- Storage bucket (private) — idempotent insert
INSERT INTO storage.buckets (id, name, public)
VALUES ('orcamentos-anexos', 'orcamentos-anexos', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "anon_select_orcamentos_anexos" ON storage.objects;
CREATE POLICY "anon_select_orcamentos_anexos" ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'orcamentos-anexos');

DROP POLICY IF EXISTS "anon_insert_orcamentos_anexos" ON storage.objects;
CREATE POLICY "anon_insert_orcamentos_anexos" ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'orcamentos-anexos');

DROP POLICY IF EXISTS "anon_update_orcamentos_anexos" ON storage.objects;
CREATE POLICY "anon_update_orcamentos_anexos" ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'orcamentos-anexos')
  WITH CHECK (bucket_id = 'orcamentos-anexos');

DROP POLICY IF EXISTS "anon_delete_orcamentos_anexos" ON storage.objects;
CREATE POLICY "anon_delete_orcamentos_anexos" ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'orcamentos-anexos');