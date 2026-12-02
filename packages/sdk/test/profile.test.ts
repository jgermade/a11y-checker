import { describe, expect, it } from 'vitest';
import { check, toText } from '../src/index.js';

describe('profile nvda', () => {
  it('reports what NVDA announces for each failing node', async () => {
    document.body.innerHTML = `
      <main id="fixture">
        <button id="no-name"><svg aria-hidden="true"></svg></button>
        <img id="no-alt" src="a.png">
      </main>`;
    const result = await check({ include: ['#fixture'], profile: 'nvda' });
    expect(result.config).toMatchObject({ profile: 'nvda', bestPractices: true });

    const button = result.issues.find((i) => i.ruleId === 'button-name');
    expect(button?.nodes[0]?.screenReader).toEqual({
      reader: 'nvda',
      language: 'en',
      role: 'button',
      name: '',
      speech: 'button',
      silent: false,
      missingName: true,
    });
    expect(toText(result)).toContain('NVDA: "button" (no name)');
  });

  it('announces in Spanish with nvdaLanguage: es', async () => {
    document.body.innerHTML = '<main id="fixture"><button id="no-name"></button></main>';
    const result = await check({ include: ['#fixture'], profile: 'nvda', nvdaLanguage: 'es' });
    const node = result.issues.find((i) => i.ruleId === 'button-name')?.nodes[0];
    expect(node?.screenReader).toMatchObject({ language: 'es', speech: 'botón' });
    expect(toText(result)).toContain('NVDA: "botón" (sin nombre)');
  });

  it('leaves out visual-only issues', async () => {
    document.head.innerHTML =
      '<meta name="viewport" content="width=device-width, user-scalable=no">';
    try {
      const all = await check({ rules: { include: ['meta-viewport'] } });
      expect(all.issues.map((i) => i.ruleId)).toContain('meta-viewport');
      const nvda = await check({ profile: 'nvda' });
      expect(nvda.issues.map((i) => i.ruleId)).not.toContain('meta-viewport');
    } finally {
      document.head.innerHTML = '';
    }
  });

  it('does not annotate nodes without a profile', async () => {
    document.body.innerHTML = '<main id="fixture"><button></button></main>';
    const result = await check({ include: ['#fixture'] });
    expect(result.issues[0]?.nodes[0]).not.toHaveProperty('screenReader');
  });
});
