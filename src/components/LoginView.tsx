import { useState } from 'react';
import { LogIn, Loader2, AlertCircle } from 'lucide-react';
import LogoMark from '@/components/LogoMark';

interface LoginViewProps {
  onEntrar: (email: string, senha: string) => Promise<void>;
}

export default function LoginView({ onEntrar }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha.');
      return;
    }
    setEntrando(true);
    setErro(null);
    try {
      await onEntrar(email, senha);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setEntrando(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl ring-1 ring-slate-200 overflow-hidden">
        <div className="px-8 pt-8 pb-2 text-center">
          <div className="w-44 h-16 mx-auto flex items-center justify-center">
            <LogoMark className="w-full h-full" label="Reserva Alta Vista" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-800 tracking-tight">RESERVA ALTA VISTA</h1>
          <p className="text-sm text-slate-500">Gestão Residencial · acesso restrito</p>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">E-mail</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
            />
          </div>
          <div>
            <label htmlFor="login-senha" className="block text-sm font-medium text-slate-700 mb-1.5">Senha</label>
            <input
              id="login-senha"
              type="password"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
            />
          </div>

          {erro && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={entrando}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {entrando ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
            {entrando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
