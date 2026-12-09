# Project memory

## Product intent & audience

- Facility/accommodation management dashboard (Brazilian Portuguese UI).
- Users track operational tasks, essential services, occupancy, utility meter readings, and budgets (Orçamentos).
- Daily meter input with automatic consumption calculation is a core workflow.
- Orçamentos: create budgets with description, optional value in reais, and file attachments (multiple files, up to 20 MB each); attachments downloadable per file and individually removable.

## Brand personality & voice

- Practical, operations-focused tone; labels and UI text in Portuguese (pt-BR).
- Clean, professional dashboard aesthetic — beautiful, production-worthy, not generic.

## Visual design & UX direction

- Tab-based main navigation; each tab maps to a feature module.
- Month-filter pattern: a filter bar with one button per month that has data ("Dez/25") plus a "Todos" option, placed between summary cards and the chart; filters cascade to cards, chart, and tables.
- "Leitura Água e Gás": consumption summary cards and monthly chart share one row on desktop (cards stacked in narrow left column, chart filling remaining space); on mobile cards go side-by-side on top, chart below.
- Orçamentos uses a modal form for creation, list view showing attachments with name/size and download button, clickable status (Pendente → Aprovado/Recusado), and edit/delete actions.
- Tech: Vite + React (JSX), Tailwind CSS, Lucide React icons, `@/` path alias for `src/`; Supabase for database, file storage (bucket for attachments), and real-time updates.

## Decisions, constraints & rationale

- Removed standalone Water/Gas Consumption tabs and their files — redundant with "Leitura Água e Gás", which retains daily meter entry and auto-calculated consumption.
- Remaining tabs: Tarefas, Serviços Essenciais, Painel de Ocupação, Leitura Água e Gás, Orçamentos.
- "Leitura Água e Gás" month filter drives totals, chart, all three tables, and PDF report generation; report header shows the period ("Dezembro de 2025"); no selection = full period.
- User favors compact side-by-side layouts over stacked full-width sections.
- `formatarMesLongo` helper lives in `leituraDiaria.ts` — shared formatting utilities belong there.
- Deleting an Orçamento also deletes its attachments; attachment storage tied to record lifecycle.
- Verified no orphaned dependencies before deletion; database skill used to create table + storage bucket for Orçamentos.

## Open questions & assumptions

- Assumption: "Leitura Água e Gás" tab sufficiently covers utility tracking without removed consumption menus.
- Unknown: whether historical water/gas consumption reports are still needed elsewhere.
- Unknown: whether Orçamentos needs approval workflow beyond the simple clickable status, or reporting/export features later.