import { File as NodeFile } from 'node:buffer';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';
import * as axeMatchers from 'vitest-axe/matchers';

expect.extend(axeMatchers);

// From Node 24 on, `Request.formData()` builds each upload with the global `File` but only accepts
// Node's own class, so it rejects jsdom's. Put Node's `File` in place while a handler parses a body.
if (typeof document !== 'undefined') {
  const jsdomFile = globalThis.File;
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with the request as `this`
  const parseFormData = Request.prototype.formData;
  Request.prototype.formData = async function () {
    globalThis.File = NodeFile as unknown as typeof File;
    try {
      return await parseFormData.call(this);
    } finally {
      globalThis.File = jsdomFile;
    }
  };
}

// Tests assert on English strings (jsdom reports en-US, so the language resolves to en).
// The script tests run in a node environment, without a DOM.
if (typeof document !== 'undefined') {
  const { i18nReady } = await import('@/i18n');
  await i18nReady;
}

afterEach(() => {
  cleanup();
});
