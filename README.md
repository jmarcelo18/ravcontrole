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

## Banco de dados (Supabase)
As migrations ficam em `supabase/migrations` (rodar em ordem no **SQL Editor** ao criar um banco novo).
`..._enable_realtime.sql` é opcional: liga as atualizações em tempo real entre vários usuários.
Sem ela o app funciona normalmente; só não atualiza sozinho quando *outra pessoa* altera algo (basta recarregar).

## Login (opcional, DESLIGADO por padrão)
O app abre direto, sem login. O código de login existe, mas só liga com `VITE_EXIGIR_LOGIN=true`.

> ⚠ Sem login, quem tiver o link do site consegue ler e alterar os dados. Para proteger sem mexer no banco,
> coloque o site atrás de um controle de acesso do host (ex.: **Cloudflare Access**, grátis até 50 usuários,
> com código por e-mail) ou não divulgue o link.

Para ligar o login de verdade (exige acesso ao painel do Supabase):
1. **Authentication → Users → Add user** (marque *Auto Confirm User*) e crie os usuários.
2. Defina `VITE_EXIGIR_LOGIN=true` no host, publique e confirme que o login funciona.
3. Só então rode `supabase/opcional/exigir_login.sql` (bloqueia o acesso anônimo ao banco).
4. Desative **Allow new users to sign up** em Authentication → Sign In / Providers.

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
  Root.tsx            porta de entrada (login opcional → app)
  App.tsx             abas e tarefas
  components/         telas e modais
  lib/                serviços do Supabase, exportação de relatórios, utilitários
  types/              tipos e regras de negócio (ex.: cálculo de consumo)
  __tests__/          testes automatizados
supabase/migrations/  esquema do banco
supabase/opcional/    scripts que NÃO devem rodar sem acesso ao painel (ex.: exigir login)
```
