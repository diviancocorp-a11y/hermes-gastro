import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const tokensCss = readFileSync(resolve('src/styles/dico-tokens.css'), 'utf8');
const biblia = readFileSync(resolve('src/styles/biblia.css'), 'utf8');
const indexCss = readFileSync(resolve('src/index.css'), 'utf8');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenValue(source, name) {
  const match = source.match(new RegExp(`${escapeRegex(name)}\\s*:\\s*([^;]+);`));
  return match?.[1].trim();
}

function themeBlock(source) {
  const start = source.indexOf('@theme');
  if (start < 0) return '';
  const open = source.indexOf('{', start);
  const close = source.indexOf('}', open);
  return source.slice(open + 1, close);
}

describe('DICO design system token contract', () => {
  it('declares the required foundation layers', () => {
    const required = [
      '--ds-color-brand-gold-500',
      '--ds-color-intelligence-volt',
      '--ds-color-status-success',
      '--ds-color-status-warning',
      '--ds-color-status-error',
      '--ds-color-status-info',
      '--ds-font-ui',
      '--ds-font-soul',
      '--ds-font-technical',
      '--ds-space-1',
      '--ds-space-8',
      '--ds-radius-1',
      '--ds-radius-4',
      '--ds-control-height-compact',
      '--ds-control-height-default',
      '--ds-control-height-touch',
      '--ds-motion-fast',
      '--ds-motion-standard',
      '--ds-motion-character',
      '--ds-color-focus-ring',
    ];

    for (const token of required) {
      expect(tokenValue(tokensCss, token), `${token} must exist`).toBeTruthy();
    }
  });

  it('keeps brand, intelligence and feedback colors semantically distinct', () => {
    const roles = {
      'brand-gold-500': ['accion', '#E0AC3C'],
      'intelligence-volt': ['electrico', '#3D6BFF'],
      'intelligence-noche': ['marino', '#192B6D'],
      'status-warning': ['estado-mirar', '#A5460D'],
      'status-info': ['estado-marcha', '#2366A7'],
      'status-success': ['estado-listo', '#336F52'],
      'status-error': ['estado-frenado', '#BD2A1E'],
    };
    for (const [name, [role, value]] of Object.entries(roles)) {
      expect(tokenValue(tokensCss, `--ds-color-${name}`)).toBe(`var(--dico-${role})`);
      expect(tokenValue(biblia, `--dico-${role}`)).toBe(value);
    }
  });

  it('keeps every Hermes token as a ds-backed compatibility alias', () => {
    const aliases = [
      '--hg-font-heading', '--hg-font-body', '--hg-font-mono',
      '--hg-s1', '--hg-s2', '--hg-s3', '--hg-s4', '--hg-s5', '--hg-s6', '--hg-s7', '--hg-s8',
      '--hg-rs', '--hg-r', '--hg-rl',
      '--hg-sh-sm', '--hg-sh-md', '--hg-sh-lg',
      '--hg-ease', '--hg-t-fast', '--hg-t-med', '--hg-t-slow',
      '--hg-ok', '--hg-warn', '--hg-err',
    ];

    for (const alias of aliases) {
      expect(tokenValue(tokensCss, alias), `${alias} must remain`).toMatch(/^var\(--ds-/);
    }
  });

  it('keeps the legacy component contracts during Phase 1', () => {
    for (const selector of ['.hg-display', '.hg-btn', '.hg-input', '.hg-prod-card']) {
      expect(tokensCss).toContain(selector);
    }
  });

  it('makes Tailwind theme a ds-only bridge with no raw values', () => {
    const block = themeBlock(indexCss);
    const declarations = [...block.matchAll(/--[\w-]+\s*:\s*([^;]+);/g)];

    expect(declarations.length).toBeGreaterThan(0);
    for (const declaration of declarations) {
      expect(declaration[1].trim()).toMatch(/^var\(--ds-/);
    }
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(block).not.toMatch(/rgba?\(/i);
  });

  it('shares the Bible across the Tailwind bridge and fixed themes', () => {
    expect(indexCss.indexOf('biblia.css')).toBeGreaterThan(-1);
    expect(indexCss.indexOf('biblia.css')).toBeLessThan(indexCss.indexOf('dico-tokens.css'));
    expect(indexCss).toContain('@theme inline');
    for (const [, name] of themeBlock(indexCss).matchAll(/var\((--ds-compat-tailwind-[\w-]+)\)/g)) {
      expect(tokenValue(tokensCss, name), name).toMatch(/^(var|color-mix)\(/);
    }
    expect(tokenValue(tokensCss, '--ds-compat-tailwind-font-sans')).toBe('var(--ds-font-ui)');
    expect(tokenValue(tokensCss, '--ds-compat-tailwind-font-serif')).toBe('var(--ds-font-soul)');
    const dark = biblia.slice(biblia.indexOf('[data-theme="dark"]'));
    expect(dark).toContain('.ag-theme-dark');
    expect(tokenValue(dark, '--dico-texto')).toBe('#E8ECEF');
    expect(tokenValue(dark, '--dico-fondo')).toBe('#08090B');
    expect(tokenValue(biblia, '--dico-toque')).toBe('44px');
    for (const [, name, value] of tokensCss.matchAll(/--ds-((?:space|radius)-[\w-]+): (\d+px);/g)) {
      const role = name.replace('space-', 'espacio-').replace('radius-', 'radio-');
      expect(tokenValue(biblia, `--dico-${role}`)).toBe(value);
    }
  });

  it('routes global focus through the semantic contract', () => {
    expect(indexCss)
      .toContain('outline: 2px solid var(--ds-color-focus-ring);');
    expect(tokenValue(tokensCss, '--ds-color-focus-ring'))
      .toBe('var(--dico-enlace)');
  });
});
