/*
# Habilita Realtime nas tabelas do app

As migrations anteriores não adicionaram as tabelas à publicação `supabase_realtime`,
então as assinaturas `postgres_changes` do front-end podem não receber eventos.
Script idempotente: pode ser executado mais de uma vez.
*/
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['tarefas','servicos_essenciais','apartamentos','leituras_diarias','orcamentos']
  LOOP
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename=t)
       AND NOT EXISTS (SELECT 1 FROM pg_publication_tables
                       WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename=t) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;
