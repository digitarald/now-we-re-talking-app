import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, freshLocalStorage, click, readSavedState, getEl, plain } from './load-app.mjs';

test('skip then undo restores the exact skipped card', async () => {
  const sandbox = await loadApp();
  const { state } = sandbox;
  const cat = state.cat;
  const posBefore = state.pos[cat];
  const questionBefore = getEl(sandbox, 'question').textContent;

  click(sandbox, 'skip');
  assert.notEqual(state.pos[cat], posBefore, 'skip should advance the card');

  click(sandbox, 'undo');
  assert.equal(state.cat, cat, 'undo should return to the same category');
  assert.equal(state.pos[cat], posBefore, 'undo should return to the exact skipped position');
  assert.equal(
    getEl(sandbox, 'question').textContent,
    questionBefore,
    'undo should show the exact same question again'
  );
});

test('skip then undo leaves the surrounding shuffle order untouched', async () => {
  const sandbox = await loadApp();
  const { state } = sandbox;
  const cat = state.cat;
  const orderBefore = state.orders[cat].slice();

  click(sandbox, 'skip');
  click(sandbox, 'undo');

  assert.deepEqual(plain(state.orders[cat]), plain(orderBefore), 'undo must not reshuffle or rebuild the deck order');
});

test('undo corrects persisted progress, and it stays correct after reload', async () => {
  const sandbox = await loadApp();
  const { state } = sandbox;
  const cat = state.cat;
  const posBefore = state.pos[cat];
  const skipsBefore = state.skips.slice();

  click(sandbox, 'skip');
  click(sandbox, 'undo');

  const saved = readSavedState(sandbox);
  assert.equal(saved.pos[cat], posBefore, 'persisted position should match the pre-skip card');
  assert.deepEqual(plain(saved.skips), plain(skipsBefore), 'persisted skip list should be restored');

  // Simulate a reload: a new app instance restoring from the same storage.
  const reloaded = await loadApp({ localStorage: freshLocalStorage(sandbox.localStorage.getItem('tableTalk1')) });
  assert.equal(reloaded.state.cat, cat);
  assert.equal(reloaded.state.pos[cat], posBefore);
  assert.deepEqual(plain(reloaded.state.skips), plain(skipsBefore));
});

test('ordinary skip (no undo) still advances and persists as before', async () => {
  const sandbox = await loadApp();
  const { state } = sandbox;
  const cat = state.cat;
  const order = state.orders[cat];
  const posBefore = state.pos[cat];
  const skippedKey = cat + '-' + order[posBefore];

  click(sandbox, 'skip');

  assert.equal(state.pos[cat], posBefore + 1, 'skip advances to the next card');
  assert.ok(state.skips.includes(skippedKey), 'skipped card is recorded');

  const saved = readSavedState(sandbox);
  assert.equal(saved.pos[cat], posBefore + 1);
  assert.ok(saved.skips.includes(skippedKey));

  const reloaded = await loadApp({ localStorage: freshLocalStorage(sandbox.localStorage.getItem('tableTalk1')) });
  assert.equal(reloaded.state.cat, cat);
  assert.equal(reloaded.state.pos[cat], posBefore + 1);
  assert.deepEqual(plain(reloaded.state.orders[cat]), plain(state.orders[cat]));
});

test('only the most recent skip can be undone', async () => {
  const sandbox = await loadApp();
  const { state } = sandbox;
  const cat = state.cat;
  const order = state.orders[cat];
  const posA = state.pos[cat];
  const keyA = cat + '-' + order[posA];

  click(sandbox, 'skip'); // skip A
  const posB = state.pos[cat];
  const keyB = cat + '-' + order[posB];

  click(sandbox, 'skip'); // skip B, now the only undoable skip

  click(sandbox, 'undo');

  assert.equal(state.pos[cat], posB, 'undo only reverses the most recent skip (B)');
  assert.ok(state.skips.includes(keyA), 'the earlier skip (A) remains recorded');
  assert.ok(!state.skips.includes(keyB), 'the undone skip (B) is no longer recorded');

  // A second undo click is a no-op: the undo opportunity already expired.
  click(sandbox, 'undo');
  assert.equal(state.pos[cat], posB);
});

test('undo expires after Next is pressed', async () => {
  const sandbox = await loadApp();
  const { state } = sandbox;
  const cat = state.cat;
  const posBefore = state.pos[cat];

  click(sandbox, 'skip');
  const posAfterSkip = state.pos[cat];
  click(sandbox, 'next');
  const posAfterNext = state.pos[cat];

  click(sandbox, 'undo');

  assert.equal(state.pos[cat], posAfterNext, 'undo must not act once the opportunity has expired');
  assert.notEqual(posAfterNext, posBefore);
  assert.notEqual(posAfterSkip, posAfterNext);
});

test('undo toast appears after a skip and hides again once undo is used', async () => {
  const sandbox = await loadApp();
  const toast = getEl(sandbox, 'undoToast');

  click(sandbox, 'skip');
  assert.equal(toast.hidden, false, 'toast is shown after a skip');

  click(sandbox, 'undo');
  assert.equal(toast.hidden, true, 'toast hides again after undo is used');
});
