import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import OrcamentoFormModal from '@/components/OrcamentoFormModal';

const pdf = (nome: string, tamanho = 3) => {
  const f = new File(['x'.repeat(3)], nome, { type: 'application/pdf' });
  if (tamanho !== 3) Object.defineProperty(f, 'size', { value: tamanho });
  return f;
};

/**
 * Simula o FileList "vivo" dos navegadores: depois de `input.value = ''`,
 * `input.files` passa a vir vazio. Foi isso que quebrava o anexo de arquivos.
 */
function selecionarComFileListVivo(input: HTMLInputElement, arquivos: File[]) {
  const fileList = [...arquivos]; // mesmo objeto o tempo todo, como o FileList real
  Object.defineProperty(input, 'files', { configurable: true, get: () => fileList });
  Object.defineProperty(input, 'value', {
    configurable: true,
    get: () => '',
    set: (v: string) => { if (v === '') fileList.length = 0; }, // limpar o input esvazia a MESMA lista
  });
  fireEvent.change(input);
}

const montar = () =>
  render(<OrcamentoFormModal open editando={null} onClose={() => {}} onSave={vi.fn()} />);

describe('OrcamentoFormModal – anexos', () => {
  it('REGRESSÃO: arquivos escolhidos entram na lista mesmo com o input sendo limpo', async () => {
    const { container } = montar();
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    const textarea = screen.getByPlaceholderText(/Descreva o orçamento/);
    // Duas atualizações no mesmo lote: o React então adia a função do setState para o
    // render (comportamento do navegador real), depois de `input.value = ''` ter rodado.
    act(() => {
      fireEvent.change(textarea, { target: { value: 'reforma' } });
      selecionarComFileListVivo(input, [pdf('a.pdf'), pdf('b.pdf')]);
    });
    expect(await screen.findByText('a.pdf')).toBeTruthy();
    expect(screen.getByText('b.pdf')).toBeTruthy();
  });

  it('não duplica o mesmo arquivo escolhido duas vezes', async () => {
    const { container } = montar();
    const input = container.querySelector('input[type=file]')!;
    const f = pdf('a.pdf');
    fireEvent.change(input, { target: { files: [f] } });
    fireEvent.change(input, { target: { files: [f] } });
    expect(container.querySelectorAll('ul li')).toHaveLength(1);
  });

  it('recusa arquivo acima de 20 MB e avisa', async () => {
    const { container } = montar();
    const input = container.querySelector('input[type=file]')!;
    fireEvent.change(input, { target: { files: [pdf('grande.pdf', 21 * 1024 * 1024)] } });
    expect(container.querySelectorAll('ul li')).toHaveLength(0);
    expect(await screen.findByText(/acima de 20 MB/)).toBeTruthy();
  });

  it('Esc fecha o modal', async () => {
    const onClose = vi.fn();
    render(<OrcamentoFormModal open editando={null} onClose={onClose} onSave={vi.fn()} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('expõe role="dialog"', () => {
    montar();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
