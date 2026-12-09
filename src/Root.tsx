import { Loader2 } from 'lucide-react';
import App from '@/App';
import LoginView from '@/components/LoginView';
import { useSessao } from '@/lib/useSessao';

/**
 * O login é OPCIONAL. Por padrão fica DESLIGADO (o app abre direto, como antes).
 * Para ligar, defina VITE_EXIGIR_LOGIN=true nas variáveis de ambiente e rode a migration
 * de supabase/opcional/ (só faça isso se tiver acesso ao painel do Supabase).
 */
const EXIGIR_LOGIN = import.meta.env.VITE_EXIGIR_LOGIN === 'true';

function AppComLogin() {
  const { sessao, carregando, entrar, sair } = useSessao();

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 size={28} className="text-sky-500 animate-spin" aria-label="Carregando" />
      </div>
    );
  }
  if (!sessao) return <LoginView onEntrar={entrar} />;
  return <App usuarioEmail={sessao.user.email ?? ''} onSair={sair} />;
}

export default function Root() {
  return EXIGIR_LOGIN ? <AppComLogin /> : <App />;
}
