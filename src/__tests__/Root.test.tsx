import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/App', () => ({ default: () => <div>APP-ABERTO</div> }));
vi.mock('@/lib/useSessao', () => ({
  useSessao: () => ({ sessao: null, carregando: false, entrar: vi.fn(), sair: vi.fn() }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('Root (login opcional)', () => {
  it('por padrão abre o app direto, SEM tela de login', async () => {
    vi.stubEnv('VITE_EXIGIR_LOGIN', '');
    const { default: Root } = await import('@/Root');
    render(<Root />);
    expect(screen.getByText('APP-ABERTO')).toBeTruthy();
    expect(screen.queryByText(/acesso restrito/)).toBeNull();
  });

  it('com VITE_EXIGIR_LOGIN=true e sem sessão, mostra o login', async () => {
    vi.stubEnv('VITE_EXIGIR_LOGIN', 'true');
    const { default: Root } = await import('@/Root');
    render(<Root />);
    expect(screen.getByText(/acesso restrito/)).toBeTruthy();
    expect(screen.queryByText('APP-ABERTO')).toBeNull();
  });
});
