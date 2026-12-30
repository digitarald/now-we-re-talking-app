// Test-only harness that runs deck.js + app.js inside a Node vm sandbox
// backed by the minimal DOM stub, so the app's real (unmodified) source
// can be exercised without a browser.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createDocument, createLocalStorage } from './dom-stub.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const deckSrc = readFileSync(path.join(dir, '..', 'deck.js'), 'utf8');
const appSrc = readFileSync(path.join(dir, '..', 'app.js'), 'utf8');

class Option {
  constructor(text, value) { this.text = text; this.value = value; }
}

// app.js calls start() fire-and-forget at the bottom. Capture the promise
// under a global the test harness can await, without changing app.js itself.
const instrumentedAppSrc = appSrc.replace(
  /\nstart\(\);\n/,
  '\nglobalThis.__appReady = start();\n'
);

export function freshLocalStorage(savedRaw) {
  const localStorage = createLocalStorage();
  if (savedRaw) localStorage.setItem('tableTalk1', savedRaw);
  return localStorage;
}

export async function loadApp({ localStorage } = {}) {
  const document = createDocument();
  const sandbox = {
    document,
    localStorage: localStorage || createLocalStorage(),
    window: {},
    navigator: {},
    Option,
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(deckSrc, sandbox, { filename: 'deck.js' });
  vm.runInContext(instrumentedAppSrc, sandbox, { filename: 'app.js' });
  await sandbox.__appReady;
  // Top-level const/let bindings in a vm context live in that context's
  // lexical environment, not as enumerable globalThis properties. Expose
  // the ones tests need to inspect by re-running a tiny script in the
  // same context (same realm, so it can still see them).
  vm.runInContext('globalThis.state = state; globalThis.decks = decks;', sandbox);
  return sandbox;
}

export function click(sandbox, id) {
  const el = sandbox.document.querySelector('#' + id);
  if (!el || typeof el.onclick !== 'function') throw new Error('No click handler for #' + id);
  el.onclick();
}

export function getEl(sandbox, id) {
  return sandbox.document.querySelector('#' + id);
}

export function readSavedState(sandbox) {
  const raw = sandbox.localStorage.getItem('tableTalk1');
  return raw ? JSON.parse(raw) : null;
}

// Structural values read out of the vm sandbox (arrays/objects) belong to a
// different JS realm than the test file, so assert's strict deep-equality
// (which also compares prototypes) reports false mismatches even when the
// contents are identical. Normalize through JSON so comparisons only look
// at plain data.
export function plain(value) {
  return JSON.parse(JSON.stringify(value));
}
