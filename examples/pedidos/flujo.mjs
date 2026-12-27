// Flujo de ejemplo: error, recuperación, camino feliz y persistencia.
// ROTO=1 abre la variante con un aviso que tapa el formulario.
const path = process.env.ROTO ? '?roto' : '';
const texto = (s) => `document.querySelector('${s}').textContent`;

export default async ({ go, size, click, type, key, js, check, shot, layout }) => {
  await layout(path);
  await size(390);
  await go(path);
  await js('localStorage.clear()');
  await go(path);
  check('empieza vacío', await js(`!document.querySelector('#vacio').hidden`));

  if (!check('el botón Agregar se puede tocar', await click('#agregar'))) { await shot('boton-tapado'); return; }
  check('avisa si falta información', (await js(texto('#error'))).includes('cantidad mayor que cero'));
  await shot('error');

  await type('#sabor', 'ají de gallina');
  await type('#cantidad', '3');
  await click('#agregar');
  check('agrega el pedido y borra el error', (await js(texto('#lista'))) === '3 de ají de gallina' && (await js(texto('#error'))) === '');

  await type('#sabor', 'carne');
  await type('#cantidad', '2');
  await key('Enter');
  check('también se envía con Enter', await js(`document.querySelectorAll('#lista li').length === 2`));

  await go(path);
  check('el pedido sigue ahí al recargar', await js(`document.querySelectorAll('#lista li').length === 2 && document.querySelector('#vacio').hidden`));
  await shot('pedido');
};
