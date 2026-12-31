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
/* Servere som hjelper telefonene å finne hverandre (STUN) og videresender trafikken
   når de ikke kan snakke direkte, f.eks. på mobildata (TURN). Flere gir større sjanse. */
const ICE = [
  {urls:['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']},
  {urls:'stun:stun.cloudflare.com:3478'},
  {urls:['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username:'peerjs', credential:'peerjsp'},
  {urls:['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username:'openrelayproject', credential:'openrelayproject'}
];
const PEER_OPTS = {debug:0, config:{iceServers:ICE}};
const Net = {
  peer:null, host:false, conns:{}, conn:null, code:'', myId:'', players:{}, prefix:'', banned:{}, _gone:{},
  /* away(id): mistet forbindelsen (plassen holdes av) · back(id): koblet til igjen · leave(id): fjernet for godt */
  handlers:{ hostMsg(){}, msg(){}, players(){}, join(){}, leave(){}, away(){}, back(id){ Net.handlers.join(id); } },
  get online(){ return !!this.peer; },
  get hostId(){ return this.prefix + this.code; },
  me(){ return this.players[this.myId]; },
  list(){ return Object.entries(this.players).map(([id, p]) => ({id, ...p})); },
  randCode(){ const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from({length:5}, () => a[Math.floor(Math.random() * a.length)]).join(''); },
  ready(){ if(window.Peer) return true; toast('Kunne ikke laste online-modulen. Sjekk nettforbindelsen.'); return false; },
  /* Forlater rommet med vilje */
  leave(){
    if(!this.host && this.conn && this.conn.open) try{ this.conn.send({t:'_bye', gone:1}); }catch{}
    const conns = Object.values(this.conns), conn = this.conn, peer = this.peer;
    clearTimeout(this._retryT); Object.values(this._gone).forEach(clearTimeout);
    Object.assign(this, {peer:null, host:false, conns:{}, conn:null, code:'', myId:'', players:{}, banned:{}, _gone:{}, _joined:false, _waiting:false});
    Session.clear(); netBar(false);
    // lukk litt senere, så avskjedsmeldingen rekker fram
    setTimeout(() => { try{ conns.forEach(c => c.close()); conn && conn.close(); peer && peer.destroy(); }catch{} }, conn ? 150 : 0);
  },
  /* Fanen lukkes eller lastes på nytt: verten holder av plassen en stund */
  unload(){
    if(!this.peer) return;
    if(this.host){ this.leave(); return; }
    try{ this.conn && this.conn.open && this.conn.send({t:'_bye'}); this.peer.destroy(); }catch{}
  },
  color(){ const used = new Set(Object.values(this.players).map(p => p.color)); return COLORS.find(c => !used.has(c)) || pick(COLORS); },

  /* ----- Vert ----- */
  create(name, onOpen, tries = 0){
    if(!this.ready()) return;
    this.leave(); netStatus(''); this.host = true; this.code = this.randCode();
    let opened = false;
    const peer = this.peer = new Peer(this.hostId, PEER_OPTS);
    peer.on('open', id => {
      if(this.peer !== peer) return;
      netBar(false);
      if(opened) return; // koblet til signalserveren igjen
      opened = true;
      this.myId = id; this.players = {[id]: {name, color:COLORS[0]}}; onOpen(); this.handlers.players();
    });
    peer.on('connection', c => {
      c._seen = Date.now();
      c.on('data', d => this._hostRecv(c, d));
      c.on('close', () => this._lost(c._key, c));
      c.on('error', () => {});
    });
    // mister vi signalserveren, beholder vi rommet og kobler til igjen
    const again = () => setTimeout(() => {
      if(this.peer === peer && !peer.destroyed && peer.disconnected) try{ peer.reconnect(); }catch{}
    }, 2000);
    peer.on('disconnected', again);
    peer.on('error', e => {
      if(this.peer !== peer) return;
      if(!opened){
        if(e.type === 'unavailable-id' && tries < 3) return this.create(name, onOpen, tries + 1);
        return this._error(e);
      }
      if(e.type !== 'peer-unavailable') again();
    });
  },
  _hostRecv(c, d){
    if(!d || typeof d !== 'object') return;
    c._seen = Date.now();
    if(d.t === '_ping') return;
    if(d.t === 'join'){
      const key = typeof d.key === 'string' && /^[\w-]{4,40}$/.test(d.key) && d.key !== this.myId ? d.key : c.peer;
      if(this.banned[key]){ try{ c.send({t:'_kicked'}); }catch{} setTimeout(() => { try{ c.close(); }catch{} }, 400); return; }
      const old = this.conns[key];
      c._key = key; this.conns[key] = c;
      if(old && old !== c) try{ old.close(); }catch{}
      clearTimeout(this._gone[key]);
      const name = String(d.name || 'Spiller').slice(0, 16), p = this.players[key];
      if(p){
        const was = p.off; delete p.off; p.name = name;
        if(was) toast(`${p.name} er tilbake`);
        this.sendPlayers(); this.handlers.back(key);
      } else {
        this.players[key] = {name, color:this.color()};
        this.sendPlayers(); this.handlers.join(key);
      }
      return;
    }
    const key = c._key;
    if(!key || this.conns[key] !== c || !this.players[key]) return;
    if(d.t === '_bye') return d.gone ? this._remove(key, ' forlot rommet') : this._lost(key, c, 45000);
    this.handlers.hostMsg(key, d);
  },
  /* En spiller mistet forbindelsen: hold av plassen (5 min, eller til verten fjerner dem) */
  _lost(key, c, ms = 300000){
    if(!key || this.conns[key] !== c) return;
    delete this.conns[key];
    try{ c.close(); }catch{}
    const p = this.players[key]; if(!p) return;
    p.off = true;
    toast(`${p.name} mistet forbindelsen`);
    this.handlers.away(key); this.sendPlayers();
    clearTimeout(this._gone[key]);
    this._gone[key] = setTimeout(() => { if(this.players[key] && this.players[key].off) this._remove(key, ' forlot rommet'); }, ms);
  },
  _remove(key, why){
    const p = this.players[key], c = this.conns[key];
    if(!p) return;
    delete this.players[key]; delete this.conns[key]; clearTimeout(this._gone[key]);
    try{ c && c.close(); }catch{}
    if(why) toast(p.name + why);
    this.handlers.leave(key); this.sendPlayers();
  },
  /* Verten fjerner en spiller. De kan ikke bli med igjen i dette rommet. */
  kick(key){
    if(!this.host || key === this.myId || !this.players[key]) return;
    const c = this.conns[key];
    this.banned[key] = 1;
    try{ c && c.open && c.send({t:'_kicked'}); }catch{}
    delete this.conns[key];
    setTimeout(() => { try{ c && c.close(); }catch{} }, 400);
    this._remove(key, ' ble fjernet fra rommet');
  },

  /* ----- Spiller ----- */
  join(code, name, onOpen){
    if(!this.ready()) return;
    code = code.trim().toUpperCase(); if(code.length !== 5) return toast('Romkoden har 5 tegn');
    this.leave();
    Object.assign(this, {code, _name:name, myId:tabKey(), _onJoined:onOpen, _joined:false, _fails:0, _tries:0, _initTries:0, _lastErr:''});
    netStatus(`Kobler til rom ${code} …`);
    this._connect();
  },
  _connect(){
    clearTimeout(this._retryT); this._waiting = false;
    try{ this.conn && this.conn.close(); this.peer && this.peer.destroy(); }catch{}
    this.conn = null;
    const peer = this.peer = new Peer(PEER_OPTS);
    const fail = hostGone => { if(this.peer === peer && !this.host) this._retry(hostGone); };
    this._retryT = setTimeout(() => fail(false), this._joined ? 10000 : 15000); // fikk ikke kontakt i tide
    peer.on('open', () => {
      if(this.peer !== peer) return;
      const c = peer.connect(this.hostId, {reliable:true});
      c.on('open', () => {
        if(this.peer !== peer) return;
        clearTimeout(this._retryT);
        this.conn = c; this._seen = Date.now(); this._tries = 0; this._fails = 0;
        c.send({t:'join', name:this._name, key:this.myId});
      });
      c.on('data', d => {
        if(this.conn !== c || !d || typeof d !== 'object') return;
        this._seen = Date.now();
        if(d.t === '_ping') return;
        if(d.t === '_kicked'){ toast('Verten fjernet deg fra rommet'); return this._drop(); }
        if(d.t === 'players'){
          this.players = d.players; netBar(false);
          if(!this._joined){
            this._joined = true; netStatus('');
            Session.save({prefix:this.prefix, code:this.code, name:this._name});
            history.replaceState(null, '', location.pathname + '#rom=' + this.code);
            if(this._onJoined) this._onJoined();
          }
          this.handlers.players();
        } else this.handlers.msg(d);
      });
      // forbindelsen kunne ikke settes opp (f.eks. nettverk som stenger for direkte kontakt)
      c.on('close', () => { if(this.conn === c || !this._joined) fail(false); });
      c.on('error', e => { this._lastErr = (e && e.type) || 'conn'; });
    });
    peer.on('error', e => { this._lastErr = e.type; fail(e.type === 'peer-unavailable'); });
  },
  _retry(hostGone){
    clearTimeout(this._retryT);
    try{ this.conn && this.conn.close(); }catch{}
    this.conn = null;
    if(!this._joined){
      if(hostGone){
        netStatus(`Fant ikke rom ${this.code}. Sjekk koden, og at verten fortsatt har rommet åpent.`, true);
        toast('Fant ikke rommet – sjekk koden');
        return this._drop();
      }
      // prøv noen ganger før vi gir opp; første forsøk feiler av og til
      if(++this._initTries < 3){
        netStatus(`Får ikke kontakt ennå – prøver igjen (${this._initTries + 1} av 3) …`);
        this._retryT = setTimeout(() => this._connect(), 1000);
        return;
      }
      netStatus(connectHelp(this._lastErr), true);
      toast('Får ikke kontakt med rommet');
      return this._drop();
    }
    if(hostGone && ++this._fails >= 6){ toast('Rommet finnes ikke lenger'); return this._drop(); }
    netBar(true);
    // i bakgrunnen venter vi til skjermen er tilbake
    if(document.hidden){ this._waiting = true; return; }
    this._tries++;
    this._retryT = setTimeout(() => this._connect(), Math.min(800 * this._tries, 4000));
  },
  _drop(){ this.leave(); this.onDrop && this.onDrop(); },

  /* Livstegn hvert 2,5 sekund begge veier, så døde forbindelser oppdages */
  _beat(){
    const now = Date.now(), slept = now - (this._tick || now) > 6000;
    this._tick = now;
    if(!this.peer) return;
    if(this.host){
      for(const [key, c] of Object.entries(this.conns)){
        if(slept) c._seen = now; // det var vi som sov, ikke de
        if(now - c._seen > 10000) this._lost(key, c);
        else try{ c.open && c.send({t:'_ping'}); }catch{}
      }
    } else if(this.conn){
      if(now - this._seen > 8000) this._retry(false);
      else try{ this.conn.open && this.conn.send({t:'_ping'}); }catch{}
    }
  },
  _error(e){
    const m = e.type === 'peer-unavailable' ? 'Fant ikke rommet – sjekk koden' :
              e.type === 'network' || e.type === 'server-error' ? 'Får ikke kontakt med server' : 'Nettverksfeil: ' + e.type;
    toast(m);
    this._drop();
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
setInterval(() => Net._beat(), 2500);

/* Fast id for denne fanen, så verten kjenner deg igjen når du kobler til på nytt */
function tabKey(){
  let k = '';
  try{ k = sessionStorage.getItem('ordspill-id') || ''; }catch{}
  if(!/^k[\w]{8,}$/.test(k)){ k = 'k' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); try{ sessionStorage.setItem('ordspill-id', k); }catch{} }
  return k;
}
/* Husker rommet, så siden kobler seg til igjen hvis mobilen laster den på nytt */
const Session = {
  save(s){ try{ sessionStorage.setItem('ordspill-rom', JSON.stringify({...s, t:Date.now()})); }catch{} },
  get(){ try{ return JSON.parse(sessionStorage.getItem('ordspill-rom')); }catch{ return null; } },
  clear(){ try{ sessionStorage.removeItem('ordspill-rom'); }catch{} }
};
/* Varig beskjed under «Bli med», så man ser hva som skjer */
function netStatus(text, err){
  const el = document.getElementById('netStatus'); if(!el) return;
  el.hidden = !text; el.textContent = text; el.classList.toggle('err', !!err);
}
function connectHelp(type){
  const t = type ? ` (${type})` : '';
  if(['network', 'server-error', 'socket-error', 'socket-closed'].includes(type))
    return `Får ikke kontakt med serveren som setter opp rommene. Sjekk nettet og prøv igjen om litt.${t}`;
  return `Fikk ikke satt opp forbindelsen til verten. Det skjer oftest på mobildata eller nettverk med streng brannmur. Prøv å koble både deg og verten til samme wifi, eller bytt mellom wifi og mobildata, og trykk «Bli med» igjen.${t}`;
}
function netBar(on){
  let b = document.getElementById('netBar');
  if(!b){ if(!on) return; b = document.createElement('div'); b.id = 'netBar'; b.className = 'netbar'; b.textContent = 'Mistet forbindelsen – kobler til igjen …'; document.body.appendChild(b); }
  b.hidden = !on;
}
/* Tilbake til siden: sjekk forbindelsen med en gang */
document.addEventListener('visibilitychange', () => {
  if(document.hidden || !Net.peer) return;
  if(Net.host){ if(Net.peer.disconnected && !Net.peer.destroyed) try{ Net.peer.reconnect(); }catch{} return; }
  if(Net._waiting) return Net._connect();
  // har vi ikke hørt fra verten på en stund, kobler vi til på nytt hvis ingenting kommer snart
  if(Date.now() - Net._seen > 4000) Net._seen = Math.min(Net._seen, Date.now() - 5500);
});
addEventListener('pagehide', e => { if(!e.persisted) Net.unload(); });
addEventListener('pageshow', e => { if(e.persisted && Net.peer && !Net.host) Net._retry(false); });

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
    $('#lobbyPlayers').innerHTML = playerRows();
  };
  Net.renderLobby = renderLobby;
  Net.showLobby = showLobby;
  $('#hostBtn').onclick = () => { const n = needName(); if(n) Net.create(n, showLobby); };
  const join = () => { const n = needName(); if(n) Net.join($('#joinCode').value, n, () => { if(opts.joined) opts.joined(); }); };
  $('#joinBtn').onclick = join;
  const st = document.createElement('p');
  st.id = 'netStatus'; st.className = 'small netstatus'; st.hidden = true;
  $('#joinBtn').parentNode.after(st);
  $('#joinCode').addEventListener('keydown', e => { if(e.key === 'Enter') join(); });
  $('#roomCopy').onclick = () => copy($('#roomLink').value);
  $('#lobbyStart').onclick = () => {
    // en TV-skjerm (p.tv) viser bare spillet og teller ikke som spiller
    const n = Net.list().filter(p => !p.tv).length;
    if(!n) return toast('Ingen spillere har blitt med ennå');
    if(n < 2 && !confirm(Net.me() && Net.me().tv ? 'Bare én spiller er med. Starte likevel?' : 'Du er alene i rommet. Starte likevel?')) return;
    opts.start();
  };
  // verten kan fjerne spillere, både i lobbyen og under spillet
  const kick = e => {
    const b = e.target.closest('[data-kick]'); if(!b) return;
    const p = Net.players[b.dataset.kick]; if(!p) return;
    if(confirm(`Fjerne ${p.name} fra rommet?`)){ Net.kick(b.dataset.kick); renderLobby(); renderNetPanel(); }
  };
  $('#lobbyPlayers').addEventListener('click', kick);
  const panel = document.createElement('div');
  panel.className = 'modal'; panel.id = 'netPanel';
  panel.innerHTML = '<div class="box"><h2>Spillere</h2><ul class="players" id="netPanelList"></ul><p class="small">Frakoblede spillere beholder plassen og poengene i fem minutter, så de kan komme tilbake. Fjernede spillere kan ikke bli med igjen i dette rommet.</p><div class="btns" style="margin-top:12px"><button class="btn sec" id="netPanelClose">Lukk</button></div></div>';
  document.body.appendChild(panel);
  const renderNetPanel = () => { if(panel.classList.contains('on')) $('#netPanelList').innerHTML = playerRows(); };
  panel.addEventListener('click', e => { if(e.target === panel || e.target.id === 'netPanelClose') panel.classList.remove('on'); else kick(e); });
  const hdr = $('.hdr-right');
  if(hdr){
    const btn = document.createElement('button');
    btn.className = 'iconbtn'; btn.id = 'netPlayersBtn'; btn.title = 'Spillere'; btn.textContent = '👥'; btn.hidden = true;
    btn.onclick = () => { panel.classList.add('on'); renderNetPanel(); };
    hdr.insertBefore(btn, hdr.firstChild);
    setInterval(() => {
      btn.hidden = !(Net.host && Net.online && !$('#menu').classList.contains('on') && !$('#lobby').classList.contains('on'));
      if(btn.hidden) panel.classList.remove('on'); else renderNetPanel();
    }, 1000);
  }

  const [k, v] = location.hash.slice(1).split('=');
  const code = k === 'rom' && v ? v.toUpperCase() : '';
  const sess = Session.get();
  if(sess && sess.prefix === Net.prefix && Date.now() - sess.t < 4 * 3600e3 && (!code || code === sess.code)){
    // siden ble lastet på nytt mens vi var i et rom: bli med igjen automatisk
    const go = () => { if(!Net.online && window.Peer) Net.join(sess.code, sess.name, () => { if(opts.joined) opts.joined(); }); };
    if(document.readyState === 'complete') go(); else addEventListener('load', go, {once:true});
  } else if(code){ $('#joinCode').value = code; toast('Skriv navnet ditt og trykk «Bli med»'); }
}
/* Spillerliste for lobbyen og spillerpanelet */
function playerRows(){
  return Net.list().map(p => {
    const tag = p.tv ? 'Viser spillet' : p.id === Net.hostId ? 'Vert' : p.off ? 'frakoblet' : '';
    const kick = Net.host && p.id !== Net.myId ? `<button class="kick" data-kick="${esc(p.id)}" title="Fjern ${esc(p.name)}">Fjern</button>` : '';
    return `<li class="${p.off ? 'off' : ''}"><span><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.id === Net.myId ? ' (deg)' : ''}</span><span class="small">${tag} ${kick}</span></li>`;
  }).join('');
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
