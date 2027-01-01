// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('el documento compartido no muestra una segunda entrada de Dico', () => {
  const html = readFileSync('index.html', 'utf8');
  expect(html).not.toMatch(/(?:dico-entrada|entrada-landing\.css|Preparando Dico)/);
  expect(html).toContain('<div id="root">');
  expect(html).toContain('<script type="module" src="/src/main.jsx"></script>');
});
