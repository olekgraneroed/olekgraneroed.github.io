/* Felles hjelpekode for ordspillene: UI-hjelpere, ordliste og online-flerspiller (PeerJS). */
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch{ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} }
};
const LETTER = /^[a-zæøå]$/;
const COLORS = ['#2f6fde', '#e8590c', '#2b8a3e', '#ae3ec9', '#c2255c', '#1098ad', '#b08900', '#5f3dc4'];
const MEDALS = ['🥇', '🥈', '🥉'];

function toast(msg){
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 2300);
}
function showScreen(id){
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  const hb = $('#homeBtn'), back = $('#hubBtn');
  if(hb) hb.hidden = id === 'menu';
  if(back) back.hidden = id !== 'menu';
  document.dispatchEvent(new CustomEvent('screen', {detail:id}));
}
function openModal(html, locked){
  const m = $('#modal'); $('#modalBox').innerHTML = html; m.classList.add('on');
  if(locked) m.dataset.locked = '1'; else delete m.dataset.locked;
}
function closeModal(){ $('#modal').classList.remove('on'); delete $('#modal').dataset.locked; }
function modalOpen(){ return $('#modal').classList.contains('on'); }
async function copy(text){
  try{ await navigator.clipboard.writeText(text); toast('Kopiert!'); }
  catch{ toast('Kunne ikke kopiere – marker og kopier manuelt'); }
}
function fmt(ms){ const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
/* Deterministisk tilfeldighet, slik at alle i et rom kan lage det samme fra et frø. */
function rng(seed){
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function shuffle(arr, r = Math.random){ for(let i = arr.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];

/* Rangering med delte plasser. rows må allerede være sortert; key gir verdien som avgjør plass. */
function places(rows, key){
  let place = 0, prev = null;
  return rows.map((r, i) => { const k = key(r); if(k !== prev) place = i + 1; prev = k; return place; });
}
const medal = p => MEDALS[p - 1] || p + '.';

/* ---------- Ordliste (deles med Ordle: ../../wordle/ord.js) ---------- */
const Ord = {
  _all:null, _common:null,
  all(){
    if(this._all) return this._all;
    const s = new Set();
    if(window.ORD_GYLDIGE) for(const k in ORD_GYLDIGE) for(const w of ORD_GYLDIGE[k].split(' ')) s.add(w);
    return this._all = s;
  },
  has(w){ return this.all().has(w); },
  common(){
    if(this._common) return this._common;
    const s = new Set();
    if(window.ORD_SVAR) for(const k in ORD_SVAR) for(const w of ORD_SVAR[k].split(' ')) s.add(w);
    return this._common = s;
  },
  ready(){ return !!window.ORD_GYLDIGE; }
};

/* ---------- Skjermtastatur ---------- */
const KB_ROWS = ['qwertyuiopå', 'asdfghjkløæ', '<zxcvbnm>'];
function buildKeyboard(el, onKey, enterLabel = 'Enter'){
  el.innerHTML = KB_ROWS.map(r => `<div class="kr">${[...r].map(c =>
    c === '<' ? `<button class="k wide" data-k="enter">${enterLabel}</button>` :
    c === '>' ? `<button class="k wide" data-k="back" aria-label="Slett">⌫</button>` :
    `<button class="k" data-k="${c}">${c}</button>`).join('')}</div>`).join('');
  el.onclick = e => { const b = e.target.closest('.k'); if(b){ onKey(b.dataset.k); b.blur(); } };
}

/* ---------- Online (PeerJS, stjernenett med verten i midten) ----------
   Verten bestemmer: klienter sender handlinger med Net.act(), verten behandler dem i
   handlers.hostMsg(fra, melding) og sender ut med Net.broadcast(), som også leveres til verten selv. */
const Net = {
  peer:null, host:false, conns:{}, conn:null, code:'', myId:'', players:{}, prefix:'',
  handlers:{ hostMsg(){}, msg(){}, players(){}, join(){}, leave(){} },
  get online(){ return !!this.peer; },
  get hostId(){ return this.prefix + this.code; },
  me(){ return this.players[this.myId]; },
  list(){ return Object.entries(this.players).map(([id, p]) => ({id, ...p})); },
  randCode(){ const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from({length:5}, () => a[Math.floor(Math.random() * a.length)]).join(''); },
  ready(){ if(window.Peer) return true; toast('Kunne ikke laste online-modulen. Sjekk nettforbindelsen.'); return false; },
  leave(){
    try{ Object.values(this.conns).forEach(c => c.close()); this.conn && this.conn.close(); this.peer && this.peer.destroy(); }catch{}
    Object.assign(this, {peer:null, host:false, conns:{}, conn:null, code:'', myId:'', players:{}});
  },
  color(){ const used = new Set(Object.values(this.players).map(p => p.color)); return COLORS.find(c => !used.has(c)) || pick(COLORS); },
  create(name, onOpen, tries = 0){
    if(!this.ready()) return;
    this.leave(); this.host = true; this.code = this.randCode();
    const peer = this.peer = new Peer(this.hostId, {debug:0});
    peer.on('open', id => { this.myId = id; this.players = {[id]: {name, color:COLORS[0]}}; onOpen(); this.handlers.players(); });
    peer.on('connection', c => {
      c.on('data', d => this._hostRecv(c, d));
      c.on('close', () => {
        if(!this.conns[c.peer]) return;
        const p = this.players[c.peer];
        delete this.conns[c.peer]; delete this.players[c.peer];
        if(p) toast(`${p.name} forlot rommet`);
        this.handlers.leave(c.peer); this.sendPlayers();
      });
      c.on('error', () => {});
    });
    peer.on('error', e => { if(e.type === 'unavailable-id' && tries < 3) return this.create(name, onOpen, tries + 1); this._error(e); });
  },
  join(code, name, onOpen){
    if(!this.ready()) return;
    code = code.trim().toUpperCase(); if(code.length !== 5) return toast('Romkoden har 5 tegn');
    this.leave(); this.code = code;
    const peer = this.peer = new Peer({debug:0});
    toast('Kobler til …');
    peer.on('open', id => {
      this.myId = id;
      const c = this.conn = peer.connect(this.hostId, {reliable:true});
      c.on('open', () => { c.send({t:'join', name}); onOpen(); });
      c.on('data', d => {
        if(d.t === 'players'){ this.players = d.players; this.handlers.players(); }
        else this.handlers.msg(d);
      });
      c.on('close', () => { if(this.conn === c){ toast('Forbindelsen til verten ble brutt'); this.leave(); this.onDrop && this.onDrop(); } });
    });
    peer.on('error', e => this._error(e));
  },
  _hostRecv(c, d){
    if(!d || typeof d !== 'object') return;
    if(d.t === 'join'){
      this.conns[c.peer] = c;
      this.players[c.peer] = {name:String(d.name || 'Spiller').slice(0, 16), color:this.color()};
      this.sendPlayers(); this.handlers.join(c.peer);
    } else if(this.players[c.peer]) this.handlers.hostMsg(c.peer, d);
  },
  _error(e){
    const m = e.type === 'peer-unavailable' ? 'Fant ikke rommet – sjekk koden' :
              e.type === 'network' || e.type === 'server-error' ? 'Får ikke kontakt med server' : 'Nettverksfeil: ' + e.type;
    toast(m);
    if(['peer-unavailable', 'network', 'server-error'].includes(e.type)){ this.leave(); this.onDrop && this.onDrop(); }
  },
  sendPlayers(){ this.broadcast({t:'players', players:this.players}); },
  /* Spill uten nett: man er sin egen vert. */
  solo(name = 'Du'){ this.leave(); this.host = true; this.myId = 'solo'; this.players = {solo:{name, color:COLORS[0]}}; },
  /* Fra verten til alle (inkludert verten selv) */
  broadcast(m){
    if(!this.host) return;
    Object.values(this.conns).forEach(c => { try{ c.open && c.send(m); }catch{} });
    if(m.t === 'players') this.handlers.players(); else this.handlers.msg(m);
  },
  /* Fra verten til én spiller */
  sendTo(id, m){
    if(id === this.myId) return this.handlers.msg(m);
    const c = this.conns[id]; try{ c && c.open && c.send(m); }catch{}
  },
  /* Fra hvem som helst til verten */
  act(m){
    if(this.host) this.handlers.hostMsg(this.myId, m);
    else try{ this.conn && this.conn.open && this.conn.send(m); }catch{}
  }
};

/* Si fra til de andre med en gang når fanen lukkes */
addEventListener('pagehide', () => Net.leave());

/* Kobler opp standard online-kort i menyen og lobbyen.
   opts: { prefix, nameKey, info():tekst i lobbyen for verten, start():verten trykker Start, drop():koblet fra } */
function setupOnline(opts){
  Net.prefix = 'okg-ordspill-' + opts.prefix + '-';
  Net.onDrop = opts.drop;
  const nameInput = $('#netName');
  nameInput.value = store.get('ordspill-navn', '');
  nameInput.oninput = () => store.set('ordspill-navn', nameInput.value.trim());
  const needName = () => {
    const n = nameInput.value.trim();
    if(!n){ toast('Skriv inn navnet ditt først'); nameInput.focus(); return null; }
    store.set('ordspill-navn', n); return n;
  };
  const showLobby = () => {
    const link = location.origin + location.pathname + '#rom=' + Net.code;
    $('#roomCode').textContent = Net.code; $('#roomLink').value = link;
    $('#lobbyStart').hidden = !Net.host;
    $('#lobbyInfo').textContent = Net.host ? opts.info() : 'Venter på at verten starter spillet …';
    renderLobby(); showScreen('lobby');
  };
  const renderLobby = () => {
    $('#lobbyPlayers').innerHTML = Net.list().map(p =>
      `<li><span><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.id === Net.myId ? ' (deg)' : ''}</span><span class="small">${p.tv ? 'Viser spillet' : p.id === Net.hostId ? 'Vert' : ''}</span></li>`).join('');
  };
  Net.renderLobby = renderLobby;
  Net.showLobby = showLobby;
  $('#hostBtn').onclick = () => { const n = needName(); if(n) Net.create(n, showLobby); };
  const join = () => { const n = needName(); if(n) Net.join($('#joinCode').value, n, () => { if(opts.joined) opts.joined(); }); };
  $('#joinBtn').onclick = join;
  $('#joinCode').addEventListener('keydown', e => { if(e.key === 'Enter') join(); });
  $('#roomCopy').onclick = () => copy($('#roomLink').value);
  $('#lobbyStart').onclick = () => {
    // en TV-skjerm (p.tv) viser bare spillet og teller ikke som spiller
    const n = Net.list().filter(p => !p.tv).length;
    if(!n) return toast('Ingen spillere har blitt med ennå');
    if(n < 2 && !confirm(Net.me() && Net.me().tv ? 'Bare én spiller er med. Starte likevel?' : 'Du er alene i rommet. Starte likevel?')) return;
    opts.start();
  };
  const [k, v] = location.hash.slice(1).split('=');
  if(k === 'rom' && v){ $('#joinCode').value = v.toUpperCase(); toast('Skriv navnet ditt og trykk «Bli med»'); }
}

/* Segmentknapper: <div class="seg" data-key="x"><button data-v="1">…</button></div> */
function setupSegs(settings, save){
  $$('.seg[data-key]').forEach(seg => {
    const k = seg.dataset.key;
    const draw = () => seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(settings[k]) === b.dataset.v));
    seg.onclick = e => {
      const b = e.target.closest('button'); if(!b) return;
      settings[k] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; save(); draw();
    };
    draw();
  });
}
