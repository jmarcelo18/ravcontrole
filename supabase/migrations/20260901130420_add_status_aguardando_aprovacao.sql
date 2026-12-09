/*
# Add "Aguardando aprovação" status to tarefas

1. Changes
- Replace the CHECK constraint on tarefas.status to include the new status 'Aguardando aprovação'.
- Valid statuses now: Pendente | Em andamento | Aguardando aprovação | Finalizado
- No data loss: only the constraint is replaced, no columns or rows are touched.

2. Security
- No policy changes. Existing RLS policies remain unchanged.
*/

ALTER TABLE tarefas DROP CONSTRAINT IF EXISTS tarefas_status_check;

ALTER TABLE tarefas ADD CONSTRAINT tarefas_status_check
  CHECK (status IN ('Pendente','Em andamento','Aguardando aprovação','Finalizado'));
