/*
# Add responsavel column to tarefas

1. Changes
- New column `responsavel` (text, nullable) on `tarefas` — identifies who will handle the task.
- Nullable so existing rows remain valid; new tasks may or may not specify a responsible person.
- No data loss: only an additive column is created.

2. Security
- No policy changes. Existing RLS policies remain unchanged.
*/

ALTER TABLE tarefas
  ADD COLUMN IF NOT EXISTS responsavel text;
