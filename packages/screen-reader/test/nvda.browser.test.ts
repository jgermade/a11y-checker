import { afterEach, describe, expect, it } from 'vitest';
import { announceNvda } from '../src/index.js';

function render(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body;
}

function el(selector: string): Element {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`No element matches ${selector}`);
  return element;
}

const speech = (selector: string) => announceNvda(el(selector))?.speech;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('announceNvda', () => {
  it('announces role then name for controls', () => {
    render(`
      <a id="link" href="/">Home</a>
      <button id="button">Send</button>
      <h2 id="h2">Prices</h2>
      <div id="h4" role="heading" aria-level="4">Small print</div>
      <img id="img" src="data:," alt="Company logo">
    `);
    expect(speech('#link')).toBe('link, Home');
    expect(speech('#button')).toBe('button, Send');
    expect(speech('#h2')).toBe('heading, level 2, Prices');
    expect(speech('#h4')).toBe('heading, level 4, Small print');
    expect(speech('#img')).toBe('graphic, Company logo');
  });

  it('reports a missing name: only the role is announced', () => {
    render(`
      <button id="icon"><svg aria-hidden="true"></svg></button>
      <a id="empty" href="/"></a>
      <input id="field" type="text">
    `);
    const icon = announceNvda(el('#icon'));
    expect(icon).toMatchObject({
      language: 'en',
      role: 'button',
      name: '',
      speech: 'button',
      missingName: true,
    });
    expect(speech('#empty')).toBe('link');
    expect(announceNvda(el('#field'))).toMatchObject({
      speech: 'edit',
      missingName: true,
    });
  });

  it('announces form field states, values and descriptions', () => {
    render(`
      <label for="email">Email</label>
      <input id="email" type="email" required aria-invalid="true" aria-describedby="hint">
      <span id="hint">We never share it</span>
      <label><input id="terms" type="checkbox"> I agree</label>
      <label><input id="news" type="checkbox" checked> News</label>
      <label>Country <select id="country"><option>Spain</option><option>France</option></select></label>
      <button id="off" disabled>Pay</button>
      <textarea id="notes" aria-label="Notes" readonly>Hi</textarea>
    `);
    expect(speech('#email')).toBe('edit, required, invalid entry, Email, We never share it');
    expect(speech('#terms')).toBe('check box, not checked, I agree');
    expect(speech('#news')).toBe('check box, checked, News');
    expect(speech('#country')).toBe('combo box, Country, Spain');
    expect(speech('#off')).toBe('button, unavailable, Pay');
    expect(speech('#notes')).toBe('edit, multi line, read only, Notes, Hi');
  });

  it('announces ARIA widget states', () => {
    render(`
      <button id="toggle" aria-pressed="true">Bold</button>
      <button id="menu" aria-haspopup="menu" aria-expanded="false">Options</button>
      <a id="current" href="/" aria-current="page">Home</a>
      <div role="tablist"><div id="tab" role="tab" aria-selected="true">Overview</div></div>
      <details><summary id="summary">More</summary>Text</details>
    `);
    expect(speech('#toggle')).toBe('toggle button, pressed, Bold');
    expect(speech('#menu')).toBe('menu button, collapsed, submenu, Options');
    expect(speech('#current')).toBe('link, current page, Home');
    expect(speech('#tab')).toBe('tab, selected, Overview');
    expect(speech('#summary')).toMatch(/collapsed, More$/);
    render(`
      <button id="switch" role="switch" aria-checked="true">Wi-Fi</button>
      <label>Volume <input id="range" type="range" value="30"></label>
    `);
    expect(speech('#switch')).toBe('switch, on, Wi-Fi');
    expect(speech('#range')).toBe('slider, Volume, 30');
    expect(announceNvda(el('#switch'), { language: 'es' })?.speech).toBe(
      'conmutador, activado, Wi-Fi',
    );
    render(`
      <div id="alert" role="alert">Saved</div>
      <div id="dialog" role="dialog" aria-label="Settings"><p>Body</p></div>
      <div id="progress" role="progressbar" aria-label="Upload" aria-valuenow="40"></div>
    `);
    // Checked against real NVDA: no role for alerts in browse mode, role first for
    // dialogs, name first for progress bars.
    expect(speech('#alert')).toBe('Saved');
    expect(speech('#dialog')).toBe('dialog, Settings');
    expect(speech('#progress')).toBe('Upload, progress bar, 40');
  });

  it('announces landmarks with the name first', () => {
    render(`
      <nav id="nav" aria-label="Main menu"><a href="/">Home</a></nav>
      <main id="main"><p>Text</p></main>
      <section id="unnamed"><p>Hello</p></section>
      <section id="named" aria-label="News"><p>Hello</p></section>
    `);
    expect(speech('#nav')).toBe('Main menu, navigation landmark');
    expect(speech('#main')).toBe('main landmark');
    expect(speech('#named')).toBe('News, region');
    // Not a landmark without a name: NVDA reads its text.
    expect(speech('#unnamed')).toBe('Hello');
  });

  it('counts list items and table rows and columns', () => {
    render(`
      <ul id="list"><li>A</li><li>B</li><li hidden>C</li></ul>
      <table id="table">
        <tr><th>Name</th><th>Price</th></tr>
        <tr><td>Tea</td><td>2</td></tr>
        <tr><td colspan="2">Total</td></tr>
      </table>
    `);
    expect(speech('#list')).toBe('list with 2 items');
    expect(speech('#table')).toBe('table with 3 rows and 2 columns');
    render('<ul id="single"><li>A</li></ul>');
    expect(speech('#single')).toBe('list with 1 item');
  });

  it('is silent for hidden and presentational elements', () => {
    render(`
      <img id="decorative" src="data:," alt="">
      <button id="hidden" aria-hidden="true">X</button>
      <div id="none" style="display:none">Text</div>
      <div id="empty"></div>
    `);
    for (const id of ['#decorative', '#hidden', '#none', '#empty']) {
      expect(announceNvda(el(id))).toMatchObject({ silent: true, speech: '' });
    }
  });

  it('is silent for images without a name, as real NVDA', () => {
    render('<img id="noalt" src="data:,">');
    expect(announceNvda(el('#noalt'))).toMatchObject({
      role: 'img',
      speech: '',
      silent: true,
      missingName: true,
    });
  });

  it('returns null for document-level elements', () => {
    expect(announceNvda(document.documentElement)).toBeNull();
    expect(announceNvda(document.body)).toBeNull();
  });
});

describe('announceNvda in Spanish', () => {
  const es = (selector: string) => announceNvda(el(selector), { language: 'es' })?.speech;

  it('uses NVDA’s Spanish role and state labels', () => {
    render(`
      <a id="link" href="/">Inicio</a>
      <button id="button">Enviar</button>
      <button id="icon"><svg aria-hidden="true"></svg></button>
      <h2 id="h2">Precios</h2>
      <img id="img" src="data:," alt="Logotipo">
      <label><input id="terms" type="checkbox"> Acepto</label>
      <label for="email">Correo</label>
      <input id="email" type="email" required aria-invalid="true">
      <button id="toggle" aria-pressed="true">Negrita</button>
      <button id="menu" aria-haspopup="menu" aria-expanded="false">Opciones</button>
      <button id="off" disabled>Pagar</button>
    `);
    expect(es('#link')).toBe('enlace, Inicio');
    expect(es('#button')).toBe('botón, Enviar');
    expect(es('#icon')).toBe('botón');
    expect(es('#h2')).toBe('encabezado, nivel 2, Precios');
    expect(es('#img')).toBe('gráfico, Logotipo');
    expect(es('#terms')).toBe('casilla de verificación, sin marcar, Acepto');
    expect(es('#email')).toBe('edición, requerido, entrada inválida, Correo');
    expect(es('#toggle')).toBe('botón conmutador, pulsado, Negrita');
    expect(es('#menu')).toBe('botón de menú, contraído, submenú, Opciones');
    expect(es('#off')).toBe('botón, no disponible, Pagar');
  });

  it('composes landmarks, lists and tables with plurals', () => {
    render(`
      <nav id="nav" aria-label="Menú principal"><a href="/">Inicio</a></nav>
      <main id="main"><p>Texto</p></main>
      <ul id="one"><li>A</li></ul>
      <ul id="two"><li>A</li><li>B</li></ul>
      <table id="table"><tr><th>Nombre</th><th>Precio</th></tr><tr><td>Té</td><td>2</td></tr></table>
    `);
    expect(es('#nav')).toBe('Menú principal, navegación región');
    expect(es('#main')).toBe('principal región');
    expect(es('#one')).toBe('lista con 1 elemento');
    expect(es('#two')).toBe('lista con 2 elementos');
    expect(es('#table')).toBe('tabla con 2 filas y 2 columnas');
  });

  it('marks the language of the announcement', () => {
    render('<button id="b">OK</button>');
    expect(announceNvda(el('#b'), { language: 'es' })?.language).toBe('es');
    expect(announceNvda(el('#b'))?.language).toBe('en');
  });
});
