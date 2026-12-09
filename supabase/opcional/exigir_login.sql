/*
⚠ NÃO RODE ESTE SCRIPT sem ter acesso ao painel do Supabase e sem antes criar usuários.
  Ele BLOQUEIA o acesso anônimo: se o app estiver sem login, ele para de funcionar.
  Só use junto com VITE_EXIGIR_LOGIN=true.

# Exige login (usuário autenticado) em todas as tabelas e no Storage

ANTES: políticas `TO anon, authenticated USING (true)` → qualquer pessoa com o link do site
(e a chave anon, que fica no JavaScript) podia ler, alterar e apagar tudo.

DEPOIS: só usuários autenticados (Supabase Auth) têm acesso. O papel `anon` perde todo acesso.

COMO USAR
1. Antes de rodar: crie ao menos um usuário em Authentication > Users > Add user
   (marque "Auto Confirm User") e TESTE o login no site.
2. Rode este script no SQL Editor.
3. Em Authentication > Sign In / Providers, DESATIVE "Allow new users to sign up",
   para que só usuários criados por você consigam entrar.

Script idempotente.
*/
DO $$
DECLARE
  r record;
  t text;
  tabelas text[] := ARRAY['tarefas','servicos_essenciais','apartamentos',
                          'leituras_diarias','orcamentos','consumo_agua','consumo_gas'];
BEGIN
  -- remove TODAS as políticas atuais dessas tabelas (as antigas liberavam o papel anon)
  FOR r IN SELECT policyname, tablename FROM pg_policies
           WHERE schemaname = 'public' AND tablename = ANY (tabelas)
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
  END LOOP;

  FOREACH t IN ARRAY tabelas LOOP
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = t) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (true)', 'auth_select_' || t, t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (true)', 'auth_insert_' || t, t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true)', 'auth_update_' || t, t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (true)', 'auth_delete_' || t, t);
    END IF;
  END LOOP;
END $$;

-- Storage: bucket de anexos dos orçamentos
DROP POLICY IF EXISTS "anon_select_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "anon_insert_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "anon_update_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "anon_delete_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "auth_select_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "auth_insert_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "auth_update_orcamentos_anexos" ON storage.objects;
DROP POLICY IF EXISTS "auth_delete_orcamentos_anexos" ON storage.objects;

CREATE POLICY "auth_select_orcamentos_anexos" ON storage.objects FOR SELECT
  TO authenticated USING (bucket_id = 'orcamentos-anexos');
CREATE POLICY "auth_insert_orcamentos_anexos" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'orcamentos-anexos');
CREATE POLICY "auth_update_orcamentos_anexos" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'orcamentos-anexos') WITH CHECK (bucket_id = 'orcamentos-anexos');
CREATE POLICY "auth_delete_orcamentos_anexos" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'orcamentos-anexos');
