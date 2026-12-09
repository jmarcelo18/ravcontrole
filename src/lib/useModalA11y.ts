import { useEffect } from 'react';

/**
 * Acessibilidade comum a todos os modais:
 * - Esc fecha o modal
 * - trava a rolagem da página de fundo enquanto aberto
 */
export function useModalA11y(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflowAnterior;
    };
  }, [open, onClose]);
}
