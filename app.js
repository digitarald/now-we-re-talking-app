const $=s=>document.querySelector(s);
const paths={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',spark:'<path d="m10 3 2.2 6.8L19 12l-6.8 2.2L10 21l-2.2-6.8L1 12l6.8-2.2zM19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',book:'<path d="M12 6q-5-4-10-2v14q5-2 10 2 5-4 10-2V4q-5-2-10 2v14"/>',bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',orbit:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3.8" transform="rotate(-33 12 12)"/>',heart:'<path d="M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5z"/>',volume:'<path d="m3 9 4 0 5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',mute:'<path d="m3 9 4 0 5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',skip:'<path d="m4 5 11 7-11 7zM19 5v14"/>',cards:'<rect x="8" y="5" width="12" height="16" rx="2"/><path d="m5 17-2-13q0-2 2-2l9-1"/>',history:'<path d="M3 10a9 9 0 1 1 2 9M3 4v6h6m3-3v6l4 2"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'};
const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
let state={cat:0,pos:decks.map(()=>0),skips:[],sound:true};
try {
  const saved = JSON.parse(localStorage.getItem('tableTalk1'));
  if (saved && !saved.deckVersion) {
    // Original cards occupy the middle position in each new group of three.
    saved.pos = saved.pos.map(index => index * 3 + 1);
    saved.skips = saved.skips.map(key => {
      const [category, index] = key.split('-').map(Number);
      return category + '-' + (index * 3 + 1);
    });
  }
  Object.assign(state, saved);
} catch {}
state.deckVersion = 2;
state.orders ??= {};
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
function save(){try{localStorage.setItem('tableTalk1',JSON.stringify(state))}catch{}}
$('#mark').innerHTML=icon('cards');
$('#lines').innerHTML=Array.from({length:24},(_,i)=>'<path d="M-15 '+(80+i*3)+' C115 '+(-75+i*2)+' 200 '+(134-i)+' 327 '+(68+i*2)+' S503 '+(-8+i*3)+' 637 '+(35+i*3)+'" fill="none" stroke="currentColor" stroke-width=".7"/>').join('');
decks.forEach(([name],i)=>$('#categories').add(new Option(name,i)));
$('#categories').onchange=e=>{state.cat=Number(e.target.value);render(true)};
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
function next(){let c=state.cat;state.pos[c]++;if(state.pos[c]>=decks[c][4].length){state.pos[c]=0;delete state.orders[c];state.cat=(c+1)%decks.length}render(true)}
$('#next').onclick=next;$('#skip').onclick=()=>{let key=state.cat+'-'+orderFor(state.cat)[state.pos[state.cat]];if(!state.skips.includes(key))state.skips.unshift(key);chime();next()};$('#sound').onclick=()=>{state.sound=!state.sound;render()};$('#history').onclick=()=>{$('#records').replaceChildren();if(!state.skips.length)$('#records').textContent='No skipped cards yet.';for(const key of state.skips){let [c,p]=key.split('-').map(Number),row=document.createElement('div');row.className='record';row.innerHTML='<small></small><p></p><button>Play this card</button>';row.querySelector('small').textContent=decks[c][0];row.querySelector('p').textContent=decks[c][4][p];row.querySelector('button').onclick=()=>{state.cat=c;state.pos[c]=orderFor(c).indexOf(p);$('dialog').close();render(true)};$('#records').append(row)}$('dialog').showModal()};$('#close').onclick=()=>$('dialog').close();render();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline setup failed', error));
}
