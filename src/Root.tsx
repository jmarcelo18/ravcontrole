import { Loader2 } from 'lucide-react';
import App from '@/App';
import LoginView from '@/components/LoginView';
import { useSessao } from '@/lib/useSessao';

/** Porta de entrada: só monta o app (e só então busca dados) com usuário autenticado. */
export default function Root() {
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
