/**
 * Abre o diálogo de impressão (onde se escolhe "Salvar como PDF") para um HTML completo,
 * usando um iframe oculto. Diferente de window.open, não é bloqueado por bloqueadores de pop-up.
 */
export function imprimirHtml(html: string): boolean {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.title = 'Impressão do relatório';
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = iframe.contentDocument ?? win?.document;
  if (!win || !doc) {
    iframe.remove();
    return false;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const limpar = () => window.setTimeout(() => iframe.remove(), 500);
  win.addEventListener('afterprint', limpar);
  // pequeno atraso para o navegador terminar de montar o layout do relatório
  window.setTimeout(() => {
    win.focus();
    win.print();
  }, 300);
  // garantia: remove o iframe mesmo se "afterprint" não disparar
  window.setTimeout(() => iframe.remove(), 5 * 60 * 1000);
  return true;
}
