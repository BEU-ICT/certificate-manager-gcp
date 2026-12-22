import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import i18n from '@/i18n';
import az from '@/locales/az/admin.json';
import en from '@/locales/en/admin.json';
import { RULES, serverMessage } from './server-messages';

/** Texts written by zod, not by the API source. */
const ZOD_KEYS = new Set([
  'dateInvalid',
  'email',
  'expectedType',
  'expectedValue',
  'expectedOption',
  'expectedDiscriminator',
  'lengthRange',
  'countRange',
  'tooSmall',
  'tooBig',
  'invalid',
  'pattern',
]);

const API_SOURCES = ['modules/templates', 'modules/pdf', 'modules/certificates', 'http'].map(
  (dir) => resolve(process.cwd(), '../api/src', dir),
);

function apiSource(): string {
  return API_SOURCES.flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
      .map((file) => readFileSync(join(dir, file), 'utf8')),
  ).join('\n');
}

/**
 * Longest piece of fixed text in a rule: groups and wildcards removed, escapes undone. Units and
 * the "Must be" prefix are split off too, and a colon splits, because the API joins those parts.
 */
function fixedText(pattern: RegExp): string {
  const pieces = pattern.source
    .replace(/^\^|\$$/g, '')
    .replace(/\(\?(?:<\w+>|:)(?:\\.|\[[^\]]*\]|[^)\\])*\)\??/g, '\0')
    .replace(/\\w\+/g, '\0')
    .replace(/ (?:pt|MB)\b|: |^Must be /g, '\0')
    .split('\0')
    .map((piece) => piece.replace(/\\(.)/g, '$1'));
  return pieces.reduce((a, b) => (b.length > a.length ? b : a), '');
}

const zodMessage = (schema: z.ZodType, value: unknown): string =>
  schema.safeParse(value).error?.issues[0]?.message ?? '';

describe('serverMessage', () => {
  beforeAll(async () => {
    await i18n.loadNamespaces('admin');
    await i18n.changeLanguage('az');
  });
  afterAll(async () => {
    await i18n.changeLanguage('en');
  });

  it('has a text for every rule in both languages', () => {
    const keys = [...RULES.map(([, key]) => key), 'unknown'].sort();
    expect(Object.keys(az.serverMessages).sort()).toEqual(keys);
    expect(Object.keys(en.serverMessages).sort()).toEqual(keys);
  });

  it('recognises the texts the API writes today', () => {
    const source = apiSource();
    const stale = RULES.filter(([, key]) => !ZOD_KEYS.has(key))
      .map(([pattern, key]) => ({ key, text: fixedText(pattern) }))
      .filter(({ text }) => text.length < 4 || !source.includes(text));
    expect(stale).toEqual([]);
  });

  it.each([
    [
      'Text needs 9 lines at the minimum size 21 pt but the field allows 1',
      'Mətn ən kiçik ölçüdə (21 pt) 9 sətir tutur, sahədə isə ən çox 1 sətrə yer var',
    ],
    [
      'Aspect ratio differs by more than 3%: viewBox 100x100 vs page 841.89x595.28 pt (29.3% off)',
      'Tərəflərin nisbəti 3%-dən çox fərqlənir: viewBox 100x100, səhifə 841,89x595,28 pt (fərq 29,3%)',
    ],
    ['Not well-formed XML: Unclosed element', 'XML düzgün qurulmayıb: bağlanmamış element'],
    [
      'CSS @import in attribute "style" is not allowed',
      '"style" atributu: CSS @import istifadəsinə icazə verilmir',
    ],
    ['Must be 1 to 120 characters', '1-120 simvol olmalıdır'],
  ])('translates %s', (message, expected) => {
    expect(serverMessage(i18n.t, message)).toBe(expected);
  });

  it.each([
    [
      'Aspect ratio differs by 1-3%: viewBox 1000.5x700 vs page 841.89x595.28 pt (1.1% off)',
      'Tərəflərin nisbəti 1-3% fərqlənir: viewBox 1000,5x700, səhifə 841,89x595,28 pt (fərq 1,1%)',
    ],
    [
      'QR_TOO_SMALL: QR modules would be 1.10 pt, the minimum is 1.13 pt (0.4 mm); increase qr.size',
      'QR kodun modulları 1,10 pt olardı, ən azı 1,13 pt (0,4 mm) olmalıdır; qr.size dəyərini artırın',
    ],
    [
      'Overlaps fields.v1.2 by 10.5 pt x 3.25 pt (allowed by allowOverlap)',
      'fields.v1.2 ilə 10,5 pt x 3,25 pt üst-üstə düşür (allowOverlap buna icazə verir)',
    ],
    ['Too small: expected number to be >=0.5', 'Dəyər çox kiçikdir: >=0,5 olmalıdır'],
    ['File "assets/1.5.png" is not part of the package', '"assets/1.5.png" faylı paketdə yoxdur'],
  ])('writes decimals with a comma, but leaves names alone: %s', (message, expected) => {
    expect(serverMessage(i18n.t, message)).toBe(expected);
  });

  it('keeps the decimal point in English', async () => {
    const message =
      'Aspect ratio differs by more than 3%: viewBox 100x100 vs page 841.89x595.28 pt (29.3% off)';
    await i18n.changeLanguage('en');
    const text = serverMessage(i18n.t, message);
    await i18n.changeLanguage('az');
    expect(text).toContain('841.89x595.28 pt');
    expect(text).toContain('29.3%');
  });

  it('translates the zod texts of config.json and form values', () => {
    const texts = [
      zodMessage(z.number(), 'x'),
      zodMessage(z.literal('A4'), 'A5'),
      zodMessage(z.enum(['left', 'right']), 'up'),
      zodMessage(z.number().min(47), 10),
      zodMessage(z.number().positive(), 0),
      zodMessage(z.number().max(10), 11),
      zodMessage(z.string().max(3), 'long text'),
      zodMessage(z.array(z.string()).max(1), ['a', 'b']),
      zodMessage(z.email(), 'x'),
      zodMessage(z.iso.datetime(), 'x'),
      zodMessage(z.string().regex(/^a$/), 'b'),
      zodMessage(z.discriminatedUnion('size', [z.object({ size: z.literal('A4') })]), {
        size: 'A5',
      }),
    ];
    for (const text of texts) {
      expect(serverMessage(i18n.t, text), text).not.toBe(az.serverMessages.unknown);
      expect(serverMessage(i18n.t, text), text).not.toMatch(/expected|Invalid|Too /);
    }
  });

  it('never shows an unknown English text in Azerbaijani, but keeps it in English', async () => {
    expect(serverMessage(i18n.t, 'Something new')).toBe(az.serverMessages.unknown);
    await i18n.changeLanguage('en');
    expect(serverMessage(i18n.t, 'Something new')).toBe('Something new');
  });
});
