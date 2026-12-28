const $ = s => document.querySelector(s);
const toggle = $('#toggle');
const menu = open => toggle.setAttribute('aria-expanded', String(open));
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => { if (!toggle.contains(e.target)) menu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    menu(false);
    toggle.focus();
  }
});
matchMedia('(max-width: 760px)').onchange = () => menu(false);
const steps = [
  $('figcaption span').textContent,
  'Ejecuta las pruebas, recorre la interfaz y abre el PR con los resultados.',
  'Revisa el diff y publica sus hallazgos sobre el commit exacto.',
  'Fusiona los cambios en un commit si pasan los controles y las aprobaciones exigidas.',
  'Compara el resultado con lo revisado antes de borrar la rama local y remota.'
];
const buttons = document.querySelectorAll('.steps button');
buttons.forEach((button, i) => {
  button.onclick = () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    $('figcaption b').textContent = button.getAttribute('aria-label');
    $('figcaption span').textContent = steps[i];
  };
});
$('#copy').onclick = async () => {
  const code = $('.command code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    $('small').textContent = 'Comando copiado. Pégalo en tu terminal.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('small').textContent = 'Copia el texto seleccionado con Ctrl+C o ⌘C.';
  }
};
