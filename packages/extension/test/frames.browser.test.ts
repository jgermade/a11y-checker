import { afterEach, describe, expect, it } from 'vitest';
import { frameKeysForPaths, listFrames } from '../src/lib/frames.js';

const loaded = (frame: HTMLIFrameElement) =>
  new Promise<void>((resolve) => {
    if (frame.contentDocument?.readyState === 'complete') {
      resolve();
      return;
    }
    frame.addEventListener('load', () => {
      resolve();
    });
  });

async function setup() {
  document.title = 'Main page';
  document.body.innerHTML = `
    <iframe id="a" title="Widget A"></iframe>
    <div id="host"></div>
    <iframe id="sandboxed" sandbox srcdoc="<p>Sandboxed</p>"></iframe>
  `;
  const host = document.getElementById('host');
  const inShadow = document.createElement('iframe');
  inShadow.name = 'shadow-frame';
  host?.attachShadow({ mode: 'open' }).append(inShadow);

  const a = document.getElementById('a') as HTMLIFrameElement;
  const aDoc = a.contentDocument;
  if (!aDoc) throw new Error('no frame document');
  aDoc.title = 'Inner A';
  aDoc.body.innerHTML = '<p id="pa">A</p><iframe id="nested" title="Nested"></iframe>';
  const nested = aDoc.getElementById('nested') as HTMLIFrameElement;
  nested.contentDocument?.body.append(Object.assign(aDoc.createElement('p'), { id: 'pn' }));
  await loaded(document.getElementById('sandboxed') as HTMLIFrameElement);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('listFrames', () => {
  it('lists the top document and every frame in tree order, through shadow roots', async () => {
    await setup();
    const frames = listFrames();
    // Shadow roots are walked when their host is reached, so the frame in #host comes
    // before #sandboxed, which follows #host in the document.
    expect(
      frames.map(({ key, depth, label, crossOrigin }) => ({ key, depth, label, crossOrigin })),
    ).toEqual([
      { key: '', depth: 0, label: 'Main page', crossOrigin: false },
      { key: '0', depth: 1, label: 'Widget A', crossOrigin: false },
      { key: '0.0', depth: 2, label: 'Nested', crossOrigin: false },
      { key: '1', depth: 1, label: 'shadow-frame', crossOrigin: false },
      // A sandboxed frame without allow-same-origin cannot be read, like another origin.
      { key: '2', depth: 1, label: '#sandboxed', crossOrigin: true },
    ]);
  });
});

describe('frameKeysForPaths', () => {
  it('maps the frame part of node targets to frame keys', async () => {
    await setup();
    expect(
      frameKeysForPaths([
        [],
        [['iframe#a']],
        [['iframe#a'], ['#nested']],
        [['#host', 'iframe']],
        [['#sandboxed'], ['p']],
        [['#missing']],
      ]),
    ).toEqual(['', '0', '0.0', '1', '2', null]);
  });
});
