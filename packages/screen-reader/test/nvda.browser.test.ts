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
    expect(icon).toMatchObject({ role: 'button', name: '', speech: 'button', missingName: true });
    expect(speech('#empty')).toBe('link');
    expect(announceNvda(el('#field'))).toMatchObject({
      speech: 'edit, blank',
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
    expect(speech('#email')).toBe('edit, required, invalid entry, Email, blank, We never share it');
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

  it('returns null for document-level elements', () => {
    expect(announceNvda(document.documentElement)).toBeNull();
    expect(announceNvda(document.body)).toBeNull();
  });
});
