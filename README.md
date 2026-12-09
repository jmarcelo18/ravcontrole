# Reserva Alta Vista — Gestão Residencial

Painel de gestão do condomínio: **Tarefas**, **Serviços Essenciais**, **Painel de Ocupação**,
**Leitura Água e Gás** e **Orçamentos** (com anexos).

**Stack:** React 18 · Vite · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage, Realtime)

## Rodar localmente
```bash
npm install
cp .env.example .env     # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

## Scripts
| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | gera a versão de produção em `dist/` |
| `npm test` | testes automatizados (Vitest) |
| `npm run lint` / `npm run typecheck` | análise estática |

## Banco de dados (Supabase) — ordem das migrations
Rode os arquivos de `supabase/migrations` em ordem no **SQL Editor**. Os dois últimos são novos:

1. `..._enable_realtime.sql` — liga as atualizações em tempo real nas tabelas.
2. `..._require_login.sql` — **exige login** em todas as tabelas e no Storage.

### Ativando o login (importante antes de divulgar o site)
1. Supabase → **Authentication → Users → Add user** (marque *Auto Confirm User*). Crie um usuário por pessoa.
2. Abra o site e confirme que o login funciona.
3. Rode `..._require_login.sql` no SQL Editor.
4. Em **Authentication → Sign In / Providers**, desative **Allow new users to sign up**.

Sem o passo 3, o login só esconde a tela: o banco continuaria aberto a quem tiver a chave pública.

## Publicar na web (Netlify, Vercel ou Cloudflare Pages)
1. Envie o projeto para um repositório no GitHub.
2. No host, importe o repositório com:
   - **Build command:** `npm run build`
   - **Publish / output directory:** `dist`
   - **Variáveis de ambiente:** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
     (devem existir *antes* do build, pois o Vite as embute no código).
3. Cada `git push` na branch `main` publica uma nova versão automaticamente.

## Estrutura
```
src/
  Root.tsx            porta de entrada (login → app)
  App.tsx             abas e tarefas
  components/         telas e modais
  lib/                serviços do Supabase, exportação de relatórios, utilitários
  types/              tipos e regras de negócio (ex.: cálculo de consumo)
  __tests__/          testes automatizados
supabase/migrations/  esquema do banco e políticas de segurança
```
