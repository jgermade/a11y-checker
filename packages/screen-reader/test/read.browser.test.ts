import { afterEach, describe, expect, it } from 'vitest';
import { readNvda, type NvdaReading } from '../src/index.js';

function read(html: string, language: 'en' | 'es' = 'en'): NvdaReading[] {
  document.body.innerHTML = html;
  return readNvda(document.body, { language });
}

const speech = (html: string, language?: 'en' | 'es') =>
  read(html, language).map((reading) => reading.speech);

afterEach(() => {
  document.body.innerHTML = '';
  document.title = '';
  document.documentElement.removeAttribute('lang');
});

describe('readNvda', () => {
  it('reads the document from its title, in order', () => {
    document.title = 'Shop';
    document.documentElement.lang = 'en';
    document.body.innerHTML = `
      <header><a href="#main">Skip to content</a></header>
      <nav aria-label="Main menu"><a href="/">Home</a></nav>
      <main>
        <h1>Prices</h1>
        <p>Tea and   <strong>coffee</strong>, every day.</p>
        <button>Buy</button>
      </main>`;
    const readings = readNvda(document);
    expect(readings.map((r) => r.speech)).toEqual([
      'Shop, document',
      'banner landmark',
      'link, Skip to content',
      'Main menu, navigation landmark',
      'link, Home',
      'main landmark',
      'heading, level 1, Prices',
      'Tea and coffee, every day.',
      'button, Buy',
    ]);
    expect(readings.map((r) => r.kinds[0])).toEqual([
      'document',
      'landmark',
      'link',
      'landmark',
      'link',
      'landmark',
      'heading',
      'text',
      'button',
    ]);
    expect(readings[7]?.element.localName).toBe('p');
    expect(new Set(readings.map((r) => r.lang))).toEqual(new Set(['en']));
  });

  it('says when it enters and leaves lists and other containers', () => {
    expect(
      speech(`
        <ul><li>Tea</li><li><a href="/coffee">Coffee</a></li></ul>
        <blockquote>To be or not to be</blockquote>
        <fieldset><legend>Size</legend><label><input type="radio"> Small</label></fieldset>
        <section aria-label="News"><p>Nothing new</p></section>
        <section><p>The end</p></section>`),
    ).toEqual([
      'list with 2 items',
      'bullet Tea',
      'bullet link, Coffee',
      'out of list',
      'block quote',
      'To be or not to be',
      'out of block quote',
      'Size, grouping',
      'radio button, not checked, Small',
      'out of grouping',
      'News, region',
      'Nothing new',
      'out of region',
      'The end',
    ]);
  });

  it('says nothing about leaving a container at the end', () => {
    expect(speech('<ul><li>Tea</li></ul>')).toEqual(['list with 1 item', 'bullet Tea']);
  });

  it('reads the marker of each list item', () => {
    expect(
      speech(`
        <ol start="3"><li>Boil</li><li value="7">Pour</li><li><p>Wait</p><p>Drink</p></li></ol>
        <ul style="list-style: none"><li>Plain</li></ul>
        <ul lang="es"><li>Fin</li></ul>`),
    ).toEqual([
      'list with 3 items',
      '3. Boil',
      '7. Pour',
      '8. Wait',
      'Drink',
      'out of list',
      'list with 1 item',
      'Plain',
      'out of list',
      'list with 1 item',
      // NVDA names symbols in the language of the content.
      'viñeta Fin',
    ]);
  });

  it('reads headings and links together with what they contain', () => {
    const readings = read(`
      <h2><a href="/tea">Tea</a></h2>
      <a href="/coffee"><img src="data:," alt="Coffee beans"></a>
      <a href="/"><img src="data:," alt=""></a>`);
    expect(readings.map((r) => r.speech)).toEqual([
      'heading, level 2, link, Tea',
      'link, graphic, Coffee beans',
      'link',
    ]);
    expect(readings[0]?.kinds).toEqual(['heading', 'link']);
    expect(readings.map((r) => r.missingName)).toEqual([false, false, true]);
  });

  it('reads tables with coordinates and headers, only when they change', () => {
    expect(
      speech(`
        <table>
          <caption>Prices</caption>
          <tr><th>Drink</th><th>Price</th></tr>
          <tr><th scope="row">Tea</th><td>2 €</td></tr>
          <tr><th scope="row">Coffee</th><td></td></tr>
        </table>`),
    ).toEqual([
      'table with 3 rows and 2 columns, Prices',
      'row 1, column 1, Drink',
      'column 2, Price',
      'row 2, Drink, column 1, Tea',
      'Price, column 2, 2 €',
      'row 3, Drink, column 1, Coffee',
      'Price, column 2',
    ]);
  });

  it('reads the label of a field once, with the field', () => {
    expect(
      speech(`
        <label for="email">Email</label> <input id="email" type="email" required>
        <label>Country <select><option>Spain</option><option>France</option></select></label>
        <label for="nothing">Alone</label>`),
    ).toEqual(['edit, required, Email', 'combo box, Country, Spain', 'Alone']);
  });

  it('skips what is hidden, and what the browser does not render', () => {
    expect(
      speech(`
        <p hidden>One</p>
        <p style="display: none">Two</p>
        <p aria-hidden="true">Three</p>
        <p style="visibility: hidden">Four <span style="visibility: visible">Five</span></p>
        <details><summary>More</summary><p>Six</p></details>
        <details open><summary>Less</summary><p>Seven</p></details>
        <img src="data:," alt="">
        <script>Eight</script>`),
    ).toEqual(['Five', 'button, collapsed, More', 'button, expanded, Less', 'Seven']);
  });

  it('keeps an image without a name, which NVDA does not read', () => {
    const [reading] = read('<img src="data:,">');
    expect(reading).toMatchObject({ kinds: ['graphic'], speech: '', missingName: true });
  });

  it('ends a line at a line break, and does not cut long texts', () => {
    const long = 'word '.repeat(60).trim();
    expect(speech(`<p>One<br>Two</p><h2>${long}</h2>`)).toEqual([
      'One',
      'Two',
      `heading, level 2, ${long}`,
    ]);
  });

  it('reads open shadow roots and slots', () => {
    document.body.innerHTML = '<div id="host"><span>Slotted</span></div>';
    const root = document.getElementById('host')?.attachShadow({ mode: 'open' });
    if (root) root.innerHTML = '<button>Inside</button><p><slot></slot></p>';
    expect(readNvda(document.body).map((r) => r.speech)).toEqual(['button, Inside', 'Slotted']);
  });

  it('reads same-origin frames, and says which ones it cannot read', async () => {
    document.body.innerHTML = `
      <iframe id="same" title="Offers" srcdoc="<html lang='fr'><p>Thé</p></html>"></iframe>
      <iframe id="other" title="Map" sandbox srcdoc="<p>Hidden</p>"></iframe>
      <p>After</p>`;
    await Promise.all(
      Array.from(
        document.querySelectorAll('iframe'),
        (frame) =>
          new Promise((resolve) => {
            frame.addEventListener('load', resolve, { once: true });
          }),
      ),
    );
    const readings = readNvda(document.body);
    expect(readings.map((r) => r.speech)).toEqual([
      'Offers, frame',
      'Thé',
      'out of frame',
      'Map, frame',
      'After',
    ]);
    expect(readings.map((r) => r.lang)).toEqual(['', 'fr', '', '', '']);
    expect(readings.map((r) => r.unread)).toEqual([false, false, false, true, false]);
  });

  it('speaks Spanish', () => {
    expect(
      speech(
        `<main><h1>Precios</h1><ul><li>Té</li></ul><table><tr><td>2 €</td></tr></table></main>`,
        'es',
      ),
    ).toEqual([
      'principal región',
      'encabezado, nivel 1, Precios',
      'lista con 1 elemento',
      'viñeta Té',
      'fuera de lista',
      'tabla con 1 fila y 1 columna',
      'fila 1, columna 1, 2 €',
    ]);
  });
});
