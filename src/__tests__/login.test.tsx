import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import LoginView from '@/components/LoginView';
import ConfirmDialog from '@/components/ConfirmDialog';
import { traduzirErroLogin } from '@/lib/useSessao';

describe('LoginView', () => {
  it('envia e-mail e senha digitados', async () => {
    const onEntrar = vi.fn().mockResolvedValue(undefined);
    render(<LoginView onEntrar={onEntrar} />);
    await userEvent.type(screen.getByLabelText('E-mail'), 'sindico@reserva.com');
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123');
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }));
    expect(onEntrar).toHaveBeenCalledWith('sindico@reserva.com', 'segredo123');
  });

  it('exige e-mail e senha', async () => {
    const onEntrar = vi.fn();
    render(<LoginView onEntrar={onEntrar} />);
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }));
    expect(onEntrar).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toMatch(/Informe e-mail e senha/);
  });

  it('mostra o erro devolvido pelo servidor', async () => {
    const onEntrar = vi.fn().mockRejectedValue(new Error('E-mail ou senha incorretos.'));
    render(<LoginView onEntrar={onEntrar} />);
    await userEvent.type(screen.getByLabelText('E-mail'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Senha'), 'errada');
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/incorretos/);
  });
});

describe('traduzirErroLogin', () => {
  it('traduz credenciais inválidas', () => {
    expect(traduzirErroLogin('Invalid login credentials')).toBe('E-mail ou senha incorretos.');
  });
  it('não vaza mensagens técnicas desconhecidas', () => {
    expect(traduzirErroLogin('xyz internal 500')).toBe('Não foi possível entrar. Tente novamente.');
  });
});

describe('ConfirmDialog', () => {
  it('Esc cancela', async () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="Excluir" message="Certeza?" onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});
