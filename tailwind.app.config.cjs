/** CSS compilado do app (app.html monolitico). Mesmo desenho do runtime antigo:
 *  tema padrao do Tailwind + darkMode 'class'. As classes vivem no HTML e nas
 *  strings JS do proprio app.html, por isso o content e so ele.
 *  Se um dia entrar classe montada por pedaco (ex.: `bg-${cor}-500`), ela nao
 *  entra no CSS: usar nome completo na string ou safelist aqui. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app.html'],
  darkMode: 'class',
  theme: { extend: {} },
  plugins: [],
};
