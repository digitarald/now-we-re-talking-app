const $=s=>document.querySelector(s);
const paths={
  letters: '<path d="m2 18 5-13 5 13M4 13h6m4-1c3-3 7-2 7 1v5m0-4h-3c-5 0-5 6 0 5l3-2"/>',
  ruler: '<path d="m3 15 12-12 6 6L9 21zM13 5l3 3m-6 0 2 2m-5 1 3 3m-6 0 2 2"/>',
  telescope: '<path d="m3 12 12-7 3 5-12 7zM16 4l3-2 4 7-3 2zM12 14v6m0-5-5 6m5-6 5 6"/>',
  shell: '<path d="M20 17c-2 3-5 4-9 3C4 19 2 14 4 8c2-5 10-7 15-2 4 5 1 12-5 12-4 0-7-3-6-7 1-3 6-4 8-1 2 3-2 6-4 3"/>',
  waveform: '<path d="M2 10v4m4-8v12m4-16v20m4-17v14m4-11v8m4-6v4"/>',
  tower: '<path d="M4 21h16M6 21V9L4 7V3h4v3h2V3h4v3h2V3h4v4l-2 2v12m-8 0v-5a2 2 0 0 1 4 0v5"/>',
  leaf: '<path d="M20 3C10 2 3 6 3 13a7 7 0 0 0 7 7c7 0 10-8 10-17ZM3 21 15 9"/>',
  panels: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16m0-8h9"/>',
  lens: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="7.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="16.5" cy="16.5" r="1.4"/></g>',
  voices: '<path d="M3 4h13v10H9l-5 4v-4H3zM17 9h4v11l-4-3h-5"/>',
  hourglass: '<path d="M5 3h14M5 21h14M7 3c0 5 2 6 5 9-3 3-5 4-5 9m10 0c0-5-2-6-5-9 3-3 5-4 5-9"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',spark:'<path d="m10 3 2.2 6.8L19 12l-6.8 2.2L10 21l-2.2-6.8L1 12l6.8-2.2zM19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',book:'<path d="M12 6q-5-4-10-2v14q5-2 10 2 5-4 10-2V4q-5-2-10 2v14"/>',bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',orbit:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3.8" transform="rotate(-33 12 12)"/>',heart:'<path d="M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5z"/>',volume:'<path d="m3 9 4 0 5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',mute:'<path d="m3 9 4 0 5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',skip:'<path d="m4 5 11 7-11 7zM19 5v14"/>',cards:'<rect x="8" y="5" width="12" height="16" rx="2"/><path d="m5 17-2-13q0-2 2-2l9-1"/>',history:'<path d="M3 10a9 9 0 1 1 2 9M3 4v6h6m3-3v6l4 2"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'};
const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
const storageKey = 'tableTalk1';
const nativePreferences = window.Capacitor?.Plugins?.Preferences;
const state = { cat: 0, pos: decks.map(() => 0), skips: [], sound: true, orders: {}, deckVersion: 2 };
// Transient, not persisted: holds enough to reverse the single most recent skip.
let lastSkip = null;

function validIndex(value, count) {
  return Number.isInteger(value) && value >= 0 && value < count;
}

async function restore() {
  let raw;
  try {
    raw = nativePreferences ? (await nativePreferences.get({ key: storageKey })).value : null;
    raw ??= localStorage.getItem(storageKey);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const cardIndex = index => saved.deckVersion ? index : index * 3 + 1;
    if (validIndex(saved.cat, decks.length)) state.cat = saved.cat;
    if (typeof saved.sound === 'boolean') state.sound = saved.sound;
    decks.forEach((deck, category) => {
      const count = deck[4].length;
      const index = cardIndex(saved.pos?.[category]);
      if (validIndex(index, count)) state.pos[category] = index;
      const order = saved.orders?.[category];
      if (!Array.isArray(order) || order.length > count ||
          !validIndex(state.pos[category], order.length) || new Set(order).size !== order.length ||
          !order.every(value => validIndex(value, order.length))) return;

      // Insert additions only after the current card. Old cards keep their relative order.
      const firstUnread = state.pos[category] + 1;
      for (let id = order.length; id < count; id++) {
        const slot = firstUnread + Math.floor(Math.random() * (order.length - firstUnread + 1));
        order.splice(slot, 0, id);
      }
      state.orders[category] = order;
    });
    for (const key of Array.isArray(saved.skips) ? saved.skips : []) {
      if (typeof key !== 'string' || !/^\d+-\d+$/.test(key)) continue;
      const [category, oldIndex] = key.split('-').map(Number);
      const index = cardIndex(oldIndex);
      if (validIndex(category, decks.length) && validIndex(index, decks[category][4].length)) {
        state.skips.push(category + '-' + index);
      }
    }
  } catch (error) {
    console.warn('Could not restore saved deck progress', error);
  }
}

let pendingSave = Promise.resolve();
function save() {
  const value = JSON.stringify(state);
  try { localStorage.setItem(storageKey, value); } catch {}
  if (nativePreferences) {
    pendingSave = pendingSave.then(() => nativePreferences.set({ key: storageKey, value }))
      .catch(error => console.warn('Could not save native deck progress', error));
  }
}
function orderFor(category) {
  if (state.orders[category]) return state.orders[category];
  const cards = decks[category][4].map((_, index) => index);
  // When upgrading a game in progress, keep its played prefix and current card.
  const first = state.pos[category] > 0 ? state.pos[category] + 1 : 0;
  for (let i = cards.length - 1; i > first; i--) {
    const j = first + Math.floor(Math.random() * (i - first + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  state.orders[category] = cards;
  return cards;
}
async function start() {
  await restore();
$('#mark').innerHTML=icon('cards');
$('#lines').innerHTML=Array.from({length:24},(_,i)=>'<path d="M-15 '+(80+i*3)+' C115 '+(-75+i*2)+' 200 '+(134-i)+' 327 '+(68+i*2)+' S503 '+(-8+i*3)+' 637 '+(35+i*3)+'" fill="none" stroke="currentColor" stroke-width=".7"/>').join('');
categoryOrder.forEach(id => $('#categories').add(new Option(decks[id][0], id)));
$('#categories').onchange=e=>{hideUndo();state.cat=Number(e.target.value);render(true)};
function render(animate=false){
  const c=state.cat,[name,,symbol,,questions]=decks[c],p=state.pos[c];
  $('#question').textContent=questions[orderFor(c)[p]];$('#pickname').textContent=name;
  $('#categories').value=c;$('#suit').innerHTML=icon(symbol);
  $('#count').textContent=String(p+1).padStart(2,'0')+' / '+questions.length;
  $('#history').innerHTML=icon('history');$('#history').setAttribute('aria-label','Skipped cards ('+state.skips.length+')');
  $('#sound').innerHTML=icon(state.sound?'volume':'mute');
  $('#sound').title=state.sound?'Mute skip sound':'Enable skip sound';
  $('#sound').setAttribute('aria-label','Skip sound');$('#sound').setAttribute('aria-pressed',state.sound);
  if(animate){$('#card').classList.remove('deal');void $('#card').offsetWidth;$('#card').classList.add('deal')}
  save()
}
let ctx;async function chime(){if(!state.sound)return;try{ctx??=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='sine';o.frequency.setValueAtTime(530,t);o.frequency.exponentialRampToValueAtTime(255,t+.16);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.13,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.21)}catch{}}
function hideUndo(){lastSkip=null;$('#undoToast').hidden=true}
function next() {
  hideUndo();
  const category = state.cat;
  if (++state.pos[category] >= decks[category][4].length) {
    state.pos[category] = 0;
    delete state.orders[category];
    const nextIndex = (categoryOrder.indexOf(category) + 1) % categoryOrder.length;
    state.cat = categoryOrder[nextIndex];
  }
  render(true);
}
$('#next').onclick=next;$('#skip').onclick=()=>{
  const c=state.cat,p=state.pos[c],order=orderFor(c),key=c+'-'+order[p];
  const added=!state.skips.includes(key);
  if(added)state.skips.unshift(key);
  chime();
  next();
  lastSkip={cat:c,pos:p,key,added,order:order.slice()};
  $('#undoToast').hidden=false;
};
$('#undo').onclick=()=>{
  if(!lastSkip)return;
  const {cat,pos,key,added,order}=lastSkip;
  if(added){const i=state.skips.indexOf(key);if(i>-1)state.skips.splice(i,1)}
  state.cat=cat;state.pos[cat]=pos;state.orders[cat]=order;
  hideUndo();
  render(true);
};
$('#sound').onclick=()=>{state.sound=!state.sound;render()};$('#history').onclick=()=>{$('#records').replaceChildren();if(!state.skips.length)$('#records').textContent='No skipped cards yet.';for(const key of state.skips){let [c,p]=key.split('-').map(Number),row=document.createElement('div');row.className='record';row.innerHTML='<small></small><p></p><button>Play this card</button>';row.querySelector('small').textContent=decks[c][0];row.querySelector('p').textContent=decks[c][4][p];row.querySelector('button').onclick=()=>{hideUndo();state.cat=c;state.pos[c]=orderFor(c).indexOf(p);$('dialog').close();render(true)};$('#records').append(row)}$('dialog').showModal()};$('#close').onclick=()=>$('dialog').close();render();

}

start();

if (!window.Capacitor?.isNativePlatform() && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline setup failed', error));
}
