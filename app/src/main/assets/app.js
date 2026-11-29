/* Slate: one month of spending, a fresh start every month. Everything stays on the phone. */
(function () {
  'use strict';
  var P = window.SmsParser, A = window.Android, DAY = 86400000;
  // ---------- categories: a rich starting set, and people can add, rename, recolour, cap, reorder or hide them ----------
  var DEF_CATS = [
    ['food', 'utensils', 'Food', '#c2703d'], ['groceries', 'shopping-basket', 'Groceries', '#5b8f4e'], ['travel', 'car-taxi-front', 'Travel', '#4a7fb0'], ['fuel', 'fuel', 'Fuel', '#3f8c99'],
    ['shopping', 'shopping-bag', 'Shopping', '#b34d64'], ['bills', 'lightbulb', 'Bills & home', '#c09a3a'], ['rent', 'house', 'Rent', '#a5793f'], ['emi', 'landmark', 'EMI & loans', '#5b6aa8'],
    ['education', 'book-open', 'Education', '#7a5fa3'], ['kids', 'baby', 'Kids', '#9c5a8a'], ['health', 'pill', 'Health', '#b5523b'], ['personal', 'scissors', 'Personal care', '#7d6a58'],
    ['subs', 'tv', 'Subscriptions', '#3d8a74'], ['fun', 'clapperboard', 'Fun', '#c2703d'], ['gifts', 'gift', 'Gifts', '#b34d64'], ['charity', 'hand-heart', 'Charity', '#3d8a74'],
    ['people', 'users', 'Family & friends', '#6b7680'], ['cash', 'banknote', 'Cash', '#8a9443'], ['other', 'shapes', 'Other', '#8f9499']
  ];
  var FALL = { fuel: 'travel', rent: 'bills', emi: 'bills', education: 'bills', subs: 'bills', kids: 'people', personal: 'shopping', gifts: 'people', charity: 'people' };
  // icons a person can give their own categories and goals (Lucide line icons, see icons.js)
  var CICONS = 'utensils coffee pizza beer cake-slice shopping-basket carrot beef fish car-taxi-front bus train-front plane fuel square-parking car bike shopping-bag shirt footprints gem lightbulb smartphone wifi flame droplet house wrench landmark credit-card book-open graduation-cap pencil baby pill stethoscope glasses scissors dumbbell tv gamepad-2 clapperboard music camera gift party-popper hand-heart moon-star users dog cat sprout briefcase receipt package banknote piggy-bank trending-up tag heart star shapes'.split(' ');
  var GICONS = 'target bike car smartphone laptop headphones watch camera gamepad-2 plane palmtree moon-star house sofa gem shirt footprints graduation-cap book-open baby gift party-popper stethoscope life-buoy piggy-bank sprout dog trophy heart star'.split(' ');
  var SW = ['#c2703d', '#b5523b', '#b34d64', '#9c5a8a', '#7a5fa3', '#5b6aa8', '#4a7fb0', '#3f8c99', '#3d8a74', '#5b8f4e', '#8a9443', '#c09a3a', '#a5793f', '#7d6a58', '#6b7680', '#8f9499'];
  // colour moods: the chrome stays quiet, the slate, the accent and the category inks change. Same slot order as SW
  var MOODS = {
    graphite: { n: 'Graphite', slate: '#1f2426', acc: '#dfac4e', bg: ['#f3f3f2', '#111213'], sw: SW },
    sage: { n: 'Sage & clay', slate: '#2e3a30', acc: '#d98c6f', bg: ['#f3f3ef', '#111311'],
      sw: ['#c8775a', '#b5603f', '#c08a80', '#a8798a', '#8a6a86', '#6f7f99', '#7c97a8', '#6f9a92', '#5f8a76', '#8fa58a', '#7a8a55', '#c9a24b', '#b8875a', '#94816f', '#7f8a83', '#a3a29b'] },
    rose: { n: 'Rose & plum', slate: '#3a2a35', acc: '#e3a3a6', bg: ['#f5f2f2', '#131112'],
      sw: ['#d0907f', '#c47f86', '#a35d6f', '#7a4e6b', '#9d8fb5', '#7d8bab', '#8eaabb', '#7d9d8f', '#93ab98', '#a3b5a0', '#9a9a6b', '#c9a24b', '#d6a07f', '#9c7b6f', '#a39191', '#9a9499'] },
    med: { n: 'Mediterranean', slate: '#1f3a44', acc: '#ec9078', bg: ['#f4f3ee', '#0f1314'],
      sw: ['#e07a5f', '#c9694a', '#b54a4f', '#8c5a7a', '#6a5a9c', '#3d5a80', '#6b8cc0', '#4f8a8b', '#5aa39a', '#8fbfa8', '#7d9152', '#d9b44a', '#d9a441', '#9a7b5c', '#7d8a8c', '#a8a59c'] }
  };
  function mood() { return MOODS[state.mood] || MOODS.graphite; }
  function mc(hex) { var i = SW.indexOf(String(hex || '').toLowerCase()); return i >= 0 ? mood().sw[i] : hex; }   // a stored colour, shown in this mood
  // older versions stored emoji and bright colours: carry them over to the icon set and the muted palette
  var OLD_SW = ['#f97316', '#ef4444', '#f43f5e', '#ec4899', '#d946ef', '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', '#14b8a6', '#10b981', '#22c55e', '#84cc16', '#eab308', '#b45309', '#64748b'];
  var OLD_COL = { '#fb7185': '#b34d64', '#94a3b8': '#8f9499', '#f472b6': '#9c5a8a', '#9ca3af': '#8f9499' };
  var E2I = { '🍽️': 'utensils', '🍕': 'pizza', '🍔': 'utensils', '☕': 'coffee', '🍵': 'coffee', '🍺': 'beer', '🍰': 'cake-slice', '🛒': 'shopping-basket', '🥦': 'carrot', '🥩': 'beef', '🐟': 'fish', '🚕': 'car-taxi-front', '🛺': 'car-taxi-front', '🚌': 'bus', '🚆': 'train-front', '✈️': 'plane', '⛽': 'fuel', '🅿️': 'square-parking', '🚗': 'car', '🏍️': 'bike', '🛍️': 'shopping-bag', '👕': 'shirt', '👟': 'footprints', '💄': 'heart', '💍': 'gem', '💡': 'lightbulb', '📱': 'smartphone', '🌐': 'wifi', '🔥': 'flame', '💧': 'droplet', '🏠': 'house', '🛠️': 'wrench', '🧹': 'house', '🏦': 'landmark', '💳': 'credit-card', '📚': 'book-open', '🎓': 'graduation-cap', '✏️': 'pencil', '🧸': 'baby', '👶': 'baby', '🍼': 'baby', '💊': 'pill', '🏥': 'stethoscope', '🦷': 'stethoscope', '👓': 'glasses', '💇': 'scissors', '🧘': 'heart', '🏋️': 'dumbbell', '⚽': 'dumbbell', '📺': 'tv', '🎮': 'gamepad-2', '🎬': 'clapperboard', '🎵': 'music', '📸': 'camera', '🎁': 'gift', '🎉': 'party-popper', '🤲': 'hand-heart', '🕌': 'moon-star', '🕋': 'moon-star', '🤝': 'users', '👪': 'users', '👵': 'users', '🐶': 'dog', '🐱': 'cat', '🌱': 'sprout', '💼': 'briefcase', '🧾': 'receipt', '📦': 'package', '💵': 'banknote', '💰': 'piggy-bank', '📈': 'trending-up', '✨': 'shapes', '🏷️': 'tag', '🎯': 'target', '🚙': 'car', '💻': 'laptop', '🎧': 'headphones', '⌚': 'watch', '📷': 'camera', '🏖️': 'palmtree', '🛋️': 'sofa', '👗': 'shirt', '🩺': 'stethoscope', '🛟': 'life-buoy', '🚲': 'bike', '🔁': 'repeat' };
  function toIcon(e) { return window.ICONS[e] ? e : E2I[e] || E2I[String(e || '').replace(/️/g, '')] || 'tag'; }
  function toCol(c) { var i = OLD_SW.indexOf(String(c || '').toLowerCase()); return i >= 0 ? SW[i] : OLD_COL[String(c || '').toLowerCase()] || c || '#8f9499'; }
  function I(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + window.ICONS[toIcon(name)] + '</svg>'; }
  function cg(k, cls) { return I(bk(k)[0], cls); }                 // a category's icon
  function cdot(k) { return '<span class="dot" style="background:' + catColor(k) + '"></span>'; }
  var XI = I('x'), CHEV = I('chevron-right', 's16');
  var B = {}, ORDER = [];
  function buildCats() {
    B = {}; ORDER = [];
    state.cats.forEach(function (c) { B[c.k] = [c.e, c.n, c.c]; if (!c.hide) ORDER.push(c.k); });
    if (!B.other) B.other = ['shapes', 'Other', '#8f9499'];
    B.moved = ['repeat', 'Not a spend', '#8f9499'];
  }
  function bk(k) { return B[k] || (ui.catSnap && ui.catSnap[k]) || (k === '?' ? ['circle-help', 'Unsorted', '#8f9499'] : B.other); }
  function catOf(k) { for (var i = 0; i < state.cats.length; i++) if (state.cats[i].k === k) return state.cats[i]; return null; }
  function initCats() {
    if (!Array.isArray(state.cats) || !state.cats.length) state.cats = DEF_CATS.map(function (d) { return { k: d[0], e: d[1], n: d[2], c: d[3] }; });
    if ((state.catsV || 0) < 2) {           // people upgrading from the first version get the new starters too
      var have = {}; state.cats.forEach(function (c) { have[c.k] = 1; });
      DEF_CATS.forEach(function (d, i) { if (!have[d[0]]) state.cats.splice(Math.min(i, state.cats.length), 0, { k: d[0], e: d[1], n: d[2], c: d[3] }); });
      state.catsV = 2;
    }
    if (state.catsV < 3) {                  // v3: line icons instead of emoji, muted colours
      state.cats.forEach(function (c) { c.e = toIcon(c.e); c.c = toCol(c.c); });
      (state.goals || []).forEach(function (g) { g.emoji = toIcon(g.emoji); g.color = toCol(g.color); });
      state.catsV = 3;
    }
    buildCats();
  }
  function visible(k) { var c = catOf(k); if (c && !c.hide) return k; if (FALL[k]) return visible(FALL[k]); return c ? k : 'other'; }
  function catColor(k) { return mc(bk(k)[2] || '#8f9499'); }
  var MAP = { 'Food & Dining': 'food', 'Groceries': 'groceries', 'Shopping': 'shopping', 'Transport': 'travel', 'Fuel': 'fuel', 'Travel': 'travel', 'Bills & Utilities': 'bills', 'Rent & Housing': 'rent',
    'EMI & Loans': 'emi', 'Insurance': 'bills', 'Education': 'education', 'Fees & Charges': 'bills', 'Health': 'health', 'Entertainment': 'fun', 'Family & Personal': 'people', 'Charity & Donations': 'charity', 'Transfers': 'people',
    'Cash withdrawal': 'cash', 'Investments': 'moved', 'Card bill payment': 'moved', 'Self transfer': 'moved', 'Business': 'other', 'Other': 'other' };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  var state = { v: 1, month: '', txns: [], rules: {}, deleted: {}, budget: 0, notify: false, lastScan: 0, wrap: null, onboarded: false, fixed: [], iou: [], accts: {},
    cats: null, catsV: 0, archive: [], keepMonths: 24, autoCsv: true, theme: 'emerald', mood: 'graphite', mode: 'system', motion: 'lively', nScan: 0, nseen: {}, gapOk: {} };
  var ui = { tab: 'today', perm: true, denied: false, q: '', fb: '', selBar: -1, layer: null, sheet: null, anim: true, viz: 'donut', fresh: {} };

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inr(n) { var v = Math.round(Math.abs(n)); return (n < 0 ? '−' : '') + '₹' + v.toLocaleString('en-IN'); }
  function mkey(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function mname(k) { var a = k.split('-'); return MON[+a[1] - 1]; }
  function sod(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function monthStart() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1).getTime(); }
  function dim() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(); }
  function time(ts) { var d = new Date(ts), h = d.getHours(), m = d.getMinutes(); return ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' am' : ' pm'); }
  function iso(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function toast(msg, undo) { var t = document.getElementById('toast'); t.textContent = msg; if (undo && ui.undo) { var b = document.createElement('button'); b.textContent = 'Undo'; b.setAttribute('data-act', 'undo'); t.appendChild(b); } t.className = 'on' + (undo ? ' act' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ''; }, undo ? 5500 : 2400); }
  function spends(list) { return (list || state.txns).filter(function (t) { return t.dir === 'out' && t.b !== 'moved'; }); }
  function sum(list) { var s = 0; list.forEach(function (t) { s += t.amt; }); return s; }
  function toSort() { return state.txns.filter(function (t) { return t.b === '?'; }); }
  function snapshot() { ui.undo = JSON.stringify({ txns: state.txns, rules: state.rules, deleted: state.deleted }); }

  // ---------- fixed payments (EMIs, rent, subscriptions) and money lent / borrowed: these survive the monthly reset ----------
  function norm(x) { return String(x || '').replace(/\s+/g, ' ').trim(); }
  function fxPaid(f) {
    if (f.paid === state.month) return true;
    if (!f.keys || !f.keys.length) return false;
    return spends().some(function (t) { return f.keys.indexOf(P.merchantKey(t.who)) >= 0; });
  }
  function fxState() {
    var o = { total: 0, paid: 0, reserve: 0, nPaid: 0, next: null, today: new Date().getDate() };
    state.fixed.forEach(function (f) { var p = fxPaid(f); o.total += f.amt; if (p) { o.paid += f.amt; o.nPaid++; } else { o.reserve += f.amt; if (!o.next || (f.day || 99) < (o.next.day || 99)) o.next = f; } });
    return o;
  }
  function fxStatus(f) {
    if (fxPaid(f)) return ['Paid', 'ok'];
    var d = new Date().getDate();
    if (f.day && d > f.day) return ['Was due on the ' + f.day + nth(f.day), 'bad'];
    return [f.day ? (f.day === d ? 'Due today' : 'Due on the ' + f.day + nth(f.day)) : 'Not paid yet', 'wait'];
  }
  function iouTotals() { var o = { owed: 0, owe: 0, n: 0 }; state.iou.forEach(function (x) { if (x.done) return; o.n++; if (x.dir === 'lent') o.owed += x.amt; else o.owe += x.amt; }); return o; }
  function topBuckets() {
    var cnt = {}; spends().forEach(function (t) { if (B[t.b] && t.b !== 'moved') cnt[t.b] = (cnt[t.b] || 0) + 1; });
    var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
    ['food', 'groceries', 'travel', 'shopping'].forEach(function (k) { if (top.indexOf(k) < 0) top.push(k); });
    return top.slice(0, 3);
  }
  function applyPending() {
    var list = []; try { list = JSON.parse(A.takePending() || '[]'); } catch (e) { }
    list.forEach(function (p) { var b = norm(p.body), i; for (i = 0; i < state.txns.length; i++) { var t = state.txns[i]; if (rawIs(t, b) && B[p.b]) { t.b = p.b; t.edited = true; learn(t); break; } } });
  }

  function rawIs(t, b) { if (t.raw && norm(t.raw) === b) return true; return (t.raws || []).some(function (r) { return norm(r) === b; }); }
  // ---------- balances: you type the figure once, Slate keeps it moving ----------
  var PARSER_V = 2;    // bump when the parser changes how messages are read
  function alias(n) { return (state.alias && state.alias[n]) || n; }
  function ensureAccts() {
    if (!state.accts.Cash) state.accts.Cash = { type: 'cash', base: null };
    if (!state.acctOff) state.acctOff = {};
    state.txns.forEach(function (t) { if (t.acct && !state.accts[t.acct] && !state.acctOff[t.acct]) state.accts[t.acct] = { type: / Card( |$)/.test(t.acct) ? 'card' : 'bank', base: null }; });
  }
  function mutedDigits() { return Object.keys(state.acctOff || {}).filter(function (k) { return state.acctOff[k].mode === 'gone'; }).map(function (k) { var m = /(\d{3,6})$/.exec(k); return m ? m[1] : ''; }).filter(Boolean); }
  function balOf(name) {
    var a = state.accts[name]; if (!a || !a.base) return null;
    var v = a.base.v, n = 0, card = a.type === 'card', from = a.base.ts;
    // Banks print the real balance ("Avl Bal") in most SMS. The newest one after your figure wins, so a missed or doubled message can't make the tally drift.
    if (a.type === 'bank') state.txns.forEach(function (t) { if (t.acct === name && t.bal != null && t.ts > from) { from = t.ts; v = t.bal; } });
    state.txns.forEach(function (t) {
      if (t.ts <= from) return;
      if (t.acct === name) { v += (card ? t.dir === 'out' : t.dir === 'in') ? t.amt : -t.amt; n++; }
      else if (a.type === 'cash' && t.b === 'cash' && t.dir === 'out') { v += t.amt; n++; }      // cash taken out of a bank account lands in your wallet
    });
    return { v: v, n: n, ts: a.base.ts };
  }
  function balTotals() {
    var o = { have: 0, owe: 0, set: 0, all: 0 };
    Object.keys(state.accts).forEach(function (k) { o.all++; var b = balOf(k); if (!b) return; o.set++; if (state.accts[k].type === 'card') o.owe += b.v; else o.have += b.v; });
    return o;
  }
  // before transactions are cleared, bake them into each balance so nothing is lost
  function foldBalances(ts) { Object.keys(state.accts).forEach(function (k) { var b = balOf(k); if (b) state.accts[k].base = { v: b.v, ts: ts }; }); }
  function lastBankFigure(name) { for (var i = 0; i < state.txns.length; i++) { var t = state.txns[i]; if (t.acct === name && t.bal != null) return t; } return null; }

  // ---------- numbers ----------
  function calc() {
    var sp = spends(), today = sod(Date.now()), n = new Date(), spentMonth = sum(sp), spentToday = sum(sp.filter(function (t) { return t.ts >= today; }));
    var daysLeft = dim() - n.getDate() + 1, o = { spentMonth: spentMonth, spentToday: spentToday, daysLeft: daysLeft, day: n.getDate(), dim: dim(), budget: state.budget };
    o.moneyIn = sum(state.txns.filter(function (t) { return t.dir === 'in' && t.b !== 'moved'; }));
    var fx = fxState(); o.reserve = fx.reserve; o.fx = fx;
    var gm = goalMonth(); o.goalsMonth = gm.month; o.goalsToday = gm.today;
    if (state.budget > 0) {
      o.allow = Math.max((state.budget - fx.reserve - (gm.month - gm.today) - (spentMonth - spentToday)) / daysLeft, 0);
      o.leftToday = o.allow - spentToday - gm.today; o.leftMonth = state.budget - spentMonth - fx.reserve - gm.month;
      o.tomorrow = daysLeft > 1 ? Math.max(o.leftMonth / (daysLeft - 1), 0) : 0;
      o.mood = o.leftMonth < 0 || o.leftToday < 0 ? 'over' : (o.allow > 0 && spentToday / o.allow > 0.8) ? 'tight' : 'good';
    } else o.mood = 'plain';
    // streak: days in a row (up to today) at or under the flat daily limit
    var per = {}, i; sp.forEach(function (t) { var k = new Date(t.ts).getDate(); per[k] = (per[k] || 0) + t.amt; });
    o.per = per; o.streak = 0; o.best = 0; o.zero = 0;
    var lim = state.budget > 0 ? state.budget / o.dim : 0, run = 0;
    for (i = 1; i <= o.day; i++) { var v = per[i] || 0; if (!v) o.zero++; if (lim && v <= lim) { run++; if (run > o.best) o.best = run; } else run = 0; }
    o.streak = run;
    var cm = dayCompare(spentToday); o.yday = cm.yday; o.wkAvg = cm.wkAvg; o.vsY = cm.vsY; o.vsW = cm.vsW;
    return o;
  }
  // today against yesterday and against last week's daily average (reaches into the archive across a month change)
  function dayCompare(spentToday) {
    var n = new Date(), t0 = sod(Date.now()), y0 = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1).getTime(), w0 = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 7).getTime();
    var from = mkey(new Date(w0)), pool = spends(), first = Infinity;
    state.archive.forEach(function (e) { if (e.month >= from && Array.isArray(e.txns)) pool = pool.concat(spends(e.txns)); });
    function early(list) { (list || []).forEach(function (t) { if (t.ts < first) first = t.ts; }); }
    early(state.txns); state.archive.forEach(function (e) { early(e.txns); });
    var yday = 0, wk = 0;
    pool.forEach(function (t) { if (t.ts >= y0 && t.ts < t0) yday += t.amt; if (t.ts >= w0 && t.ts < t0) wk += t.amt; });
    // a new user with only a few days of history gets the average of those days, not a diluted seven
    var days = first >= t0 ? 0 : Math.min(7, Math.max(1, Math.round((t0 - sod(Math.max(first, w0))) / 864e5))), wkAvg = days ? wk / days : 0;
    function vs(a, b) { if (!days) return null; if (b <= 0) return { p: a > 0 ? null : 0, up: a > 0 }; var p = Math.round((a - b) / b * 100); return { p: Math.abs(p), up: p > 0 }; }
    return { yday: yday, wkAvg: wkAvg, vsY: vs(spentToday, yday), vsW: vs(spentToday, wkAvg) };
  }
  function cmpChips(c, cls) {         // "▲ 23% vs yesterday ₹1,200" · "▼ 10% vs last week ₹1,540/day"
    function one(v, base, what, per) {
      if (!v) return '';
      var k = v.p === 0 ? 'eq' : v.up ? 'up' : 'dn', txt = k === 'eq' ? '= same as ' + what : v.p === null ? '▲ vs nothing ' + what : (v.up ? '▲ ' : '▼ ') + v.p + '% vs ' + what;
      return '<span class="' + k + '">' + txt + (v.p === null ? '' : ' <i>' + inr(base) + per + '</i>') + '</span>';
    }
    var h = one(c.vsY, c.yday, 'yesterday', '') + one(c.vsW, c.wkAvg, 'last week', '/day');
    return h ? '<div class="cmp ' + (cls || '') + '">' + h + '</div>' : '';
  }

  function summary() {
    var c = calc(), sp = spends(), by = {}, cnt = {}, big = null;
    sp.forEach(function (t) { by[t.b] = (by[t.b] || 0) + t.amt; var w = t.who || 'Unknown'; cnt[w] = (cnt[w] || 0) + 1; if (!big || t.amt > big.amt) big = t; });
    var cats = Object.keys(by).filter(function (k) { return k !== 'moved' && k !== '?'; }).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var fav = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    return { month: state.month, spent: c.spentMonth, budget: state.budget, n: sp.length, cats: cats, top: cats[0] ? cats[0][0] : '', big: big ? { who: big.who || 'Unknown', amt: big.amt } : null,
      fav: fav && cnt[fav] > 1 ? { who: fav, n: cnt[fav] } : null, zero: c.zero, best: c.best, avg: c.spentMonth / Math.max(c.day, 1), moneyIn: c.moneyIn, days: c.day };
  }

  // ---------- storage ----------
  function load() { try { var s = A.loadData(); if (s) { var o = JSON.parse(s); for (var k in o) state[k] = o[k]; } } catch (e) { } load2(); }
  function load2() { if (!Array.isArray(state.txns)) state.txns = []; if (!Array.isArray(state.goals)) state.goals = []; if (!state.rules) state.rules = {}; if (!state.deleted) state.deleted = {}; if (!Array.isArray(state.fixed)) state.fixed = []; if (!Array.isArray(state.iou)) state.iou = []; if (!state.accts) state.accts = {}; if (!state.alias) state.alias = {}; if (!Array.isArray(state.archive)) state.archive = []; if (!state.nseen) state.nseen = {}; if (!state.gapOk) state.gapOk = {}; initCats(); ensureAccts(); }
  var saveT;
  function pushLive() {
    var c = calc(), n = new Date(), known = P.KNOWN_WORDS.concat(Object.keys(state.rules)).filter(function (w) { return w.length >= 4; });
    var fixed = state.fixed.filter(function (f) { return !fxPaid(f) && f.keys && f.keys.length; }).map(function (f) { return f.keys[0] + '\t' + f.name.replace(/[\t\n]/g, ' ') + '\t' + f.amt; });
    try { A.setLive(JSON.stringify({ notify: !!state.notify, budget: state.budget || 0, month: state.month, day: n.getFullYear() * 10000 + (n.getMonth() + 1) * 100 + n.getDate(), spentMonth: c.spentMonth, spentToday: c.spentToday, yday: c.vsY ? c.yday : -1, wkAvg: c.vsW ? c.wkAvg : -1,
      reserve: c.reserve || 0, mute: mutedDigits().join('\n'), known: known.join('\n'), fixed: fixed.join('\n'), top: topBuckets().map(function (k) { return k + '\t' + bk(k)[1]; }).join('\n') })); } catch (e) { }
  }
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { A.saveData(JSON.stringify(state)); } catch (e) { toast('Could not save'); } pushLive(); }, 120); }

  // ---------- a fresh start every month ----------
  function csv(list) {
    var rows = [['Date', 'Time', 'Type', 'Amount', 'Paid to / from', 'Category', 'Account', 'Note']];
    list.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (t) { rows.push([iso(t.ts), time(t.ts), t.dir === 'out' ? 'Spent' : 'Received', t.amt, t.who, bk(t.b)[1], t.acct || '', t.note || '']); });
    return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); if (/^[=+\-@]/.test(c) && isNaN(c)) c = "'" + c; return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
  }
  function rollover() {
    var cur = mkey();
    if (!state.month) { state.month = cur; return; }
    if (state.month === cur) return;
    try { if (state.lastScan && A.hasSmsPermission()) ingest(state.lastScan - 5 * 60000, monthStart(), false); } catch (e) { }   // last few days of the old month
    foldBalances(monthStart() - 1);
    if (state.txns.length) {
      var csvText = csv(state.txns), e = archiveNow(dimOf(state.month)), w = e.w; w.saved = false;
      if (state.autoCsv !== false) try { w.saved = !!A.saveToDownloads('Slate-' + state.month + '.csv', 'text/csv', csvText); } catch (x) { }
      state.wrap = w; ui.showWrap = true;
    }
    state.txns = []; state.deleted = {}; state.nseen = {}; state.gapOk = {}; state.lastScan = 0; state.month = cur;
    save();
  }

  // ---------- reading SMS ----------
  function acctName(t) { return t.bank + (t.acctType === 'credit_card' ? ' Card' : '') + (t.last4 ? ' ••' + t.last4 : ''); }
  function bucketFor(t) { var k = P.merchantKey(t.merchant); if (k && state.rules[k] && B[state.rules[k]]) return state.rules[k]; return MAP[t.category] ? visible(MAP[t.category]) : '?'; }
  function ingest(since, until, full) {
    var list, have = {}, n = 0, max = state.lastScan;
    try { list = JSON.parse(A.readSms(String(Math.floor(since)))); } catch (e) { return -1; }
    state.txns.forEach(function (t) { have[t.id] = t; });
    list.forEach(function (m) {
      if (m.d >= until) return;
      var id = 's' + m.id; if (m.d > max) max = m.d;
      if (state.deleted[id] || (have[id] && !full)) return;
      var r = P.parseSms(m, {});
      if (have[id] && have[id].edited) { if (r.kind === 'txn') { have[id].acct = alias(acctName(r.txn)); if (r.txn.balance != null && r.txn.acctType !== 'credit_card') have[id].bal = r.txn.balance; else delete have[id].bal; } return; }   // keep your edits, but take the corrected account
      if (r.kind !== 'txn') { if (have[id] && full) { state.txns.splice(state.txns.indexOf(have[id]), 1); } return; }
      var x = r.txn, t = { id: id, ts: x.ts, amt: x.amount, dir: x.dir === 'debit' ? 'out' : 'in', who: x.merchant, acct: alias(acctName(x)), raw: x.raw, edited: false, note: '' };
      var off = state.acctOff && state.acctOff[t.acct];
      if (off && off.mode === 'gone') { state.deleted[id] = 1; (off.ids = off.ids || []).push(id); if (have[id]) state.txns.splice(state.txns.indexOf(have[id]), 1); return; }
      if (x.balance != null && x.acctType !== 'credit_card') t.bal = x.balance;
      t.b = bucketFor(x);
      if (t.dir === 'in' && t.b === '?') t.b = 'other';                // money in never needs sorting
      if (!have[id]) {               // the same spend may already be here from an imported spreadsheet: adopt it instead of doubling up
        var mk2 = minuteKey(t.ts, t.amt, t.dir), imp = null;
        for (var q = 0; q < state.txns.length; q++) { var y = state.txns[q]; if (/^i/.test(y.id) && minuteKey(y.ts, y.amt, y.dir) === mk2) { imp = y; break; } }
        if (imp) { t.b = imp.b; t.note = imp.note; t.edited = true; state.txns[state.txns.indexOf(imp)] = t; have[id] = t; return; }
        var al = twin(t, 'SMS');            // the same payment already came in from GPay, PhonePe or a bank email
        if (al && /^n/.test(al.id)) {
          if (al.edited || t.b === '?') t.b = al.b; t.note = al.note; t.edited = !!al.edited; if (al.who) t.who = al.who;   // payment apps show the name you know
          t.srcs = (al.srcs || []).concat('SMS'); t.raws = (al.raws || [al.raw]).concat(t.raw);
          state.nseen[al.id] = 1; state.txns[state.txns.indexOf(al)] = t; have[id] = t; return;
        }
        if (al) { mergeInto(al, t, 'SMS'); return; }
        t.srcs = ['SMS'];
      } else { t.srcs = have[id].srcs || ['SMS']; if (have[id].raws) t.raws = have[id].raws; if (!t.who) t.who = have[id].who; }
      if (have[id]) state.txns[state.txns.indexOf(have[id])] = t; else { state.txns.push(t); n++; if (state.lastScan) ui.fresh[id] = 1; }
    });
    state.lastScan = Math.max(max, state.lastScan);
    ensureAccts();
    return n;
  }
  // ---------- payment-app and bank-email alerts: the spends banks stop texting about ----------
  function notifOn() { try { return !!A.hasNotifAccess(); } catch (e) { return false; } }
  function twin(t, src) {           // the same payment from another source: same direction and amount, within 20 minutes
    var best = null, gap = 20 * 60000;
    state.txns.forEach(function (y) {
      if (y === t || !/^[sn]/.test(y.id) || y.dir !== t.dir || Math.abs(y.amt - t.amt) > .009 || (y.srcs || [srcOf(y)]).indexOf(src) >= 0) return;
      if (/^s/.test(y.id) && src === 'SMS') return;              // two SMS are two payments
      var d = Math.abs(y.ts - t.ts); if (d <= gap) { gap = d; best = y; }
    });
    return best;
  }
  function mergeInto(y, t, src) {
    y.srcs = (y.srcs || [srcOf(y)]).concat(src); y.raws = (y.raws || [y.raw]).concat(t.raw);
    if (!y.who && t.who) y.who = t.who; if (!y.acct && t.acct) y.acct = t.acct;
    if (y.b === '?' && t.b !== '?' && !y.edited) y.b = t.b;
  }
  function ingestNotifs(since) {
    var list, n = 0;
    try { list = JSON.parse(A.readNotifs(String(Math.floor(since)))); } catch (e) { return 0; }
    var have = {}; state.txns.forEach(function (t) { have[t.id] = 1; });
    list.forEach(function (m) {
      var id = 'n' + m.id; if (m.d > (state.nScan || 0)) state.nScan = m.d;
      if (m.d < monthStart() || have[id] || state.deleted[id] || state.nseen[id]) return;
      var r = P.parseNotif(m, {}); if (r.kind !== 'txn') return;
      var x = r.txn, t = { id: id, ts: x.ts, amt: x.amount, dir: x.dir === 'debit' ? 'out' : 'in', who: x.merchant, acct: x.acctType === 'unknown' ? '' : alias(acctName(x)), raw: x.raw, edited: false, note: '', srcs: [x.src] };
      var off = t.acct && state.acctOff && state.acctOff[t.acct];
      if (off && off.mode === 'gone') { state.nseen[id] = 1; return; }
      if (x.balance != null && x.acctType !== 'credit_card' && t.acct) t.bal = x.balance;
      t.b = bucketFor(x); if (t.dir === 'in' && t.b === '?') t.b = 'other';
      state.nseen[id] = 1;
      var y = twin(t, x.src);
      if (y) { mergeInto(y, t, x.src); return; }
      state.txns.push(t); n++; if (state.nScan) ui.fresh[id] = 1;
    });
    return n;
  }
  // A bank SMS that prints the balance lets Slate check its arithmetic: if the balance fell more than the spends it saw, money left without a message.
  function when(ts) { var d = new Date(ts); return DOW[d.getDay()] + ' ' + d.getDate() + ', ' + time(ts); }
  function gaps(assign) {
    var out = [];
    Object.keys(state.accts).forEach(function (name) {
      if (state.accts[name].type !== 'bank') return;
      var list = state.txns.filter(function (t) { return t.acct === name; }).sort(function (a, b) { return a.ts - b.ts; }), prev = null, moved = 0, i;
      for (i = 0; i < list.length; i++) {
        var t = list[i];
        if (prev) moved += t.dir === 'in' ? t.amt : -t.amt;
        if (t.bal == null) continue;
        if (prev) {
          var diff = Math.round((prev.bal + moved - t.bal) * 100) / 100, from = prev.ts, to = t.ts, dir = diff > 0 ? 'out' : 'in', amt = Math.abs(diff);
          if (amt >= 1 && assign) {         // payment-app entries with no account in that window that add up to the gap belong to it
            var loose = state.txns.filter(function (y) { return !y.acct && y.dir === dir && y.ts > from && y.ts <= to; }), tot = 0;
            loose.forEach(function (y) { tot += y.amt; });
            var one = loose.filter(function (y) { return Math.abs(y.amt - amt) < 1; })[0];
            if (one) { one.acct = name; one.acctGuess = true; amt = 0; } else if (loose.length && Math.abs(tot - amt) < 1) { loose.forEach(function (y) { y.acct = name; y.acctGuess = true; }); amt = 0; }
          }
          var key = name + '|' + t.id;
          if (amt >= 1 && !(state.gapOk && state.gapOk[key])) out.push({ key: key, acct: name, amt: amt, dir: dir, from: from, to: to });
        }
        prev = t; moved = 0;
      }
    });
    return out;
  }
  function addGapTxn(acct, amt, dir, ts, note) {
    var t = { id: 'g' + ts.toString(36) + Math.round(amt * 100).toString(36), ts: ts, amt: amt, dir: dir, who: dir === 'out' ? 'Unrecorded spend' : 'Unrecorded money in', acct: acct, raw: '', edited: true, note: note || '', b: dir === 'out' ? '?' : 'other', srcs: ['Balance'] };
    if (find(t.id)) return;
    state.txns.push(t); state.txns.sort(function (a, b) { return b.ts - a.ts; }); save(); renderA();
    if (dir === 'out') editSheet(t, false); else toast('Added as money in');
  }
  function gapNotices() {
    return gaps(false).slice(0, 2).map(function (g) {
      return '<div class="notice accent">' + I('circle-alert') + '<div class="grow"><b><span class="num">' + inr(g.amt) + '</span> ' + (g.dir === 'out' ? 'left' : 'reached') + ' ' + esc(g.acct) + ' with no message</b><span class="s">The balance your bank sent ' + when(g.to) + ' does not match the entries since ' + when(g.from) + '</span>' +
        '<div class="acts"><button class="btn sm pri" data-act="gapAdd" data-v="' + esc(g.key) + '">Add it as ' + (g.dir === 'out' ? 'a spend' : 'money in') + '</button><button class="btn sm" data-act="gapNo" data-v="' + esc(g.key) + '">It is fine</button></div></div></div>';
    }).join('');
  }
  function notifOffer() {
    if (notifOn() || (state.notifSnooze && Date.now() - state.notifSnooze < 14 * DAY)) return '';
    return '<div class="notice">' + I('bell') + '<div class="grow"><b>Catch the spends your bank stops texting</b><span class="s">From 1 January, HDFC sends no SMS for UPI payments up to ₹500. Slate can read GPay, PhonePe, Paytm, BHIM and bank email alerts instead</span>' +
      '<div class="acts"><button class="btn sm pri" data-act="notifAsk">Turn on</button><button class="btn sm" data-act="notifLater">Not now</button></div></div></div>';
  }
  function notifSheet() {
    sheet('<div class="hd"><b>Payment app alerts</b><button class="x" data-act="close" aria-label="Close">' + XI + '</button></div>' +
      '<p class="mute" style="margin:0 0 12px">Banks are dropping SMS for small UPI payments. From 1 January HDFC stops them for anything up to ₹500, though its emails continue. Slate can read the notifications your payment and email apps already show, so those spends still land here.</p>' +
      '<div class="card" style="padding:0 16px"><div class="kv"><span class="lead">' + I('smartphone') + '<span><b>Payment apps</b><br><span class="mute small">GPay, PhonePe, Paytm, BHIM, Amazon Pay, CRED, WhatsApp Pay</span></span></span></div>' +
      '<div class="kv"><span class="lead">' + I('landmark') + '<span><b>Bank apps</b><br><span class="mute small">HDFC, ICICI, Axis, SBI, Kotak, IDFC First</span></span></span></div>' +
      '<div class="kv"><span class="lead">' + I('mail') + '<span><b>Bank emails</b><br><span class="mute small">Alerts in Gmail or Outlook, read from the notification only</span></span></span></div></div>' +
      '<p class="mute small" style="margin:0 4px 16px">Only notifications from these apps that mention an amount are kept, on this phone. Slate has no internet access, and a payment reported by both an SMS and an app is counted once.</p>' +
      '<button class="btn pri" data-act="notifGo">Open notification access</button>' +
      '<p class="mute small" style="margin:12px 4px 0">Find Slate in the list and switch it on. If Android says it is restricted (apps installed outside the Play Store), open app settings, tap ⋮, choose Allow restricted settings, then try again.</p>', 'notif');
  }

  function scan(full) {
    if (!A.hasSmsPermission()) { ui.perm = false; render(); return 0; }
    ui.perm = true;
    var n = ingest(Math.max(monthStart() - 1, full ? 0 : state.lastScan - 5 * 60000), Infinity, full);
    if (n < 0) { toast('Could not read messages'); return 0; }
    if (notifOn()) n += ingestNotifs(full ? monthStart() - 1 : Math.max((state.nScan || 0) - 5 * 60000, monthStart() - 1));
    gaps(true);
    applyPending();
    state.txns.sort(function (a, b) { return b.ts - a.ts; });
    save(); render();
    return n;
  }

  // ---------- views ----------
  var IC = { today: 'sun', month: 'chart-column', bals: 'wallet', more: 'menu', gear: 'settings' };
  function head(label, title) {
    return '<div class="top"><div class="grow"><h1>' + title + '</h1><div class="sub">' + label + '</div></div><button class="icon" data-act="settings" aria-label="Settings">' + I('settings', 's20') + '</button></div>';
  }
  function menuSheet() {
    var n = toSort().length, bt = balTotals(), fx = fxState(), io = iouTotals();
    function row(act, v, icon, name, meta) { return '<div class="kv" data-act="' + act + '" data-v="' + v + '"><span class="lead">' + I(icon) + '<span><b>' + name + '</b>' + (meta ? '<br><span class="mute small">' + meta + '</span>' : '') + '</span></span>' + CHEV + '</div>'; }
    sheet('<div class="hd"><b>More</b><button class="x" data-act="close" aria-label="Close">' + XI + '</button></div><div class="card" style="padding:4px 16px;margin-top:8px">' +
      (n ? row('goSort', '', 'circle-help', 'Sort spends', n + ' waiting') : '') + row('goFixed', '', 'pin', 'Fixed payments', state.fixed.length ? fx.nPaid + ' of ' + state.fixed.length + ' paid' : 'EMIs, rent, fees') +
      row('goIou', '', 'hand-coins', 'Lent & borrowed', io.n ? io.n + ' open' : 'Track who owes whom') + row('goGoals', '', 'target', 'Goals & wishlist', goals().length ? inr(goalsSaved()) + ' saved' : 'Save for what you want') + '</div><div class="card" style="padding:4px 16px">' +
      row('goCats', '', 'tag', 'Categories', state.cats.length + ' · add your own') + row('goArch', '', 'archive', 'Archive', state.archive.length ? state.archive.length + ' month' + (state.archive.length === 1 ? '' : 's') + ' kept' : 'Past months live here') +
      row('notifAsk', '', 'bell', 'Payment app alerts', notifOn() ? 'On' : 'Off · catches UPI spends banks stop texting') + row('goSettings', '', 'settings', 'Settings', 'Limit, notifications, export') + '</div>', 'menu');
  }
  function navClassic() {
    var n = toSort().length;
    function tab(k, label, act) { return '<button class="t' + (ui.tab === k ? ' on' : '') + '" data-act="' + (act || 'tab') + '" data-v="' + k + '">' + I(IC[k]) + label + (k === 'more' && n ? '<u>' + n + '</u>' : '') + '</button>'; }
    document.getElementById('nav').innerHTML = !ui.perm || !state.onboarded ? '' :
      tab('today', 'Today') + tab('bals', 'Balances') + tab('month', mname(state.month)) + tab('more', 'More', 'menu') + '<button class="add" data-act="add" aria-label="Add a spend">' + I('plus') + '</button>';
  }
  function viewTodayClassic() {
    var c = calc(), n = new Date(), ts = toSort(), h;
    h = '<div class="top"><div class="grow"><h1>Today</h1><div class="sub">' + DOW[n.getDay()] + ', ' + n.getDate() + ' ' + mname(state.month) + '</div></div><button class="icon" data-act="settings" aria-label="Settings">' + I('settings', 's20') + '</button></div>';
    h += hero(c);
    if (ts.length) h += '<button class="sortpill" data-act="sort"><span class="n num">' + ts.length + '</span><span class="grow"><b>Sort ' + (ts.length === 1 ? 'this spend' : 'these spends') + '</b><span class="s">One tap each. Slate remembers for next time</span></span>' + CHEV + '</button>';
    h += gapNotices() + notifOffer();
    h += glance(c) + capChips() + goalsStrip(c);
    h += '<div class="facts"><div class="fact"><div class="k">Per day</div><div class="v num">' + inr(c.spentMonth / c.day) + '</div></div><div class="fact"><div class="k">This month</div><div class="v num">' + inr(c.spentMonth) + '</div></div>' +
      '<div class="fact"><div class="k">' + (state.budget > 0 ? 'Days on track' : 'No-spend days') + '</div><div class="v num">' + (state.budget > 0 ? (c.streak ? c.streak + ' in a row' : '0') : c.zero) + '</div></div></div>';
    var bt = balTotals();
    var free = bt.have - bt.owe - c.reserve - iouTotals().owe - goalsSaved();
    h += '<button class="slim" data-act="tab" data-v="bals">' + I('wallet') + '<span class="grow">' + (bt.set ? '<b class="num">' + inr(bt.have) + '</b> in hand · <b class="num ' + (free < 0 ? 'neg' : 'pos') + '">' + inr(free) + '</b> truly free' : 'Enter your balances once and Slate keeps them current') + '</span>' + CHEV + '</button>';
    var fx = c.fx, io = iouTotals();
    h += '<div class="duo"><button class="tile" data-act="fixed"><span class="k">' + I('pin', 's16') + 'Fixed payments</span>' + (state.fixed.length ? '<b class="num">' + fx.nPaid + ' of ' + state.fixed.length + ' paid</b><span class="s">' + (fx.reserve ? inr(fx.reserve) + ' to go' : 'All done this month') + '</span>' : '<b>Add EMIs, rent</b><span class="s">Set aside before you spend</span>') + '</button>' +
      '<button class="tile" data-act="iou"><span class="k">' + I('hand-coins', 's16') + 'Lent & borrowed</span>' + (io.n ? '<b class="num">' + (io.owed ? 'Owed ' + inr(io.owed) : 'You owe ' + inr(io.owe)) + '</b><span class="s">' + (io.owed && io.owe ? 'You owe ' + inr(io.owe) : io.n + ' open') + '</span>' : '<b>Track an IOU</b><span class="s">Who owes whom</span>') + '</button></div>';
    var recent = state.txns.slice(0, 6);
    h += '<div class="card" style="padding-bottom:4px"><h2>Latest</h2>' + (recent.length ? recent.map(function (t) { return txRow(t); }).join('') : '<div class="empty">Nothing yet this month.<br>Spends appear here as your bank and payment apps report them.</div>') +
      (state.txns.length > 6 ? '<button class="btn" style="margin:8px 0 12px" data-act="tab" data-v="month">See all ' + state.txns.length + '</button>' : '') + '</div>';
    return h;
  }
  function look() { return 'classic'; }        // v3: one designed look; the older looks are retired
  function applyLook() {
    document.body.setAttribute('data-look', 'classic');
    var dark = isDark(); applyTheme();
    try { A.setChrome(mood().bg[dark ? 1 : 0], dark); } catch (e) { }
  }
  function nav() { navClassic(); }
  function viewToday() { return viewTodayClassic(); }
  function srcOf(t) {          // where an entry came from, passbook style
    if (t.srcs && t.srcs.length) return t.srcs.join(' + ');
    return /^s/.test(t.id) ? 'SMS' : /^n/.test(t.id) ? 'Alert' : /^i/.test(t.id) ? 'Import' : /^g/.test(t.id) ? 'Balance' : 'Typed';
  }
  function txRow(t, ro) {
    var q = t.b === '?', d = new Date(t.ts);
    return '<div class="tx' + (ui.fresh[t.id] && !ro ? ' fresh' : '') + '"' + (ro ? '' : ' data-act="edit" data-v="' + esc(t.id) + '"') + '><div class="em' + (q ? ' q' : '') + '">' + cg(t.b) + '</div><div class="grow"><div class="who ell">' + esc(t.who || (t.dir === 'in' ? 'Money in' : 'Unknown')) + '</div>' +
      '<div class="meta ell">' + (q ? 'Tap to sort' : cdot(t.b) + esc(bk(t.b)[1])) + ' · ' + (ro ? d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + ' · ' : '') + time(t.ts) + (t.acct ? ' · ' + esc(t.acct) : '') + '</div></div>' +
      '<div class="side"><div class="amt num' + (t.dir === 'in' ? ' in' : '') + '">' + (t.dir === 'in' ? '+' : '') + inr(t.amt) + '</div><div class="src">' + esc(srcOf(t)) + '</div></div></div>';
  }
  function hero(c) {            // the slate: today's figure in chalk, the last two weeks ruled underneath
    var n = new Date(), h = '<div class="slate"><div class="sl-top"><span>Spent today</span><span class="mono">' + DOW[n.getDay()] + ' ' + n.getDate() + ' ' + MON[n.getMonth()].slice(0, 3) + '</span></div>';
    h += '<div class="sl-big num" data-count="' + c.spentToday + '">' + inr(c.spentToday) + '</div>' + slCmp(c);
    var bars = '', max = 1, i, d, days = 14, a = state.month.split('-');
    for (i = days - 1; i >= 0; i--) { d = c.day - i; if (d >= 1 && (c.per[d] || 0) > max) max = c.per[d]; }
    for (i = days - 1; i >= 0; i--) { d = c.day - i; var v = d >= 1 ? (c.per[d] || 0) : 0; bars += '<i class="' + (i === 0 ? 'now' : !v ? 'z' : '') + '" style="height:' + (v ? Math.max(v / max * 100, 6) : 4).toFixed(0) + '%"></i>'; }
    var first = new Date(+a[0], +a[1] - 1, Math.max(c.day - days + 1, 1));
    h += '<div class="tally" aria-hidden="true">' + bars + '</div><div class="tally-ax"><span>' + (c.day - days + 1 >= 1 ? first.getDate() + ' ' + MON[first.getMonth()].slice(0, 3) : '1 ' + MON[n.getMonth()].slice(0, 3)) + '</span><span>Today</span></div>';
    if (c.mood === 'plain') {
      h += '<div class="sl-foot"><b class="num">' + inr(c.spentMonth) + '</b> so far in ' + mname(state.month) + '<br><button class="sl-cta" data-act="budget">Set a monthly limit</button></div>';
    } else {
      var pct = Math.min(c.spentMonth / c.budget, 1) * 100;
      h += '<div class="sl-foot">' + (c.leftMonth >= 0 ? '<b class="num">' + inr(c.leftMonth) + '</b> left for ' + c.daysLeft + ' day' + (c.daysLeft === 1 ? '' : 's') : '<b class="num over">' + inr(-c.leftMonth) + '</b> over your limit this month') +
        (c.leftToday < 0 && c.leftMonth >= 0 && c.daysLeft > 1 ? ' · tomorrow ' + inr(c.tomorrow) : '') + (c.reserve > 0 ? '<br>' + inr(c.reserve) + ' set aside for fixed payments' : '') +
        '<div class="sl-bar' + (c.leftMonth < 0 ? ' over' : '') + '"><i style="width:' + (ui.anim ? 0 : pct).toFixed(1) + '%" data-w="' + pct.toFixed(1) + '"></i></div></div>';
    }
    return h + '</div>';
  }
  function slCmp(c) {          // "▲ 23% vs yesterday · ₹1,010"
    function one(v, base, what, per) {
      if (!v) return '';
      var k = v.p === 0 ? 'eq' : v.up ? 'up' : 'dn', txt = k === 'eq' ? 'Same as ' + what : v.p === null ? 'Nothing spent ' + what : '<b class="' + k + '">' + (v.up ? '▲ ' : '▼ ') + v.p + '%</b> vs ' + what;
      return '<span>' + txt + (v.p === null ? '' : ' · <span class="num">' + inr(base) + per + '</span>') + '</span>';
    }
    var h = one(c.vsY, c.yday, 'yesterday', '') + one(c.vsW, c.wkAvg, 'last week', ' a day');
    return h ? '<div class="sl-cmp">' + h + '</div>' : '';
  }
  function viewMonth() {
    var c = calc(), s = summary(), h, i;
    h = head('Day ' + c.day + ' of ' + c.dim + ' · clears on the 1st', mname(state.month), '');
    h += '<div class="card"><div class="row"><span class="grow mute small">Spent</span>' + (c.moneyIn ? '<span class="mute small">in ' + inr(c.moneyIn) + '</span>' : '') + '</div><div class="num" style="font-size:32px;font-weight:500;letter-spacing:-.02em" data-count="' + c.spentMonth + '">' + inr(c.spentMonth) + '</div>';
    if (state.budget > 0) h += '<div class="prog' + (c.leftMonth < 0 ? ' over' : '') + '"><i style="width:' + (Math.min(c.spentMonth / state.budget, 1) * 100).toFixed(1) + '%"></i></div><div class="small mute">' + (c.leftMonth >= 0 ? inr(c.leftMonth) + ' left of ' + inr(state.budget) : inr(-c.leftMonth) + ' over your ' + inr(state.budget) + ' limit') + '</div>';
    h += '</div>';
    h += '<div class="card dcard">' + dayStrip(c) + '</div>';
    h += vizCard(c);
    if (s.cats.length) {
      h += '<div class="card"><div class="row" style="margin-bottom:10px"><h2 class="grow" style="margin:0">Where it went</h2><button class="lnk" data-act="goCats">Categories</button></div>' + s.cats.map(function (k) {
        var cc = catOf(k[0]), cap = cc && cc.cap > 0 ? cc.cap : 0, ref = cap ? Math.max(cap, k[1]) : s.cats[0][1];
        return '<div class="cat' + (ui.fb === k[0] ? ' on' : '') + '" data-act="fb" data-v="' + esc(k[0]) + '"><div class="l"><span>' + cdot(k[0]) + '<span class="ell">' + esc(bk(k[0])[1]) + '</span></span><span class="num"><b>' + inr(k[1]) + '</b> <span class="mute">' + (cap ? 'of ' + kfmt(cap) : Math.round(k[1] / s.spent * 100) + '%') + '</span></span></div><div class="trk"><i style="width:' + (k[1] / ref * 100).toFixed(1) + '%;background:' + (cap && k[1] > cap ? 'var(--red)' : catColor(k[0])) + '"></i>' + (cap ? '<u style="left:' + (cap / ref * 100).toFixed(1) + '%"></u>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
    h += '<div class="row" style="margin-bottom:8px;gap:8px"><button class="btn" style="margin:0" data-act="wrap">' + mname(state.month) + ' so far</button><button class="btn" style="margin:0" data-act="export">' + I('download', 's16') + 'Export</button></div>';
    h += '<button class="btn" style="margin-bottom:12px" data-act="goArch">' + I('archive', 's16') + 'Archive' + (state.archive.length ? ' · ' + state.archive.length + ' past month' + (state.archive.length === 1 ? '' : 's') : '') + '</button>';
    h += '<input type="search" id="q" placeholder="Search" value="' + esc(ui.q) + '">' + (ui.fb ? '<div class="quick"><button data-act="fb" data-v="' + esc(ui.fb) + '">' + cdot(ui.fb) + esc(bk(ui.fb)[1]) + ' ' + I('x', 's16') + '</button></div>' : '') + '<div id="list">' + listHtml() + '</div>';
    return h;
  }
  function nth(d) { return d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th'; }
  function listHtml(src, qq, ro) {
    var q = (qq != null ? qq : ui.q).trim().toLowerCase(), list = (src || state.txns).filter(function (t) { return (ro || !ui.fb || t.b === ui.fb) && (!q || ((t.who || '') + ' ' + t.amt + ' ' + (t.note || '') + ' ' + bk(t.b)[1]).toLowerCase().indexOf(q) >= 0); });
    if (!list.length) return '<div class="empty">Nothing to show.</div>';
    var h = '', i = 0;
    while (i < list.length) {
      var d0 = sod(list[i].ts), j = i, tot = 0, d = new Date(d0);
      while (j < list.length && sod(list[j].ts) === d0) { if (list[j].dir === 'out' && list[j].b !== 'moved') tot += list[j].amt; j++; }
      h += '<div class="day"><span>' + (d0 === sod(Date.now()) ? 'Today' : DOW[d.getDay()] + ' ' + d.getDate()) + '</span><span class="num">' + (tot ? inr(tot) : '') + '</span></div><div class="card" style="padding:0 16px;margin:8px 0 0">' + list.slice(i, j).map(function (t) { return txRow(t, ro); }).join('') + '</div>';
      i = j;
    }
    return h;
  }
  function viewPerm() {
    return '<div class="ob"><div class="mark"><i></i>Slate</div><h1>One permission</h1><p>Slate reads the texts your bank already sends you, so you never type a spend. It needs your OK to see them.</p>' +
      '<button class="btn pri" data-act="askPerm">Allow SMS access</button>' +
      (ui.denied ? '<div class="card" style="margin-top:16px"><b>Blocked by Android?</b><div class="small mute" style="margin:4px 0 12px">For apps installed outside the Play Store: open app settings, tap ⋮ at the top right, choose Allow restricted settings, then Permissions, SMS, Allow.</div><button class="btn" data-act="appSettings">Open app settings</button></div>' : '') +
      '<p class="small mute" style="margin-top:16px">Slate has no internet access at all. Nothing can leave this phone.</p></div>';
  }
  function viewWelcome() {
    return '<div class="ob"><div class="mark"><i></i>Slate</div><h1>What you spent today, without typing a thing</h1><p>One figure, updated every time your bank or payment app reports a spend.</p>' +
      '<ul><li>' + I('message-square-text') + '<span><b>Reads what you already get.</b> Bank SMS, plus GPay, PhonePe, Paytm and bank email alerts for the small UPI spends banks stop texting about.</span></li>' +
      '<li>' + I('calendar-days') + '<span><b>A clean slate every month.</b> On the 1st the screen starts fresh. Last month moves to the Archive, ready to view or export.</span></li>' +
      '<li>' + I('eye-off') + '<span><b>Private by design.</b> No account, no cloud, no internet permission.</span></li></ul>' +
      '<button class="btn pri" data-act="start">Get started</button><button class="btn" style="margin-top:8px" data-act="importStart">I have a Slate export or backup</button></div>';
  }
  function render() {
    nav();
    var v = document.getElementById('view');
    v.className = state.onboarded && ui.perm && ui.tab === 'today' && look() === 'sway' ? 'bleed' : '';
    v.innerHTML = !state.onboarded ? viewWelcome() : !ui.perm ? viewPerm() : ui.tab === 'today' ? viewToday() : ui.tab === 'bals' ? viewBals() : viewMonth();
    v.classList.remove('anim');
    if (ui.anim) { void v.offsetWidth; v.classList.add('anim'); animIn(v); }
    ui.anim = false;
    var ds = document.getElementById('dsr'); if (ds) { var on = ds.querySelector('.on'); if (on) ds.scrollLeft = on.offsetLeft - ds.clientWidth / 2 + on.offsetWidth / 2; }
    if (Object.keys(ui.fresh).length) { clearTimeout(ui.freshT); ui.freshT = setTimeout(function () { ui.fresh = {}; }, 2500); }
  }
  function renderA() { ui.anim = true; render(); }
  function keep() { var v = document.getElementById('view'), st = v.scrollTop; render(); v.scrollTop = st; }
  function tween(el, to) {
    if (!(to > 0) || calm()) return;
    var t0 = null; function step(ts) { if (t0 == null) t0 = ts; var k = Math.min((ts - t0) / 650, 1), e = 1 - Math.pow(1 - k, 3); if (!el.isConnected) return; el.textContent = inr(to * e); if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }

  // ---------- motion, haptics, confetti ----------
  function calm() { return state.motion === 'calm' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function hap(k) { try { A.haptic(k || 0); } catch (e) { } }
  function confetti(n) {
    hap(1); if (calm()) return;
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, parts = [], i;
    var acc = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#c8912f', cols = [acc, '#f1efe8', '#8f9499', acc];
    cv.width = W * dpr; cv.height = H * dpr; cv.className = 'confetti'; document.body.appendChild(cv); g.scale(dpr, dpr);
    for (i = 0; i < (n || 90); i++) parts.push({ x: W / 2 + (Math.random() - .5) * 60, y: H * .42, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 5, w: Math.random() * 7 + 5, h: Math.random() * 4 + 3, a: Math.random() * 6, va: (Math.random() - .5) * .35, c: cols[i % cols.length], round: Math.random() < .3 });
    var t0 = performance.now();
    function f(ts) {
      var k = (ts - t0) / 2400; g.clearRect(0, 0, W, H);
      parts.forEach(function (q) { q.vy += .42; q.vx *= .985; q.vy *= .985; q.x += q.vx; q.y += q.vy; q.a += q.va;
        g.save(); g.globalAlpha = Math.max(1 - k * k, 0); g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = q.c;
        if (q.round) { g.beginPath(); g.arc(0, 0, q.h, 0, 7); g.fill(); } else g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h * Math.abs(Math.cos(q.a * 2)) + 1); g.restore(); });
      if (k < 1) requestAnimationFrame(f); else cv.remove();
    }
    requestAnimationFrame(f);
  }
  // ---------- colour themes and light / dark ----------
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function isDark() { if (state.mode === 'dark') return true; if (state.mode === 'light') return false; return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
  function applyTheme() {
    var s = document.body.style;
    document.documentElement.classList.toggle('dk', isDark());
    Object.keys(MOODS).forEach(function (k) { document.documentElement.classList.toggle('m-' + k, k !== 'graphite' && mood() === MOODS[k]); });
    document.body.classList.remove('aurora');
    document.body.classList.toggle('calm', calm());
    ['--accent', '--accent-soft', '--g1', '--g2', '--x1', '--x2'].forEach(function (p) { s.removeProperty(p); });
  }
  if (window.matchMedia) try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyLook(); render(); }); } catch (e) { }
  function themeSheet() {
    sheet('<div class="hd"><b>Appearance</b><button class="x" data-act="close" aria-label="Close">' + XI + '</button></div>' +
      '<label class="f" style="margin-top:8px">Colour</label><div class="chips">' + Object.keys(MOODS).map(function (k) { var m = MOODS[k], on = mood() === m;
        return '<button class="chip2' + (on ? ' on' : '') + '" data-act="setMood" data-v="' + k + '"><span class="pc" style="background:' + m.slate + '"><i style="background:' + m.acc + '"></i></span><span class="pr">' + [0, 9, 6, 2, 11].map(function (i) { return '<i style="background:' + m.sw[i] + '"></i>'; }).join('') + '</span><span class="pn">' + m.n + '</span></button>'; }).join('') + '</div>' +
      '<label class="f">Mode</label><div class="seg2">' + [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(function (m) { return '<button data-act="setMode" data-v="' + m[0] + '" class="' + ((state.mode || 'system') === m[0] ? 'on' : '') + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<label class="f">Motion</label><div class="seg2">' + [['lively', 'Full'], ['calm', 'Reduced']].map(function (m) { return '<button data-act="setMotion" data-v="' + m[0] + '" class="' + ((state.motion || 'lively') === m[0] ? 'on' : '') + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<p class="mute small" style="margin:8px 4px 0">Full lets figures count up and bars fill in. Reduced keeps everything still.</p>', 'theme');
  }

  // ---------- live visuals ----------
  function spentBy(list) { var by = {}; spends(list).forEach(function (t) { by[t.b] = (by[t.b] || 0) + t.amt; }); return by; }
  function catsSorted(list) { var by = spentBy(list); return Object.keys(by).filter(function (k) { return k !== '?' && k !== 'moved'; }).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }
  function wavePath(off) { return 'M0 8 Q 27.5 ' + (off ? 0 : 16) + ' 55 8 T 110 8 T 165 8 T 220 8 V 220 H 0 Z'; }
  var tankN = 0;
  function tankSvg(pct, mood) {
    pct = Math.max(0, Math.min(1, pct || 0)); var id = 'tk' + (++tankN), y = 8 + (1 - pct) * 134;
    var col = mood === 'over' ? 'var(--red)' : mood === 'tight' ? 'var(--amber)' : mood === 'plain' ? 'var(--mute)' : 'var(--accent)';
    return '<svg class="tank ' + mood + '" viewBox="0 0 110 150" aria-hidden="true"><defs><clipPath id="' + id + '"><rect x="7" y="7" width="96" height="136" rx="20"/></clipPath></defs>' +
      '<rect class="glass" x="5" y="5" width="100" height="140" rx="22"/><g clip-path="url(#' + id + ')"><g class="lvl" data-y="' + y.toFixed(1) + '" style="transform:translateY(' + (ui.anim && !calm() ? 150 : y).toFixed(1) + 'px)">' +
      '<rect class="liq" x="0" y="0" width="110" height="160" style="fill:' + col + '"/><line class="men" x1="7" y1="1" x2="103" y2="1"/></g></g>' +
      '<line class="tick" x1="80" x2="96" y1="42" y2="42"/><line class="tick" x1="84" x2="96" y1="75" y2="75"/><line class="tick" x1="80" x2="96" y1="108" y2="108"/></svg>';
  }
  function pctLabel(f) { var p = Math.round((f || 0) * 100); return p > 999 ? '999+' : p + '%'; }   // keeps the label inside its 34px slot
  function dayFrac() { var n = new Date(); return (n.getHours() * 60 + n.getMinutes()) / 1440; }
  function pace(c) {
    // Pace is measured on everyday spending (limit minus fixed payments). If fixed payments eat the whole
    // limit there is nothing left to pace against, so fall back to all spending vs the full limit.
    var fx = c.fx, squeezed = fx.total >= state.budget, elapsed = Math.max(c.day - 1 + dayFrac(), .25);
    var varBudget = squeezed ? state.budget : state.budget - fx.total, varSpent = squeezed ? c.spentMonth : Math.max(c.spentMonth - fx.paid, 0);
    var timePct = Math.min(elapsed / c.dim, 1), usedPct = varBudget > 0 ? varSpent / varBudget : 0, proj = squeezed ? c.spentMonth / elapsed * c.dim : varSpent / elapsed * c.dim + fx.total;
    return { timePct: timePct, usedPct: usedPct, gap: timePct * varBudget - varSpent, proj: proj, squeezed: squeezed, fxTotal: fx.total };
  }
  function glance(c) {
    if (!(state.budget > 0)) return '<button class="card glance" data-act="budget">' + tankSvg(.62, 'plain') + '<span class="gi"><b>See what is left as you spend</b><span class="mute small">Set a monthly limit and the glass drains with every spend. Amber when you run ahead of an even pace, red when you go over.</span><span class="chip">Set a limit</span></span></button>';
    var left = Math.max(c.leftMonth, 0), pc2 = pace(c), ahead = pc2.gap < 0;
    return '<div class="card glance" data-act="viz" data-v="pace">' + tankSvg(left / state.budget, c.mood) + '<div class="gi"><span class="mute small">Left this month</span><b class="num gbig" data-count="' + left + '">' + inr(left) + '</b><span class="mute small">of ' + inr(state.budget) + '</span>' +
      '<div class="pbar"><span>Month gone</span><div><i style="width:' + (pc2.timePct * 100).toFixed(0) + '%"></i></div><b class="num">' + Math.round(pc2.timePct * 100) + '%</b></div>' +
      '<div class="pbar ' + (ahead ? 'hot' : '') + '"><span>Spending used</span><div><i style="width:' + Math.min(pc2.usedPct * 100, 100).toFixed(0) + '%"></i></div><b class="num">' + pctLabel(pc2.usedPct) + '</b></div>' +
      (pc2.squeezed ? '<span class="verdict hot">Fixed payments of ' + inr(pc2.fxTotal) + ' are more than your limit</span>' : '<span class="verdict ' + (ahead ? 'hot' : 'ok') + '">' + (ahead ? inr(-pc2.gap) + ' ahead of an even pace' : inr(pc2.gap) + ' under an even pace') + '</span>') + '</div></div>';
  }
  function paceSvg(c) {
    var W = 320, H = 130, L = 6, R = 6, T = 10, Bm = 20, dimN = c.dim, cum = [], run = 0, i, max = state.budget || 0, p2 = state.budget > 0 ? pace(c) : null;
    for (i = 1; i <= c.day; i++) { run += c.per[i] || 0; cum.push(run); }
    var proj = p2 ? p2.proj : run / Math.max(c.day - 1 + dayFrac(), .25) * dimN;
    max = Math.max(max, proj, run, 1) * 1.08;
    function X(d) { return L + (d / dimN) * (W - L - R); } function Y(v) { return T + (1 - v / max) * (H - T - Bm); }
    var line = 'M' + X(0) + ' ' + Y(0) + cum.map(function (v, j) { return ' L' + X(j + 1).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    var area = line + ' L' + X(c.day).toFixed(1) + ' ' + Y(0) + ' Z', over = state.budget > 0 && proj > state.budget;
    var h = '<svg class="pace" viewBox="0 0 ' + W + ' ' + H + '"><defs><linearGradient id="pg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>';
    if (state.budget > 0) h += '<line class="lim" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(state.budget).toFixed(1) + '" y2="' + Y(state.budget).toFixed(1) + '"/><text class="lt" x="' + (W - R) + '" y="' + (Y(state.budget) - 4).toFixed(1) + '" text-anchor="end">Limit ' + inr(state.budget) + '</text>' +
      '<line class="ideal" x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(dimN).toFixed(1) + '" y2="' + Y(state.budget).toFixed(1) + '"/>';
    h += '<path class="ar" d="' + area + '"/><path class="ln" pathLength="1" d="' + line + '"/>' +
      '<line class="pj' + (over ? ' hot' : '') + '" x1="' + X(c.day).toFixed(1) + '" y1="' + Y(run).toFixed(1) + '" x2="' + X(dimN).toFixed(1) + '" y2="' + Y(proj).toFixed(1) + '"/>' +
      '<circle class="dot" cx="' + X(c.day).toFixed(1) + '" cy="' + Y(run).toFixed(1) + '" r="5"/><circle class="pulse" cx="' + X(c.day).toFixed(1) + '" cy="' + Y(run).toFixed(1) + '" r="5"/>' +
      '<text class="ax" x="' + L + '" y="' + (H - 4) + '">1</text><text class="ax" x="' + X(c.day).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">Today</text><text class="ax" x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">' + dimN + '</text></svg>';
    return h + '<div class="legend"><span><i class="k1"></i>You</span>' + (state.budget > 0 ? '<span><i class="k2"></i>Even pace</span>' : '') + '<span><i class="k3' + (over ? ' hot' : '') + '"></i>Where you are heading</span></div>' +
      '<p class="vnote">At this rate you will spend about <b class="num">' + inr(proj) + '</b> by the ' + dimN + nth(dimN) + (state.budget > 0 ? (over ? ', <b style="color:var(--red)">' + inr(proj - state.budget) + ' over</b> your limit.' : ', <b style="color:var(--accent)">' + inr(state.budget - proj) + ' under</b> your limit.') : '.') + '</p>';
  }
  function donutSvg(cats, total, act) {
    if (!total) return '<div class="empty">Nothing spent yet.</div>';
    var r = 62, C = 2 * Math.PI * r, at = 0, gap = cats.length > 1 ? 2.2 : 0, h = '<div class="donut"><svg viewBox="0 0 160 160">';
    h += '<circle cx="80" cy="80" r="' + r + '" class="dt"/>';
    cats.forEach(function (k, i) {
      var len = Math.max(k[1] / total * C - gap, .8);
      h += '<circle class="seg' + (ui.fb && ui.fb !== k[0] ? ' dim' : '') + '" cx="80" cy="80" r="' + r + '" stroke="' + catColor(k[0]) + '" style="--len:' + len.toFixed(1) + ';--c:' + C.toFixed(1) + ';--i:' + i + '" stroke-dasharray="' + len.toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-at).toFixed(1) + '"' + (act ? ' data-act="' + act + '" data-v="' + esc(k[0]) + '"' : '') + '/>';
      at += k[1] / total * C;
    });
    var focus = ui.fb && act ? cats.filter(function (k) { return k[0] === ui.fb; })[0] : null;
    h += '</svg><div class="dc">' + (focus ? '<span class="e">' + cg(focus[0], 's20') + '</span><b class="num">' + inr(focus[1]) + '</b><span>' + Math.round(focus[1] / total * 100) + '% · ' + esc(bk(focus[0])[1]) + '</span>' : '<b class="num" data-count="' + total + '">' + inr(total) + '</b><span>spent</span>') + '</div></div>';
    h += '<div class="dl">' + cats.slice(0, 8).map(function (k) { return '<button class="' + (ui.fb === k[0] ? 'on' : '') + '"' + (act ? ' data-act="' + act + '" data-v="' + esc(k[0]) + '"' : '') + '>' + cdot(k[0]) + esc(bk(k[0])[1]) + '<b class="num">' + Math.round(k[1] / total * 100) + '%</b></button>'; }).join('') + '</div>';
    return h;
  }
  function waffle(cats, total) {
    if (!total) return '<div class="empty">Nothing spent yet.</div>';
    var cells = [], rem = [], used = 0, h;
    cats.forEach(function (k, i) { var x = k[1] / total * 100, f = Math.floor(x); cells.push(f); used += f; rem.push([x - f, i]); });
    rem.sort(function (a, b) { return b[0] - a[0]; }); for (var j = 0; used < 100 && j < rem.length; j++, used++) cells[rem[j][1]]++;
    h = '<div class="waf">'; var n = 0;
    cats.forEach(function (k, i) { for (var c = 0; c < cells[i]; c++, n++) h += '<i style="background:' + catColor(k[0]) + ';--i:' + n + '" title="' + esc(bk(k[0])[1]) + '"></i>'; });
    h += '</div><p class="vnote">Of every <b>₹100</b> you spent: ' + cats.slice(0, 4).filter(function (k, i) { return cells[i]; }).map(function (k) { return '<b class="num">₹' + cells[cats.indexOf(k)] + '</b> ' + esc(bk(k[0])[1]); }).join(', ') + (cats.length > 4 ? ', and the rest on everything else' : '') + '.</p>';
    return h;
  }
  function heatmap(per, mk, uptoDay, budget, act) {
    var a = mk.split('-'), y = +a[0], m = +a[1] - 1, dimN = new Date(y, m + 1, 0).getDate(), first = (new Date(y, m, 1).getDay() + 6) % 7, lim = budget > 0 ? budget / dimN : 0, max = 1, i;
    for (i = 1; i <= dimN; i++) if ((per[i] || 0) > max) max = per[i];
    var h = '<div class="heat"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>';
    for (i = 0; i < first; i++) h += '<b class="pad"></b>';
    for (i = 1; i <= dimN; i++) {
      var v = per[i] || 0, fut = i > uptoDay, lv = fut ? 'f' : !v ? 'z' : lim && v > lim ? 'r' : v / max > .66 ? 'l3' : v / max > .33 ? 'l2' : 'l1';
      h += '<b class="' + lv + (i === uptoDay && act ? ' now' : '') + (ui.selBar === i && act ? ' sel' : '') + '" style="--i:' + i + '"' + (act && !fut ? ' data-act="' + act + '" data-v="' + i + '"' : '') + '>' + i + '</b>';
    }
    return h + '</div><div class="legend"><span><i class="hz"></i>No spend</span><span><i class="h1"></i>Light</span><span><i class="h3"></i>Heavy</span>' + (lim ? '<span><i class="hr"></i>Over the day\'s share</span>' : '') + '</div>';
  }
  function monthsChart() {
    var rows = state.archive.slice(0, 5).reverse().map(function (e) { return [e.month, e.w.spent, e.budget, false]; });
    rows.push([state.month, calc().spentMonth, state.budget, true]);
    var max = 1; rows.forEach(function (r) { if (r[1] > max) max = r[1]; if (r[2] > max) max = r[2]; });
    return '<div class="mchart">' + rows.map(function (r, i) {
      return '<div class="mc' + (r[3] ? ' now' : '') + '"' + (r[3] ? '' : ' data-act="archOpen" data-v="' + r[0] + '"') + '><b class="num">' + kfmt(r[1]) + '</b><div class="col"><i style="height:' + (r[1] / max * 100).toFixed(1) + '%;--i:' + i + '"></i>' + (r[2] > 0 ? '<u style="bottom:' + (r[2] / max * 100).toFixed(1) + '%"></u>' : '') + '</div><span>' + MON[+r[0].split('-')[1] - 1].slice(0, 3) + '</span></div>';
    }).join('') + '</div>';
  }
  function kfmt(v) { return v >= 100000 ? '₹' + (v / 100000).toFixed(v >= 1000000 ? 0 : 1) + 'L' : v >= 1000 ? '₹' + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : inr(v); }
  function vizCard(c) {
    var cats = catsSorted(), tot = c.spentMonth, tabs = [['donut', 'Donut'], ['waffle', '₹100'], ['pace', 'Pace'], ['cal', 'Calendar']];
    if (state.archive.length) tabs.push(['months', 'Months']);
    if (!tabs.some(function (t) { return t[0] === ui.viz; })) ui.viz = 'donut';
    var body = ui.viz === 'waffle' ? waffle(cats, tot) : ui.viz === 'pace' ? paceSvg(c) : ui.viz === 'cal' ? heatmap(c.per, state.month, c.day, state.budget, 'bar') : ui.viz === 'months' ? monthsChart() + '<p class="vnote">Tap a past month to open it from the Archive. The line on each bar is that month\'s limit.</p>' : donutSvg(cats, tot, 'fb');
    return '<div class="card viz"><div class="vtabs">' + tabs.map(function (t) { return '<button class="vtab' + (ui.viz === t[0] ? ' on' : '') + '" data-act="viz" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="vbody" key="' + ui.viz + '">' + body + '</div></div>';
  }
  function capAlerts() {
    var by = spentBy(), out = [];
    state.cats.forEach(function (c) { if (c.cap > 0 && (by[c.k] || 0) >= c.cap * .8) out.push([c, by[c.k] || 0]); });
    return out.sort(function (a, b) { return b[1] / b[0].cap - a[1] / a[0].cap; });
  }
  function capChips() {
    var al = capAlerts(); if (!al.length) return '';
    return '<div class="caps">' + al.slice(0, 3).map(function (x) { var c = x[0], p = x[1] / c.cap, over = p > 1;
      return '<button class="capc' + (over ? ' over' : '') + '" data-act="goCats">' + (over ? I('circle-alert') : I(c.e)) + '<span class="grow"><b>' + esc(c.n) + (over ? ' is over its cap' : ' is close to its cap') + '</b><span class="mini"><i style="width:' + Math.min(p * 100, 100).toFixed(0) + '%;background:' + (over ? 'var(--red)' : 'var(--amber)') + '"></i></span></span><b class="num">' + Math.round(p * 100) + '%</b></button>'; }).join('') + '</div>';
  }
  function moneyFlow() {
    var bt = balTotals(); if (!bt.set) return '';
    var fx = fxState(), io = iouTotals(), free = bt.have - bt.owe - fx.reserve - io.owe, steps = [['In bank and cash', bt.have, 'pos']];
    if (bt.owe) steps.push(['Card dues', -bt.owe, 'neg']); if (fx.reserve) steps.push(['Fixed payments still due', -fx.reserve, 'neg']); if (io.owe) steps.push(['Money you owe people', -io.owe, 'neg']); var gsv = goalsSaved(); if (gsv) steps.push(['Set aside for goals', -gsv, 'goal']); free -= gsv;
    var max = Math.max(bt.have, 1), at = 0, h = '<div class="card flow"><h2>Truly free to use</h2><div class="fbig num ' + (free < 0 ? 'neg' : '') + '" data-count="' + Math.abs(free) + '">' + inr(free) + '</div><div class="mute small" style="margin-bottom:10px">What is left after card dues, fixed payments, IOUs and goal savings</div>';
    steps.forEach(function (s, i) {
      var w = Math.abs(s[1]) / max * 100, left = s[1] >= 0 ? at : Math.max(at - w, 0); if (s[1] < 0) w = Math.min(w, at); at = s[1] >= 0 ? at + w : left;
      h += '<div class="fl"><span class="ell">' + s[0] + '</span><div class="ft"><i class="' + s[2] + '" style="left:' + left.toFixed(1) + '%;width:' + Math.max(w, .8).toFixed(1) + '%;--i:' + i + '"></i></div><b class="num">' + (s[1] < 0 ? '−' : '') + kfmt(Math.abs(s[1])) + '</b></div>';
    });
    h += '<div class="fl total"><span>Free</span><div class="ft"><i class="' + (free < 0 ? 'neg' : 'free') + '" style="left:0;width:' + Math.max(Math.min(Math.abs(free) / max * 100, 100), .8).toFixed(1) + '%;--i:' + steps.length + '"></i></div><b class="num">' + (free < 0 ? '−' : '') + kfmt(Math.abs(free)) + '</b></div>';
    if (io.owed) h += '<p class="vnote">Plus <b class="num">' + inr(io.owed) + '</b> people owe you, not counted until it comes back.</p>';
    return h + '</div>';
  }


  // ---------- the archive: every month that clears is kept here ----------
  function dimOf(mk) { var a = mk.split('-'); return new Date(+a[0], +a[1], 0).getDate(); }
  function mlong(mk) { var a = mk.split('-'); return MON[+a[1] - 1] + ' ' + a[0]; }
  function compact(t) { var o = { id: t.id, ts: t.ts, amt: t.amt, dir: t.dir, who: t.who || '', b: t.b, acct: t.acct || '' }; if (t.note) o.note = t.note; if (t.srcs) o.srcs = t.srcs; return o; }
  function wrapOf(txns, mk, budget, days) {
    var sp = spends(txns), by = {}, cnt = {}, big = null, per = {}, total = 0, moneyIn = 0, i;
    sp.forEach(function (t) { total += t.amt; by[t.b] = (by[t.b] || 0) + t.amt; var w = t.who || 'Unknown'; cnt[w] = (cnt[w] || 0) + 1; if (!big || t.amt > big.amt) big = t; var d = new Date(t.ts).getDate(); per[d] = (per[d] || 0) + t.amt; });
    txns.forEach(function (t) { if (t.dir === 'in' && t.b !== 'moved') moneyIn += t.amt; });
    var cats = Object.keys(by).filter(function (k) { return k !== 'moved' && k !== '?'; }).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var fav = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0], zero = 0, best = 0, run = 0, lim = budget > 0 ? budget / dimOf(mk) : 0;
    for (i = 1; i <= days; i++) { var v = per[i] || 0; if (!v) zero++; if (lim && v <= lim) { run++; if (run > best) best = run; } else run = 0; }
    return { month: mk, spent: total, budget: budget, n: sp.length, cats: cats, top: cats[0] ? cats[0][0] : '', big: big ? { who: big.who || 'Unknown', amt: big.amt } : null,
      fav: fav && cnt[fav] > 1 ? { who: fav, n: cnt[fav] } : null, zero: zero, best: best, avg: total / Math.max(days, 1), moneyIn: moneyIn, days: days, per: per };
  }
  function archiveNow(days) {
    if (!state.txns.length) return null;
    var mk = state.month, e = null, list = state.txns.map(compact), snap = {};
    state.archive.forEach(function (x) { if (x.month === mk) e = x; });
    if (e) { var seen = {}; e.txns.forEach(function (t) { if (t.id) seen[t.id] = 1; }); e.txns = e.txns.concat(list.filter(function (t) { return !t.id || !seen[t.id]; })); }
    else { e = { month: mk, txns: list }; state.archive.push(e); }
    e.txns.sort(function (a, b) { return b.ts - a.ts; });
    state.archive.sort(function (a, b) { return a.month < b.month ? 1 : -1; });
    e.ts = Date.now(); e.budget = state.budget; e.days = Math.max(e.days || 0, days);
    e.txns.forEach(function (t) { snap[t.b] = bk(t.b); }); e.cats = snap;
    e.w = wrapOf(e.txns, mk, e.budget, e.days);
    if (state.keepMonths > 0) { var d = new Date(), cut = mkey(new Date(d.getFullYear(), d.getMonth() - state.keepMonths, 1)); state.archive = state.archive.filter(function (x) { return x.month > cut; }); }
    return e;
  }
  function archEntry(mk) { return state.archive.filter(function (x) { return x.month === mk; })[0]; }
  function spark(per, mk) {
    var n = dimOf(mk), max = 1, i, h = ''; for (i = 1; i <= n; i++) if ((per[i] || 0) > max) max = per[i];
    for (i = 1; i <= n; i++) h += '<i style="height:' + Math.max((per[i] || 0) / max * 100, 6).toFixed(0) + '%' + (per[i] ? '' : ';opacity:.25') + '"></i>';
    return '<span class="spark">' + h + '</span>';
  }
  function archiveLayer() {
    ui.catSnap = null;
    var h = '<div class="lh"><b>Archive</b><button class="x" data-act="closeFull">' + XI + '</button></div>' +
      '<p class="lede">The slate is wiped, the history is not. Every month that clears is kept here, read-only. Open one to see its wrap, charts and every spend, or export it.</p>';
    if (!state.archive.length) h += '<div class="card"><div class="empty" style="padding:14px 6px">Nothing here yet.<br>On the 1st, ' + mname(state.month) + ' moves here on its own.</div></div>';
    else {
      h += '<div class="card"><h2>Month by month</h2>' + monthsChart() + '</div><div class="card" style="padding:4px 16px">' + state.archive.map(function (e) {
        var w = e.w, d = w.budget > 0 ? w.budget - w.spent : null;
        return '<div class="tx" data-act="archOpen" data-v="' + e.month + '"><div class="em">' + I('archive') + '</div><div class="grow"><div class="who">' + mlong(e.month) + '</div><div class="meta ell">' + w.n + ' spends' + (d != null ? ' · ' + (d >= 0 ? inr(d) + ' under' : inr(-d) + ' over') : '') + '</div>' + spark(w.per || {}, e.month) + '</div><div class="amt num">' + inr(w.spent) + '</div></div>';
      }).join('') + '</div>';
    }
    h += '<div class="card" style="padding:4px 16px"><div class="kv" data-act="keepAsk"><span><b>Keep months for</b><br><span class="mute small">' + (state.keepMonths > 0 ? state.keepMonths + ' months, then the oldest go' : 'Forever') + '</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="backup"><span><b>Back up everything</b><br><span class="mute small">One file in Downloads with every month, category and setting</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="importStart"><span><b>Import an export or backup</b><br><span class="mute small">A Slate spreadsheet from any month, or a full backup from another phone</span></span>' + CHEV + '</div></div>';
    full(h, 'archive');
  }
  function archMonth(mk) {
    var e = archEntry(mk); if (!e) return;
    ui.catSnap = e.cats || {}; ui.arch = e; ui.fb = '';
    var h = '<div class="lh"><button class="x" data-act="archBack" aria-label="Back">' + I('chevron-left') + '</button><b>' + mlong(mk) + '</b><button class="x" data-act="closeFull">' + XI + '</button></div>' + wrapHtml(e.w, false);
    h += '<div class="card"><h2>Where it went</h2>' + donutSvg(e.w.cats, e.w.spent, '') + '</div><div class="card"><h2>The month as a calendar</h2>' + heatmap(e.w.per || {}, mk, e.days, e.budget, '') + '</div>';
    h += '<div class="row" style="margin-bottom:12px"><button class="btn pri" style="margin:0" data-act="archCsv">Export spreadsheet</button><button class="btn" style="margin:0" data-act="archImg">Share picture</button></div>';
    h += '<input type="search" id="aq" placeholder="Search ' + e.txns.length + ' transactions"><div id="alist">' + listHtml(e.txns, '', true) + '</div><button class="btn danger" style="margin-top:16px" data-act="archDel">Delete ' + mname(mk) + ' from the archive</button>';
    full(h, 'archMonth');
    animIn(document.getElementById('full'));
  }

  // ---------- wallet pocket, date strip, floating dock (inspired by the reference screens) ----------
  function walletHero() {
    var bt = balTotals(), order = { bank: 0, card: 1, cash: 2 };
    var ks = Object.keys(state.accts).sort(function (a, b) { return order[state.accts[a].type] - order[state.accts[b].type]; }), n = ks.length, open = !!ui.fan;
    return '<div class="wallet' + (open ? ' fan' : '') + '" style="--n:' + n + '">' + ks.map(function (k, i) {
      var b = balOf(k), a = state.accts[k];
      return '<button class="wc ' + a.type + '" style="--i:' + i + ';--j:' + Math.max(i - (n - 3), 0) + (i < n - 3 ? ';--o:0' : '') + '" data-act="' + (open ? 'balOpen' : 'fan') + '" data-v="' + esc(k) + '"><span class="ell">' + esc(k) + '</span><em>' + (a.type === 'card' ? 'Credit card' : a.type === 'cash' ? 'Cash' : 'Bank') + '</em><b class="num">' + (b ? (a.type === 'card' ? 'Owe ' : '') + inr(b.v) : 'Tap to set') + '</b></button>';
    }).join('') + '<button class="pocket" data-act="fan"><span class="pl">Total in hand</span><b class="num"' + (bt.set ? ' data-count="' + Math.max(bt.have, 0) + '"' : '') + '>' + (bt.set ? inr(bt.have) : '—') + '</b><span class="pr">' + (bt.owe ? '<span>' + inr(bt.owe) + ' owed on cards</span>' : '<span></span>') + '<span class="fanb">' + (open ? 'Tuck in' : 'See all ' + n) + '</span></span></button></div>';
  }
  function dayStrip(c) {
    var sel = ui.selBar > 0 ? ui.selBar : c.day, a = state.month.split('-'), h = '<div class="dstrip"><div class="dsh"><b>' + mname(state.month) + '</b><span>' + (sel === c.day ? 'Today' : DOW[new Date(+a[0], +a[1] - 1, sel).getDay()] + ' ' + sel) + ' · ' + inr(c.per[sel] || 0) + '</span></div><div class="dsr" id="dsr">';
    for (var i = 1; i <= c.day; i++) { var d = new Date(+a[0], +a[1] - 1, i); h += '<button class="dd' + (i === sel ? ' on' : '') + ((c.per[i] || 0) ? ' has' : '') + '" data-act="bar" data-v="' + i + '"><span>' + DOW[d.getDay()] + '</span><b>' + i + '</b><i></i></button>'; }
    h += '</div></div>';
    var list = state.txns.filter(function (t) { return new Date(t.ts).getDate() === sel; }).slice().sort(function (x, y) { return x.ts - y.ts; }), now = Date.now(), nowDone = sel !== c.day;
    h += '<div class="tline">';
    if (!list.length) h += '<div class="empty" style="padding:16px">No spends on this day</div>';
    list.forEach(function (t) {
      if (!nowDone && t.ts > now) { h += '<div class="nowl"><i></i></div>'; nowDone = true; }
      h += '<div class="tli"><span class="tt">' + time(t.ts) + '</span><div class="tc" data-act="edit" data-v="' + esc(t.id) + '"><b class="ell">' + esc(t.who || (t.dir === 'in' ? 'Money in' : 'Unknown')) + '</b><span>' + cdot(t.b) + esc(bk(t.b)[1]) + '</span><em class="num' + (t.dir === 'in' ? ' in' : '') + '">' + (t.dir === 'in' ? '+' : '') + inr(t.amt) + '</em></div></div>';
    });
    if (!nowDone && list.length) h += '<div class="nowl"><i></i></div>';
    return h + '</div>';
  }
  // ---------- categories screen ----------
  function catsLayer() {
    var by = spentBy();
    var h = '<div class="lh"><b>Categories</b><button class="x" data-act="closeFull">' + XI + '</button></div><p class="lede">Add your own, rename, recolour, give one a monthly cap, reorder, or hide the ones you never use.</p>';
    h += '<button class="btn pri" data-act="catNew">' + I('plus', 's16') + 'Add a category</button><div class="card" style="padding:0 16px;margin-top:12px">' + state.cats.map(function (c, i) {
      var sp = by[c.k] || 0, cap = c.cap > 0;
      return '<div class="tx catrow' + (c.hide ? ' off' : '') + '" data-act="catOpen" data-v="' + esc(c.k) + '"><div class="em">' + I(c.e) + '</div><div class="grow"><div class="who ell"><span class="dot" style="background:' + mc(c.c) + '"></span>' + esc(c.n) + (c.hide ? ' <span class="mute small">· hidden</span>' : '') + '</div>' +
        (cap ? '<span class="mini"><i style="width:' + Math.min(sp / c.cap * 100, 100).toFixed(0) + '%;background:' + (sp > c.cap ? 'var(--red)' : 'var(--ink2)') + '"></i></span><div class="meta">' + inr(sp) + ' of ' + inr(c.cap) + ' cap</div>' : '<div class="meta">' + (sp ? inr(sp) + ' this month' : 'Nothing this month') + '</div>') +
        '</div><div class="ord"><button data-act="catUp" data-v="' + esc(c.k) + '" aria-label="Move up"' + (i ? '' : ' disabled') + '>' + I('chevron-left', 's16 up') + '</button><button data-act="catDown" data-v="' + esc(c.k) + '" aria-label="Move down"' + (i < state.cats.length - 1 ? '' : ' disabled') + '>' + I('chevron-left', 's16 dn') + '</button></div></div>';
    }).join('') + '</div>';
    full(h, 'cats');
  }
  function catSheet(c, isNew) {
    ui.cat = { c: c, isNew: isNew, e: c.e, col: c.c };
    var used = state.txns.filter(function (t) { return t.b === c.k; }).length;
    var h = '<div class="hd"><b>' + (isNew ? 'New category' : esc(c.n)) + '</b><button class="x" data-act="catClose">' + XI + '</button></div>' +
      '<div class="catprev"><span id="cPrev" style="--cc:' + mc(c.c) + '">' + I(c.e) + '</span></div>' +
      '<label class="f">Name</label><input type="text" id="cName" maxlength="24" value="' + esc(c.n) + '" placeholder="e.g. Chai & snacks">' +
      '<label class="f">Icon</label><div class="emo" id="cEmo">' + CICONS.map(function (e) { return '<button data-act="cEmo" data-v="' + e + '" aria-label="' + e + '"' + (e === toIcon(c.e) ? ' class="on"' : '') + '>' + I(e) + '</button>'; }).join('') + '</div>' +
      '<label class="f">Colour</label><div class="swatch" id="cCol">' + SW.map(function (x) { return '<button data-act="cCol" data-v="' + x + '" style="background:' + mc(x) + '"' + (x === c.c ? ' class="on"' : '') + ' aria-label="Colour"></button>'; }).join('') + '</div>' +
      '<label class="f">Monthly cap (optional)</label><input type="number" id="cCap" inputmode="numeric" placeholder="No cap" value="' + (c.cap || '') + '">' +
      '<p class="mute small" style="margin:8px 4px 0">A bar fills as you spend, and Slate flags it on Today when you pass 80%.</p>' +
      '<div style="margin-top:16px"><button class="btn pri" data-act="catSave">' + (isNew ? 'Add category' : 'Save') + '</button>' +
      (isNew ? '' : '<button class="btn" data-act="catHide">' + (c.hide ? 'Show it in the picker again' : 'Hide from the picker') + '</button>' + (c.custom ? '<button class="btn danger" data-act="catDel">Delete' + (used ? ' (' + used + ' spend' + (used === 1 ? '' : 's') + ' move to Other)' : '') + '</button>' : '')) + '</div>';
    sheet(h, 'cat');
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  function clean(s) { return String(s || '').replace(/[<>"\\]/g, '').trim(); }
  function animIn(root) {
    if (!root) return;
    var els = root.querySelectorAll('[data-count]'), i;
    for (i = 0; i < els.length; i++) tween(els[i], +els[i].getAttribute('data-count'));
    setTimeout(function () {
      var lv = root.querySelectorAll('.lvl'); for (i = 0; i < lv.length; i++) lv[i].style.transform = 'translateY(' + lv[i].getAttribute('data-y') + 'px)';
      var f = root.querySelector('.ring .f, .ringhero .f'); if (f) f.setAttribute('stroke-dashoffset', f.getAttribute('data-to'));
      var b = root.querySelector('.sl-bar i'); if (b) b.style.width = b.getAttribute('data-w') + '%';
    }, 60);
  }

  // ---------- import: a spreadsheet exported from any Slate version, or a full backup ----------
  function parseCsv(text) {
    var rows = [], row = [], f = '', q = false, i, ch;
    text = String(text || '').replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function unguard(s) { s = String(s == null ? '' : s).trim(); return /^'[=+\-@]/.test(s) ? s.slice(1) : s; }
  function minuteKey(ts, amt, dir) { return Math.floor(ts / 60000) + '|' + Math.round(amt * 100) + '|' + dir; }
  var CAT_ALIAS = { 'people': 'people', 'bills & home': 'bills', 'not a spend': 'moved', 'unsorted': '?', 'family & friends': 'people' };
  function csvRows(text) {      // -> [{ts, amt, dir, who, cat, acct, note}] or null if this is not a Slate export
    var rows = parseCsv(text); if (!rows.length) return null;
    var h = rows[0].map(function (x) { return x.trim().toLowerCase(); }), ix = function (n) { return h.indexOf(n); };
    if (ix('date') < 0 || ix('amount') < 0) return null;
    var out = [];
    rows.slice(1).forEach(function (r) {
      var d = /^(\d{4})-(\d{2})-(\d{2})/.exec(r[ix('date')] || ''), amt = parseFloat(String(r[ix('amount')] || '').replace(/[^\d.]/g, ''));
      if (!d || !(amt > 0)) return;
      var tm = /(\d{1,2}):(\d{2})\s*(am|pm)?/i.exec(r[ix('time')] || ''), hh = 12, mm = 0;
      if (tm) { hh = +tm[1] % 12; mm = +tm[2]; if (/pm/i.test(tm[3] || '')) hh += 12; if (!tm[3]) hh = +tm[1]; }
      var ty = String(r[ix('type')] || '').toLowerCase();
      out.push({ ts: new Date(+d[1], +d[2] - 1, +d[3], hh, mm).getTime(), amt: amt, dir: /receiv|credit|in/.test(ty) ? 'in' : 'out',
        who: unguard(r[ix('paid to / from')]), cat: unguard(r[ix('category')]), acct: unguard(r[ix('account')]), note: unguard(r[ix('note')]) });
    });
    return out;
  }
  function catForName(name, made) {
    var n = String(name || '').trim(), l = n.toLowerCase(); if (!n) return '?';
    if (CAT_ALIAS[l]) return CAT_ALIAS[l];
    var cl = clean(n).toLowerCase();
    for (var i = 0; i < state.cats.length; i++) { var cn = state.cats[i].n.toLowerCase(); if (cn === l || cn === cl) return state.cats[i].k; }
    var c = { k: 'u' + Date.now().toString(36) + state.cats.length, e: 'tag', n: clean(n).slice(0, 24) || 'Imported', c: SW[(state.cats.length * 5) % SW.length], custom: true };
    state.cats.push(c); buildCats(); made.push(c.n); return c.k;
  }
  function importRows(list) {
    var made = [], res = { matched: 0, added: 0, past: 0, months: {}, cats: made }, idx = {}, used = {};
    state.txns.forEach(function (t) { var k = minuteKey(t.ts, t.amt, t.dir); (idx[k] = idx[k] || []).push(t); });
    list.forEach(function (r) {
      var b = catForName(r.cat, made), mk = mkey(new Date(r.ts));
      if (mk > state.month) return;
      var key = minuteKey(r.ts, r.amt, r.dir);
      if (mk === state.month) {
        var hit = (idx[key] || []).filter(function (t) { return !used[t.id]; })[0];
        if (hit) { used[hit.id] = 1; if (b !== '?') hit.b = b; if (r.note) hit.note = r.note; hit.edited = true; if (b !== '?') learn(hit); res.matched++; }
        else { var t = { id: 'i' + r.ts.toString(36) + Math.round(r.amt * 100).toString(36), ts: r.ts, amt: r.amt, dir: r.dir, who: r.who, b: b, acct: r.acct || '', note: r.note || '', edited: true };
          if (!find(t.id)) { state.txns.push(t); used[t.id] = 1; (idx[key] = idx[key] || []).push(t); if (b !== '?') learn(t); res.added++; } }
      } else {                  // an earlier month goes straight into the Archive
        var e = archEntry(mk); if (!e) { e = { month: mk, txns: [], budget: state.budget, days: dimOf(mk) }; state.archive.push(e); }
        var dup = e.txns.some(function (x) { return minuteKey(x.ts, x.amt, x.dir) === key; });
        if (!dup) { e.txns.push({ id: 'i' + r.ts.toString(36) + Math.round(r.amt * 100).toString(36), ts: r.ts, amt: r.amt, dir: r.dir, who: r.who, b: b, acct: r.acct || '', note: r.note || '' }); res.past++; res.months[mk] = 1; }
        var k2 = P.merchantKey(r.who); if (k2 && b !== '?' && b !== 'moved' && !state.rules[k2]) state.rules[k2] = b;
      }
    });
    Object.keys(res.months).forEach(function (mk) { var e = archEntry(mk), snap = {}; e.txns.sort(function (a, b) { return b.ts - a.ts; }); e.txns.forEach(function (t) { snap[t.b] = bk(t.b); }); e.cats = snap; e.w = wrapOf(e.txns, mk, e.budget, e.days); });
    state.archive.sort(function (a, b) { return a.month < b.month ? 1 : -1; });
    state.txns.sort(function (a, b) { return b.ts - a.ts; });
    return res;
  }
  function importFile(text) {
    var s = String(text || '').trim();
    if (s.charAt(0) === '{') return window.onNative('backupFile', s);
    var list = csvRows(s);
    if (!list || !list.length) { toast('That file is not a Slate export or backup'); return; }
    ui.importList = list;
    var cur = list.filter(function (r) { return mkey(new Date(r.ts)) === state.month; }).length, past = list.filter(function (r) { return mkey(new Date(r.ts)) < state.month; }).length;
    sheet('<div class="hd"><b>Import this export?</b><button class="x" data-act="close">' + XI + '</button></div><div class="card"><b>' + list.length + ' entries found</b><div class="mute small" style="margin-top:4px">' +
      (cur ? cur + ' from ' + mname(state.month) : '') + (cur && past ? ' · ' : '') + (past ? past + ' from earlier months, which go into the Archive' : '') + '</div></div>' +
      '<p class="mute small" style="margin:0 2px 12px">Slate matches each entry to the spend it already read from your bank SMS and copies over your category and note, so you do not sort anything twice. Entries it cannot find, like cash you typed in, are added. Importing the same file twice does not create duplicates.</p>' +
      '<button class="btn pri" data-act="importGo">Import</button><button class="btn" data-act="close">Cancel</button>', 'import');
  }

  // ---------- goals & wishlist: jars that fill as you save ----------
  var GEMO = GICONS;
  function goals() { if (!Array.isArray(state.goals)) state.goals = []; return state.goals; }
  function gPct(g) { return g.target > 0 ? Math.min(g.saved / g.target, 1) : 0; }
  function gLeft(g) { return Math.max(g.target - g.saved, 0); }
  function gRate(g) {          // average saved per day since the first deposit
    var tot = 0, first = 0, n = 0; (g.log || []).forEach(function (l) { if (l.start) return; tot += l.amt; if (l.amt > 0) { n++; if (!first || l.ts < first) first = l.ts; } });
    if (!first || tot <= 0 || n < 2 || Date.now() - first < 14 * 864e5) return 0;   // need a couple of weeks of saving before guessing a pace
    return tot / ((Date.now() - first) / 864e5);
  }
  function dur(days) { days = Math.ceil(days); return days <= 1 ? 'a day' : days < 45 ? days + ' days' : days < 700 ? Math.round(days / 30.4) + ' months' : (days / 365).toFixed(1) + ' years'; }
  function gPlan(g) {
    var left = gLeft(g); if (!left) return 'Reached';
    if (g.due) {
      var a = g.due.split('-'), end = new Date(+a[0], +a[1], 0, 23, 59), days = (end - Date.now()) / 864e5;
      if (days <= 0) return inr(left) + ' to go · date passed';
      return (days > 62 ? inr(Math.ceil(left / (days / 30.4))) + ' a month' : inr(Math.ceil(left / days)) + ' a day') + ' to make it by ' + mlong(g.due);
    }
    var r = gRate(g); return r ? 'At your pace, about ' + dur(left / r) + ' to go' : inr(left) + ' to go';
  }
  function goalMonth() {      // leftovers stashed from this month's spending come off the month, like fixed payments
    var m = 0, d = 0, t0 = sod(Date.now()), ms = new Date(); ms = new Date(ms.getFullYear(), ms.getMonth(), 1).getTime();
    goals().forEach(function (g) { (g.log || []).forEach(function (l) { if (l.src === 'stash' && l.ts >= ms) { m += l.amt; if (l.ts >= t0) d += l.amt; } }); });
    return { month: Math.max(m, 0), today: Math.max(d, 0) };
  }
  function goalsSaved() { var s = 0; goals().forEach(function (g) { s += g.saved; }); return s; }
  var jarN = 0;
  var JAR = 'M24 36 Q24 28 32 28 H78 Q86 28 86 36 V126 Q86 144 68 144 H42 Q24 144 24 126 Z';
  function jarSvg(g, cls) {
    var id = 'jr' + (++jarN), p = gPct(g), y = 30 + (1 - p) * 112, start = ui.anim && !calm() ? 150 : y;
    return '<svg class="jar ' + (cls || '') + '" viewBox="0 0 110 150" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + JAR + '"/></clipPath></defs>' +
      '<path class="jglass" d="' + JAR + '"/><rect class="lid" x="32" y="14" width="46" height="12" rx="4"/>' +
      '<g clip-path="url(#' + id + ')"><g class="lvl" data-y="' + y.toFixed(1) + '" style="transform:translateY(' + start.toFixed(1) + 'px)">' +
      '<rect class="liq" x="0" y="0" width="110" height="160" style="fill:' + mc(g.color) + '"/><line class="men" x1="24" y1="1" x2="86" y2="1"/></g></g>' +
      '<svg class="jic" x="41" y="72" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + window.ICONS[p >= 1 ? 'check' : toIcon(g.emoji)] + '</svg></svg>';
  }
  function goalCard(g) {
    return '<button class="gcard' + (gPct(g) >= 1 ? ' done' : '') + '" data-act="goalOpen" data-v="' + g.id + '" style="--gc:' + mc(g.color) + '">' + jarSvg(g) +
      '<b class="ell">' + esc(g.name) + '</b><span class="num">' + inr(g.saved) + ' <i>of ' + kfmt(g.target) + '</i></span><span class="gbar"><i style="width:' + (gPct(g) * 100).toFixed(1) + '%"></i></span><span class="gplan">' + gPlan(g) + '</span></button>';
  }
  function stashOffer(c) {      // after 6 pm, offer today's unspent share to a goal
    var open = goals().filter(function (g) { return gPct(g) < 1; });
    if (!open.length || !(state.budget > 0) || !(c.leftToday >= 50) || new Date().getHours() < 18 || state.stashDay === iso(Date.now())) return '';
    var g = open[0], amt = Math.floor(c.leftToday / 10) * 10;
    return '<div class="stash" style="--gc:' + mc(g.color) + '">' + I(g.emoji) + '<span class="grow"><b>' + inr(amt) + ' of today is still unspent</b><span class="mute small">Stash it in ' + esc(g.name) + ' and it is ' + Math.min(Math.round(amt / Math.max(g.target, 1) * 1000) / 10, 100) + '% closer</span></span><button class="chip" data-act="stash" data-v="' + g.id + '|' + amt + '">Stash</button><button class="x" data-act="stashNo" aria-label="Not today">' + XI + '</button></div>';
  }
  function goalsStrip(c) {
    var gs = goals();
    if (!gs.length) return '<button class="card gstrip empty" data-act="goGoals"><span class="gi2">' + jarSvg({ emoji: 'target', color: '#8f9499', saved: 6, target: 10 }, 'mini ghost') + '</span><span class="grow"><b>Saving for something?</b><span class="mute small">A bike, a trip, Umrah, a new phone. Add a goal and watch its jar fill every time you put money aside.</span><span class="chip">Start a goal</span></span></button>';
    var open = gs.filter(function (g) { return gPct(g) < 1; }).concat(gs.filter(function (g) { return gPct(g) >= 1; }));
    return stashOffer(c) + '<div class="card gstrip"><div class="row" style="margin-bottom:8px"><h2 class="grow" style="margin:0">Goals & wishlist</h2><button class="lnk" data-act="goGoals">All goals</button></div><div class="gscroll">' +
      open.slice(0, 6).map(function (g) { return '<button class="gmini" data-act="goalOpen" data-v="' + g.id + '">' + jarSvg(g, 'mini') + '<span class="ell">' + esc(g.name) + '</span><b class="num">' + Math.round(gPct(g) * 100) + '%</b></button>'; }).join('') +
      '<button class="gmini add" data-act="goalNew">' + I('plus') + '<span>New goal</span></button></div></div>';
  }
  function goalsLayer() {
    var gs = goals(), saved = goalsSaved(), tgt = 0; gs.forEach(function (g) { tgt += g.target; });
    var open = gs.filter(function (g) { return gPct(g) < 1; }), done = gs.filter(function (g) { return gPct(g) >= 1; });
    var h = '<div class="lh"><b>Goals & wishlist</b><button class="x" data-act="closeFull">' + XI + '</button></div>';
    h += '<div class="ghero"><span class="mute2">Saved towards your goals</span><b class="num" data-count="' + saved + '">' + inr(saved) + '</b><span class="mute2">' + (gs.length ? 'across ' + gs.length + ' goal' + (gs.length === 1 ? '' : 's') + (tgt ? ' · ' + Math.round(saved / tgt * 100) + '% of everything you want' : '') : 'Every jar starts with one coin') + '</span>' +
      '<div class="coinrain" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>';
    h += '<button class="btn pri" data-act="goalNew">' + I('plus', 's16') + 'New goal or wish</button>';
    if (open.length) h += '<div class="ggrid">' + open.map(goalCard).join('') + '</div>';
    if (done.length) h += '<div class="day" style="margin-top:16px"><span>Reached</span></div><div class="ggrid">' + done.map(goalCard).join('') + '</div>';
    if (!gs.length) h += '<div class="card" style="margin-top:12px"><div class="empty" style="padding:10px 4px">Name the thing you want, set its price, and add a little whenever you can. Slate shows how close you are and what it takes to get there.</div></div>';
    h += '<p class="mute small" style="margin:16px 4px 0">Money you put in a goal stays in your bank. Slate keeps it out of your "truly free" money so you are not tempted to spend it. Leftovers you stash from a day also come off this month\'s limit.</p>';
    full(h, 'goals');
    animIn(document.getElementById('full'));
  }
  function goalSheet(g) {
    ui.goal = g; var left = gLeft(g), r = gRate(g), wish = g.kind === 'wish';
    var h = '<div class="hd"><b class="ell">' + I(g.emoji) + esc(g.name) + '</b><button class="x" data-act="close">' + XI + '</button></div>';
    h += '<div class="gdet" style="--gc:' + mc(g.color) + '"><div class="jarwrap" id="jarwrap">' + jarSvg(g, 'big') + '</div><div class="grow"><span class="mute small">' + (wish ? 'Saved for it' : 'Saved') + '</span>' +
      '<b class="num gbig" id="gSaved">' + inr(g.saved) + '</b><span class="mute small">of ' + inr(g.target) + '</span><span class="gbar big"><i id="gBar" style="width:' + (gPct(g) * 100).toFixed(1) + '%"></i></span>' +
      '<b class="num gpct" id="gPct">' + Math.round(gPct(g) * 100) + '%</b><span class="gplan" id="gPlan">' + gPlan(g) + '</span></div></div>';
    if (left > 0) {
      h += '<label class="f">Put money in</label><div class="qadd">' + [100, 500, 1000, 5000].filter(function (v) { return v <= Math.max(left, 100) * 1.01 || v === 100; }).map(function (v) { return '<button data-act="gAdd" data-v="' + v + '">+' + kfmt(v) + '</button>'; }).join('') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:8px"><input type="number" id="gAmt" inputmode="numeric" placeholder="Any amount" style="flex:1"><button class="btn pri" style="width:auto;margin:0;padding:0 20px" data-act="gAddAmt">Add</button></div>';
      var coffee = 160, perDay = coffee * 5 / 7, now = r ? left / r : 0, soon = left / (r + perDay);
      h += '<div class="insp">' + I('coffee') + '<span>' + (r ? 'Skip a ₹160 coffee five days a week and you get here <b>' + dur(now - soon) + ' sooner</b>.' : 'Skipping a ₹160 coffee five days a week gets you here in about <b>' + dur(left / perDay) + '</b>.') + '</span></div>';
      if (wish) { var free = trulyFree(); h += '<div class="insp">' + I('shopping-bag') + '<span>' + (free >= left ? 'You could cover the rest (' + inr(left) + ') from free money today, leaving ' + inr(free - left) + ' truly free.' : 'Not yet. You would need ' + inr(left - Math.max(free, 0)) + ' more than you have free right now.') + '</span></div>'; }
    } else h += '<div class="insp done">' + I('trophy') + '<span>You did it. ' + (wish ? 'Enjoy it, you saved for it properly.' : 'Goal reached.') + '</span></div>';
    var log = (g.log || []).slice(-5).reverse();
    if (log.length) h += '<label class="f">Recent</label><div class="card" style="padding:0 16px">' + log.map(function (l) { var d = new Date(l.ts); return '<div class="kv"><span>' + d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + '</span><b class="num" style="color:' + (l.amt < 0 ? 'var(--red)' : 'var(--accent)') + '">' + (l.amt < 0 ? '−' : '+') + inr(Math.abs(l.amt)) + '</b></div>'; }).join('') + '</div>';
    h += '<div style="margin-top:12px">' + (g.saved > 0 ? '<button class="btn" data-act="gTake">Take money out</button>' : '') + '<button class="btn" data-act="goalEdit">Edit goal</button></div>';
    sheet(h, 'goal');
    setTimeout(function () { var lv = document.querySelector('#jarwrap .lvl'); if (lv) lv.style.transform = 'translateY(' + lv.getAttribute('data-y') + 'px)'; }, 60);
  }
  function goalEditSheet(g, isNew) {
    ui.gEdit = { g: g, isNew: isNew, emoji: g.emoji, color: g.color, kind: g.kind || 'goal' };
    var h = '<div class="hd"><b>' + (isNew ? 'New goal or wish' : 'Edit goal') + '</b><button class="x" data-act="close">' + XI + '</button></div>' +
      '<div class="seg2" id="gKind">' + [['goal', 'Savings goal'], ['wish', 'Wishlist item']].map(function (k) { return '<button data-act="gKind" data-v="' + k[0] + '" class="' + (ui.gEdit.kind === k[0] ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      '<div class="catprev"><span id="gPrev" style="--cc:' + mc(g.color) + '">' + I(g.emoji) + '</span></div>' +
      '<label class="f">What is it?</label><input type="text" id="gName" maxlength="30" value="' + esc(g.name) + '" placeholder="e.g. Royal Enfield, Umrah, new phone">' +
      '<label class="f">How much does it cost?</label><input type="number" id="gTarget" inputmode="numeric" value="' + (g.target || '') + '" placeholder="₹">' +
      (isNew ? '<label class="f">Already saved (optional)</label><input type="number" id="gStart" inputmode="numeric" placeholder="₹0">' : '') +
      '<label class="f">By when? (optional)</label><input type="month" id="gDue" value="' + (g.due || '') + '">' +
      '<label class="f">Icon</label><div class="emo" id="gEmo">' + GEMO.map(function (e) { return '<button data-act="gEmo" data-v="' + e + '" aria-label="' + e + '"' + (e === toIcon(g.emoji) ? ' class="on"' : '') + '>' + I(e) + '</button>'; }).join('') + '</div>' +
      '<label class="f">Colour</label><div class="swatch" id="gCol">' + SW.map(function (x) { return '<button data-act="gCol" data-v="' + x + '" style="background:' + mc(x) + '"' + (x === g.color ? ' class="on"' : '') + ' aria-label="Colour"></button>'; }).join('') + '</div>' +
      '<div style="margin-top:16px"><button class="btn pri" data-act="goalSave">' + (isNew ? 'Start saving' : 'Save') + '</button>' + (isNew ? '' : '<button class="btn danger" data-act="goalDel">Delete this goal</button>') + '</div>';
    sheet(h, 'goalEdit');
  }
  function trulyFree() { var bt = balTotals(); if (!bt.set) return 0; return bt.have - bt.owe - fxState().reserve - iouTotals().owe - goalsSaved(); }
  function goalDeposit(g, amt, src) {
    var before = gPct(g); amt = Math.round(amt);
    if (amt < 0) amt = -Math.min(-amt, g.saved);
    if (!amt) return;
    g.saved = Math.max(g.saved + amt, 0); var le = { ts: Date.now(), amt: amt }; if (src) le.src = src; (g.log = g.log || []).push(le); save();
    var after = gPct(g), wrap = document.getElementById('jarwrap');
    if (wrap && amt > 0 && !calm()) { var coin = document.createElement('i'); coin.className = 'coin'; coin.textContent = '₹'; wrap.appendChild(coin); setTimeout(function () { coin.remove(); }, 900); }
    setTimeout(function () {
      var lv = wrap && wrap.querySelector('.lvl'); if (lv) lv.style.transform = 'translateY(' + (30 + (1 - after) * 112).toFixed(1) + 'px)';
      var sv = document.getElementById('gSaved'); if (sv) tween(sv, g.saved);
      var bar = document.getElementById('gBar'); if (bar) bar.style.width = (after * 100).toFixed(1) + '%';
      var pc = document.getElementById('gPct'); if (pc) pc.textContent = Math.round(after * 100) + '%';
      var pl = document.getElementById('gPlan'); if (pl) pl.textContent = gPlan(g);
    }, amt > 0 && !calm() ? 420 : 0);
    var hit = [.25, .5, .75, 1].filter(function (m) { return before < m && after >= m; }).pop();
    if (hit) setTimeout(function () { if (hit === 1) confetti(120); else hap(1); toast(hit === 1 ? g.name + ' reached' : Math.round(hit * 100) + '% of the way to ' + g.name); if (hit === 1) goalSheet(g); }, 900);
    else { hap(amt > 0 ? 1 : 0); toast(amt > 0 ? '+' + inr(amt) + ' to ' + g.name : inr(-amt) + ' taken out'); }
  }

  // ---------- layers ----------
  function sheet(html, kind) { ui.sheet = kind; var s = document.getElementById('sheet'); s.innerHTML = html; s.scrollTop = 0; document.body.classList.add('sheet'); }
  function closeSheet() { ui.sheet = null; document.body.classList.remove('sheet'); }
  function full(html, kind) { ui.layer = kind; var f = document.getElementById('full'); f.innerHTML = html; f.scrollTop = 0; document.body.classList.add('full'); }
  function closeFull() { ui.layer = null; ui.catSnap = null; ui.arch = null; document.body.classList.remove('full'); }
  function find(id) { for (var i = 0; i < state.txns.length; i++) if (state.txns[i].id === id) return state.txns[i]; return null; }
  function picks(cur, act) {
    return '<div class="grid">' + ORDER.concat(['moved']).map(function (k) { return '<button class="pick' + (cur === k ? ' on' : '') + '" data-act="' + act + '" data-v="' + esc(k) + '">' + cg(k) + esc(bk(k)[1]).replace(/([A-Za-z]{7})([A-Za-z]{4,})/g, '$1&shy;$2') + '</button>'; }).join('') +
      '<button class="pick new" data-act="newCat">' + I('plus') + 'New</button></div>';
  }
  function learn(t) { var k = P.merchantKey(t.who), n = 0; if (!k || t.b === '?') return 0; state.rules[k] = t.b; state.txns.forEach(function (x) { if (x !== t && !x.edited && x.dir === t.dir && P.merchantKey(x.who) === k && x.b !== t.b) { x.b = t.b; n++; } }); return n; }

  function editSheet(t, isNew) {
    ui.draft = { t: t, isNew: isNew, b: t.b === '?' ? '' : t.b, acct: t.acct || 'Cash' };
    var h = '<div class="hd"><b>' + (isNew ? 'Add a spend' : t.dir === 'in' ? 'Money in' : 'Spend') + '</b><button class="x" data-act="close">' + XI + '</button></div>' +
      '<input class="amtin num" type="number" id="eAmt" inputmode="decimal" placeholder="₹0" value="' + (t.amt || '') + '">' +
      '<label class="f">' + (t.dir === 'in' ? 'From' : 'Paid to') + '</label><input type="text" id="eWho" value="' + esc(t.who) + '" placeholder="e.g. Tea shop">' +
      '<label class="f">What was it?</label><div id="ePick">' + picks(ui.draft.b, 'eB') + '</div>' +
      (/^m/.test(t.id) ? '<label class="f">' + (t.dir === 'in' ? 'Into' : 'Paid from') + '</label><div class="quick" id="eAcct" style="margin-top:0">' + acctChips(t.acct || 'Cash') + '</div>' : '') +
      '<label class="f">Note</label><input type="text" id="eNote" value="' + esc(t.note || '') + '" placeholder="Optional">' +
      (t.raw ? '<label class="f">From ' + esc(srcOf(t)) + '</label><div class="sms">' + esc(t.raw) + '</div>' + (t.raws || []).filter(function (r) { return r !== t.raw; }).map(function (r) { return '<div class="sms">' + esc(r) + '</div>'; }).join('') : '') +
      '<div style="margin-top:18px"><button class="btn pri" data-act="saveTx">Save</button>' + (!isNew && t.dir === 'out' ? '<button class="btn" data-act="txFixed">' + I('pin', 's16') + 'This is a monthly fixed payment</button><button class="btn" data-act="txLent">' + I('hand-coins', 's16') + 'I lent this money</button>' : '') + (!isNew && t.dir === 'in' ? '<button class="btn" data-act="txBorrowed">' + I('hand-coins', 's16') + 'I borrowed this money</button>' : '') + (isNew ? '' : '<button class="btn danger" data-act="delTx">Remove</button>') + '</div>';
    sheet(h, 'edit');
  }
  function sortNext() {
    var all = toSort(), list = all.filter(function (t) { return !ui.skipped[t.id]; });
    if (!list.length) { closeFull(); renderA(); toast(all.length ? all.length + ' left for later' : 'All sorted'); if (!all.length) hap(1); return; }
    var t = list[0], done = ui.sortTotal - list.length, d = new Date(t.ts);
    ui.sorting = t.id;
    full('<div class="lh"><b>Sort your spends</b><button class="x" data-act="closeFull">' + XI + '</button></div><div class="dots" style="margin-top:14px"><i style="width:' + (done / ui.sortTotal * 100).toFixed(0) + '%"></i></div>' +
      '<div class="sortcard"><div class="mute small">' + DOW[d.getDay()] + ' ' + d.getDate() + ' · ' + time(t.ts) + (t.acct ? ' · ' + esc(t.acct) : '') + '</div><div class="a num">' + inr(t.amt) + '</div><div class="w">' + esc(t.who || 'Unknown') + '</div><span class="src">' + esc(srcOf(t)) + '</span></div>' +
      picks('', 'sortB') + '<button class="btn" style="margin-top:14px" data-act="sortSkip">Skip for now</button><div class="mute small" style="text-align:center;margin-top:10px">' + (done + 1) + ' of ' + ui.sortTotal + '</div>', 'sort');
  }
  function wrapHtml(w, live) {
    var saved = w.budget > 0 ? w.budget - w.spent : null;
    var line = saved == null ? w.n + ' spends across ' + w.days + ' days' : saved >= 0 ? 'You stayed ' + inr(saved) + ' under your limit' : inr(-saved) + ' over your limit';
    function cell(k, v) { return '<div><div class="k">' + k + '</div><div class="v">' + v + '</div></div>'; }
    return '<div class="wrap" id="wrapCard"><div class="m">' + mname(w.month) + (live ? ' so far' : ', wrapped') + '</div><div class="t num">' + inr(w.spent) + '</div><div class="line">' + line + '</div><div class="g">' +
      (w.top ? cell('Most went on', esc(bk(w.top)[1])) : '') + (w.big ? cell('Biggest spend', esc(w.big.who) + ' ' + inr(w.big.amt)) : '') +
      (w.fav ? cell('Regular haunt', esc(w.fav.who) + ' ×' + w.fav.n) : cell('Spends', w.n)) + cell('Per day', inr(w.avg)) + cell('No-spend days', w.zero) + (w.budget > 0 ? cell('Best streak', w.best + ' day' + (w.best === 1 ? '' : 's')) : cell('Money in', inr(w.moneyIn))) +
      '</div><div class="f">Slate · tracked privately on my phone</div></div>';
  }
  function showWrap(w, live) {
    ui.wrapData = w;
    full('<div class="lh"><b>' + (live ? 'Your month so far' : 'A clean slate') + '</b><button class="x" data-act="closeFull">' + XI + '</button></div>' + wrapHtml(w, live) +
      (live ? '' : '<p class="mute" style="margin:0 2px 16px">' + mname(w.month) + ' is safely in your <b>Archive</b>, every spend intact, and today starts on a clean slate.' + (w.saved ? ' A spreadsheet copy is also in Downloads as Slate-' + w.month + '.csv.' : '') + '</p><button class="btn dark" data-act="goArch">Open the Archive</button>') +
      '<button class="btn pri" data-act="wrapImg">Share as a picture</button><button class="btn" data-act="wrapTxt">Share as text</button>', 'wrap');
  }
  function wrapText(w) {
    var L = ['My ' + mname(w.month) + ' with Slate', 'Spent: ' + inr(w.spent) + (w.budget > 0 ? ' of ' + inr(w.budget) : '')];
    w.cats.slice(0, 5).forEach(function (c) { L.push(bk(c[0])[1] + ': ' + inr(c[1])); });
    L.push('No-spend days: ' + w.zero); return L.join('\n');
  }
  function wrapImage(w) {          // the month on a slate: graphite, ruled lines, chalk figures
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1350; var g = c.getContext('2d'), F = "'Plex', system-ui, sans-serif", M = "'Plex Mono', monospace";
    var SLB = mood().slate; g.fillStyle = SLB; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = 'rgba(241,239,232,.05)'; for (var y = 96; y < 1350; y += 96) g.fillRect(0, y, 1080, 2);
    g.fillStyle = '#f1efe8'; g.textBaseline = 'top';
    g.globalAlpha = .64; g.font = '400 40px ' + F; g.fillText(mname(w.month) + (w.live ? ' so far' : ', wrapped'), 90, 110);
    g.globalAlpha = 1; g.font = '500 150px ' + F; g.fillText(inr(w.spent), 82, 180);
    var saved = w.budget > 0 ? w.budget - w.spent : null;
    g.font = '400 46px ' + F; g.globalAlpha = .72; g.fillText(saved == null ? w.n + ' spends across ' + w.days + ' days' : saved >= 0 ? 'Stayed ' + inr(saved) + ' under my limit' : inr(-saved) + ' over my limit', 90, 370);
    var cells = []; if (w.top) cells.push(['Most went on', bk(w.top)[1]]); if (w.big) cells.push(['Biggest spend', inr(w.big.amt)]); cells.push(['Per day', inr(w.avg)]); cells.push(['No-spend days', String(w.zero)]);
    if (w.budget > 0) cells.push(['Best streak', w.best + ' days']); cells.push(['Spends', String(w.n)]);
    g.globalAlpha = .16; g.fillStyle = '#f1efe8'; rr(g, 90, 520, 900, 640, 32); g.fill(); g.fillStyle = SLB; g.globalAlpha = 1; rr(g, 92, 522, 896, 636, 30); g.fill();
    g.fillStyle = 'rgba(241,239,232,.16)'; g.fillRect(540, 522, 2, 636); g.fillRect(92, 734, 896, 2); g.fillRect(92, 946, 896, 2);
    g.fillStyle = '#f1efe8';
    cells.slice(0, 6).forEach(function (cl, i) {
      var x = 130 + (i % 2) * 450, y = 562 + Math.floor(i / 2) * 212;
      g.globalAlpha = .64; g.font = '400 32px ' + F; g.fillText(cl[0], x, y);
      g.globalAlpha = 1; g.font = '500 54px ' + F; g.fillText(cl[1], x, y + 56, 380);
    });
    g.fillStyle = mood().acc; g.fillRect(90, 1232, 48, 4);
    g.fillStyle = '#f1efe8'; g.globalAlpha = .64; g.font = '400 30px ' + M; g.fillText('Slate · tracked privately on my phone', 160, 1216);
    return c.toDataURL('image/png').split(',')[1];
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function acctChips(cur) {
    var keys = ['Cash'].concat(Object.keys(state.accts).filter(function (k) { return k !== 'Cash'; }));
    return keys.map(function (k) { return '<button data-act="eAcct" data-v="' + esc(k) + '"' + (k === cur ? ' class="on"' : '') + '>' + esc(k) + '</button>'; }).join('');
  }
  function balsLayer() { if (ui.layer) closeFull(); if (ui.tab !== 'bals') ACT.tab('bals'); else keep(); }
  function viewBals() {
    ensureAccts();
    var bt = balTotals(), keys = Object.keys(state.accts), h = head('Kept up to date with every spend and credit', 'Balances', '');
    h += walletHero() + moneyFlow();
    function group(title, type, icon) {
      var ks = keys.filter(function (k) { return state.accts[k].type === type; }); if (!ks.length) return '';
      return '<h2 style="margin:8px 4px">' + title + '</h2><div class="card" style="padding:0 16px">' + ks.map(function (k) {
        var b = balOf(k), d = b ? new Date(b.ts) : null;
        return '<div class="tx" data-act="balOpen" data-v="' + esc(k) + '"><div class="em">' + I(icon) + '</div><div class="grow"><div class="who ell">' + esc(k) + '</div><div class="meta ell">' + (b ? 'Entered ' + d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + ' · ' + (b.n ? b.n + ' change' + (b.n === 1 ? '' : 's') + ' since' : 'no changes since') : 'Tap to enter ' + (type === 'card' ? 'what you owe' : 'the balance')) + '</div></div>' +
          (b ? '<div class="amt num">' + inr(b.v) + '</div>' : '<div class="amt" style="color:var(--accent-ink)">Set</div>') + '</div>';
      }).join('') + '</div>';
    }
    h += group('Bank accounts', 'bank', 'landmark') + group('Credit cards · what you owe', 'card', 'credit-card') + group('Cash', 'cash', 'banknote');
    h += '<button class="btn" data-act="acctAdd">Add another account or card</button>';
    var off = Object.keys(state.acctOff || {});
    if (off.length) h += '<h2 style="margin-top:16px">Removed</h2><div class="card" style="padding:4px 16px">' + off.map(function (k) { var o = state.acctOff[k]; return '<div class="kv"><span><b>' + esc(k) + '</b><br><span class="mute small">' + (o.mode === 'gone' ? 'Not yours · its messages are ignored' : 'Hidden from Balances · spends kept') + '</span></span><button class="lnk" data-act="acctBack" data-v="' + esc(k) + '">Bring back</button></div>'; }).join('') + '</div>';
    h += '<p class="mute small" style="margin:12px 4px 0">Type each balance once. From that moment Slate adds every credit and subtracts every spend it sees. Cash you withdraw from a bank is added to Cash. If a figure ever looks off, tap it and type the right one.</p>';
    return h;
  }
  function balSheet(name) {
    var a = state.accts[name], b = balOf(name), card = a.type === 'card', hint = card ? null : lastBankFigure(name);
    ui.bal = name; ui.balHint = hint ? { v: Math.round(hint.bal), ts: hint.ts } : null;
    var h = '<div class="hd"><b>' + esc(name) + '</b><button class="x" data-act="close">' + XI + '</button></div><label class="f" style="margin-top:6px">' + (card ? 'What you owe on this card right now' : a.type === 'cash' ? 'Cash you have right now' : 'Balance right now') + '</label>' +
      '<input class="amtin num" type="number" id="balVal" inputmode="decimal" placeholder="₹" value="' + (b ? Math.round(b.v) : '') + '">';
    if (hint) { var d = new Date(hint.ts); h += '<div class="quick"><button data-act="balHint" data-v="' + hint.bal + '">Bank SMS on ' + d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + ' said ' + inr(hint.bal) + ' · use it</button></div>'; }
    h += '<p class="mute small" style="margin:12px 2px 0">' + (b ? 'Saving replaces the current figure. Slate counts from this moment again.' : 'Slate counts from this moment on.') + '</p>' +
      '<div style="margin-top:14px"><button class="btn pri" data-act="balSave">Save</button>' + (b ? '<button class="btn" data-act="balStop">Stop tracking this one</button>' : '') + (a.type !== 'cash' && Object.keys(state.accts).filter(function (k) { return k !== name && state.accts[k].type === a.type; }).length ? '<button class="btn" data-act="mergeAsk">This is the same as another ' + (card ? 'card' : 'account') + '…</button>' : '') + (a.type !== 'cash' ? '<button class="btn danger" data-act="acctRemoveAsk">Remove this ' + (card ? 'card' : 'account') + '</button>' : '') + '</div>';
    sheet(h, 'bal');
    setTimeout(function () { var e = document.getElementById('balVal'); if (e && !b) e.focus(); }, 250);
  }
  function fixedLayer() {
    var fx = fxState(), h = '<div class="lh"><b>Fixed payments</b><button class="x" data-act="closeFull">' + XI + '</button></div>';
    h += '<div class="card" style="margin-top:16px"><div class="row"><span class="grow mute small">' + mname(state.month) + '</span><span class="mute small">' + fx.nPaid + ' of ' + state.fixed.length + ' paid</span></div><div class="num" style="font-size:28px;font-weight:500">' + inr(fx.reserve) + ' <span class="mute" style="font-size:16px;font-weight:400">still to go</span></div>' +
      '<div class="prog"><i style="width:' + (fx.total ? fx.paid / fx.total * 100 : 0).toFixed(1) + '%"></i></div><div class="small mute">Unpaid ones are set aside first, so your monthly limit never eats into your EMIs or rent.</div></div>';
    if (state.fixed.length) h += '<div class="card" style="padding:4px 16px">' + state.fixed.slice().sort(function (a, b) { return (a.day || 99) - (b.day || 99); }).map(function (f) {
      var st = fxStatus(f); return '<div class="tx" data-act="fxOpen" data-v="' + esc(f.id) + '"><div class="em">' + I(st[1] === 'ok' ? 'circle-check' : st[1] === 'bad' ? 'alarm-clock' : 'pin') + '</div><div class="grow"><div class="who ell">' + esc(f.name) + '</div><div class="meta" style="' + (st[1] === 'bad' ? 'color:var(--red)' : '') + '">' + st[0] + '</div></div><div class="amt num">' + inr(f.amt) + '</div></div>';
    }).join('') + '</div>';
    else h += '<div class="empty">EMIs, rent, school fees, SIPs, subscriptions.<br>Add them once; Slate ticks them off each month.</div>';
    h += '<button class="btn pri" data-act="fxAdd">Add a fixed payment</button>';
    full(h, 'fixed');
  }
  function fxSheet(f, isNew) {
    ui.fx = { f: f, isNew: isNew };
    var paid = fxPaid(f), auto = paid && f.paid !== state.month;
    var h = '<div class="hd"><b>' + (isNew ? 'New fixed payment' : esc(f.name)) + '</b><button class="x" data-act="close">' + XI + '</button></div>' +
      '<label class="f">Name</label><input type="text" id="fName" value="' + esc(f.name) + '" placeholder="e.g. Home loan EMI">' +
      '<label class="f">Amount each month (₹)</label><input type="number" id="fAmt" inputmode="decimal" value="' + (f.amt || '') + '">' +
      '<label class="f">Usual day of the month</label><input type="number" id="fDay" inputmode="numeric" min="1" max="31" value="' + (f.day || '') + '" placeholder="e.g. 5">';
    if (!isNew) {
      h += '<div class="card" style="padding:4px 16px;margin-top:16px"><div class="kv"><span><b>Paid for ' + mname(state.month) + '</b><br><span class="mute small">' + (auto ? 'Spotted in your bank messages' : f.keys && f.keys.length ? 'Ticks itself when the payment shows up' : 'Tick it yourself, or link a payment below') + '</span></span><button class="sw' + (paid ? ' on' : '') + '" data-act="fxToggle"' + (auto ? ' disabled' : '') + ' aria-label="Paid"></button></div></div>';
      var cand = spends().filter(function (t) { return t.who && (!f.keys || f.keys.indexOf(P.merchantKey(t.who)) < 0); }).slice(0, 40);
      if (cand.length) h += '<label class="f">Link the payment so it ticks itself every month</label><div class="card" style="padding:4px 14px;max-height:220px;overflow-y:auto">' + cand.map(function (t) { var d = new Date(t.ts); return '<div class="tx" data-act="fxLink" data-v="' + esc(t.id) + '"><div class="grow"><div class="who ell">' + esc(t.who) + '</div><div class="meta">' + d.getDate() + ' ' + mname(state.month).slice(0, 3) + '</div></div><div class="amt num">' + inr(t.amt) + '</div></div>'; }).join('') + '</div>';
    }
    h += '<div style="margin-top:18px"><button class="btn pri" data-act="fxSave">Save</button>' + (isNew ? '' : '<button class="btn danger" data-act="fxDel">Delete</button>') + '</div>';
    sheet(h, 'fx');
  }
  function iouLayer() {
    var io = iouTotals(), open = state.iou.filter(function (x) { return !x.done; }), done = state.iou.filter(function (x) { return x.done; });
    var h = '<div class="lh"><b>Lent & borrowed</b><button class="x" data-act="closeFull">' + XI + '</button></div>' +
      '<div class="duo" style="margin-top:16px"><div class="tile"><span class="k">You are owed</span><b class="num" style="font-size:22px;color:var(--down)">' + inr(io.owed) + '</b></div><div class="tile"><span class="k">You owe</span><b class="num" style="font-size:22px">' + inr(io.owe) + '</b></div></div>';
    function row(x) { var d = new Date(x.ts), age = Math.floor((Date.now() - x.ts) / DAY); return '<div class="tx" data-act="iouOpen" data-v="' + esc(x.id) + '"><div class="em">' + I(x.done ? 'circle-check' : x.dir === 'lent' ? 'arrow-up-right' : 'arrow-down-left') + '</div><div class="grow"><div class="who ell">' + esc(x.who) + '</div><div class="meta ell">' + (x.dir === 'lent' ? 'You lent' : 'You borrowed') + ' · ' + d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + (!x.done && age >= 30 ? ' · ' + age + ' days ago' : '') + (x.note ? ' · ' + esc(x.note) : '') + '</div></div><div class="amt num' + (x.dir === 'lent' && !x.done ? ' in' : '') + '">' + inr(x.amt) + '</div></div>'; }
    h += open.length ? '<div class="card" style="padding:4px 16px">' + open.map(row).join('') + '</div>' : '<div class="empty">Nothing open.<br>Lent a friend some money, or borrowed some? Note it here so it is never forgotten. This list is not cleared at month end.</div>';
    h += '<button class="btn pri" data-act="iouAdd">Add one</button>';
    if (done.length) h += '<h2 style="margin-top:20px">Settled</h2><div class="card" style="padding:4px 16px">' + done.slice(0, 15).map(row).join('') + '</div>';
    full(h, 'iou');
  }
  function iouSheet(x, isNew) {
    ui.io = { x: x, isNew: isNew, dir: x.dir };
    var h = '<div class="hd"><b>' + (isNew ? 'Add' : esc(x.who)) + '</b><button class="x" data-act="close">' + XI + '</button></div>' +
      '<div class="seg2" id="iDir"><button data-act="iDir" data-v="lent" class="' + (x.dir === 'lent' ? 'on' : '') + '">I lent</button><button data-act="iDir" data-v="borrowed" class="' + (x.dir === 'borrowed' ? 'on' : '') + '">I borrowed</button></div>' +
      '<input class="amtin num" style="margin-top:12px" type="number" id="iAmt" inputmode="decimal" placeholder="₹0" value="' + (x.amt || '') + '">' +
      '<label class="f">Who</label><input type="text" id="iWho" value="' + esc(x.who) + '" placeholder="Name">' +
      '<label class="f">Note</label><input type="text" id="iNote" value="' + esc(x.note || '') + '" placeholder="Optional, e.g. for the trip">' +
      '<div style="margin-top:18px"><button class="btn pri" data-act="iouSave">Save</button>' +
      (isNew ? '' : (x.done ? '<button class="btn" data-act="iouDone">Reopen</button>' : '<button class="btn dark" data-act="iouDone">' + (x.dir === 'lent' ? 'Got it back' : 'Paid it back') + '</button>' + (x.dir === 'lent' ? '<button class="btn" data-act="iouNudge">Send a friendly reminder</button>' : '')) + '<button class="btn danger" data-act="iouDel">Delete</button>') + '</div>';
    sheet(h, 'iou');
  }
  function budgetSheet(first) {
    sheet('<div class="hd"><b>Monthly limit</b>' + (first ? '' : '<button class="x" data-act="close">' + XI + '</button>') + '</div><p class="mute" style="margin:0 0 12px">What is the most you want to spend in a month? Slate turns it into one number for each day.</p>' +
      '<input class="amtin num" type="number" id="bVal" inputmode="numeric" placeholder="₹" value="' + (state.budget || '') + '"><div class="quick">' + [20000, 30000, 50000, 75000, 100000].map(function (v) { return '<button data-act="bQuick" data-v="' + v + '">' + inr(v) + '</button>'; }).join('') + '</div>' +
      '<div style="margin-top:18px"><button class="btn pri" data-act="bSave">Save</button>' + (first ? '<button class="btn" data-act="close">Skip for now</button>' : '') + '</div>', 'budget');
  }
  function settingsSheet() {
    var ready = false; try { ready = A.notifyReady(); } catch (e) { }
    sheet('<div class="hd"><b>Settings</b><button class="x" data-act="close">' + XI + '</button></div><div class="card" style="padding:4px 16px;margin-top:8px">' +
      '<div class="kv" data-act="dkTheme"><span><b>Appearance</b><br><span class="mute small">' + ({ system: 'Auto', light: 'Light', dark: 'Dark' })[state.mode || 'system'] + ' · ' + (state.motion === 'calm' ? 'Reduced motion' : 'Full motion') + '</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="goCats"><span><b>Categories</b><br><span class="mute small">' + ORDER.length + ' in the picker · add your own</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="budget"><span><b>Monthly limit</b><br><span class="mute small">' + (state.budget ? inr(state.budget) : 'Not set') + '</span></span>' + CHEV + '</div>' +
      '<div class="kv"><span><b>Tell me after each spend</b><br><span class="mute small">' + (state.notify && !ready ? 'Needs notification and SMS permission. Tap the switch again' : 'Spent today, and one tap to sort a spend Slate does not recognise') + '</span></span><button class="sw' + (state.notify ? ' on' : '') + '" data-act="notify" aria-label="Spend notifications"></button></div>' +
      '<div class="kv"><span><b>Payment app alerts</b><br><span class="mute small">' + (notifOn() ? 'On · GPay, PhonePe, Paytm, BHIM, bank apps and bank emails' : 'Off · for UPI spends your bank does not text about') + '</span></span><button class="sw' + (notifOn() ? ' on' : '') + '" data-act="notifAsk" aria-label="Payment app alerts"></button></div></div>' +
      '<div class="card" style="padding:4px 16px"><div class="kv" data-act="export"><span><b>Export this month</b><br><span class="mute small">A spreadsheet file in your Downloads folder</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="rescan"><span><b>Read my messages again</b><br><span class="mute small">Your own changes are kept</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="goArch"><span><b>Archive</b><br><span class="mute small">' + (state.archive.length ? state.archive.length + ' past month' + (state.archive.length === 1 ? '' : 's') + ' kept' : 'Past months are kept here') + '</span></span>' + CHEV + '</div>' +
      '<div class="kv"><span><b>Also save a spreadsheet on the 1st</b><br><span class="mute small">A CSV copy of the month in Downloads, on top of the Archive</span></span><button class="sw' + (state.autoCsv !== false ? ' on' : '') + '" data-act="autoCsv" aria-label="Spreadsheet on the 1st"></button></div>' +
      '<div class="kv" data-act="backup"><span><b>Back up everything</b><br><span class="mute small">One file you can restore on any phone</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="importStart"><span><b>Import an export or backup</b><br><span class="mute small">A Slate spreadsheet (any version) or backup file. Your categories and notes come back</span></span>' + CHEV + '</div>' +
      '<div class="kv" data-act="wipe"><span><b style="color:var(--red)">Start the month over</b><br><span class="mute small">Moves this month to the Archive, then clears the screen</span></span>' + CHEV + '</div></div>' +
      '<p class="mute small" style="margin:4px 4px 0">On the 1st, Slate moves the month into the Archive and gives you a clean screen. Nothing is thrown away. It has no internet access, so nothing leaves this phone.</p>', 'settings');
  }

  // ---------- actions ----------
  var ACT = {
    tab: function (v) { ui.tab = v; ui.selBar = -1; renderA(); document.getElementById('view').scrollTop = 0; },
    start: function () { state.onboarded = true; save(); ui.perm = A.hasSmsPermission(); if (ui.perm) { scan(false); if (!state.budget) budgetSheet(true); } else render(); },
    askPerm: function () { A.requestSmsPermission(); },
    appSettings: function () { A.openAppSettings(); },
    settings: settingsSheet, close: function () { if (ui.sheet === 'cat') ACT.catClose(); else closeSheet(); }, closeFull: function () { closeFull(); renderA(); },
    budget: function () { budgetSheet(false); },
    bQuick: function (v) { document.getElementById('bVal').value = v; },
    bSave: function () { state.budget = Math.max(parseFloat(document.getElementById('bVal').value) || 0, 0); save(); closeSheet(); renderA(); toast(state.budget ? 'Limit set' : 'Limit removed'); },
    notify: function () { var ready = false; try { ready = A.notifyReady(); } catch (e) { } if (state.notify && ready) state.notify = false; else { state.notify = true; if (!ready) A.requestNotifyPermissions(); } save(); settingsSheet(); },
    add: function () { editSheet({ id: 'm' + Date.now(), ts: Date.now(), amt: 0, dir: 'out', who: '', b: '', acct: 'Cash', note: '', edited: true }, true); setTimeout(function () { var e = document.getElementById('eAmt'); if (e) e.focus(); }, 250); },
    edit: function (id) { var t = find(id); if (t) editSheet(t, false); },
    eB: function (k) { ui.draft.b = k; hap(0); document.getElementById('ePick').innerHTML = picks(k, 'eB'); },
    saveTx: function () {
      var d = ui.draft, t = d.t, amt = parseFloat(document.getElementById('eAmt').value);
      if (!(amt > 0)) { toast('Enter the amount'); return; }
      if (!d.b) { toast('Pick what it was'); return; }
      if (/^m/.test(t.id)) t.acct = d.acct;
      t.amt = amt; t.who = document.getElementById('eWho').value.trim(); t.note = document.getElementById('eNote').value.trim(); t.b = d.b; t.edited = true;
      if (d.isNew) state.txns.push(t);
      var n = learn(t); state.txns.sort(function (a, b) { return b.ts - a.ts; });
      save(); closeSheet(); renderA(); hap(1); toast(n ? 'Saved · ' + n + ' more sorted the same way' : 'Saved');
    },
    delTx: function () { var t = ui.draft.t; snapshot(); state.txns.splice(state.txns.indexOf(t), 1); if (/^[sn]/.test(t.id)) state.deleted[t.id] = 1; save(); closeSheet(); renderA(); toast('Removed', true); },
    undo: function () { if (!ui.undo) return; var o = JSON.parse(ui.undo); state.txns = o.txns; state.rules = o.rules; state.deleted = o.deleted; ui.undo = null; save(); renderA(); toast('Back again'); },
    sort: function () { ui.sortTotal = toSort().length; ui.skipped = {}; sortNext(); },
    sortB: function (k) { var t = find(ui.sorting); if (!t || ui.flying) return; t.b = k; t.edited = true; learn(t); save(); hap(0);
      var sc = document.querySelector('.sortcard'); if (sc && !calm()) { ui.flying = true; sc.style.setProperty('--fc', catColor(k)); sc.classList.add('fly'); setTimeout(function () { ui.flying = false; sortNext(); }, 260); } else sortNext(); },
    sortSkip: function () { ui.skipped[ui.sorting] = 1; sortNext(); },
    setMood: function (k) { state.mood = MOODS[k] ? k : 'graphite'; save(); applyLook(); themeSheet(); renderA(); hap(0); },
    setMode: function (k) { state.mode = k; save(); applyLook(); themeSheet(); renderA(); },
    setMotion: function (k) { state.motion = k; save(); applyLook(); themeSheet(); renderA(); },
    dkTheme: function () { ui.dock = false; nav(); themeSheet(); },
    dkSort: function () { ui.dock = false; nav(); if (toSort().length) ACT.sort(); else toast('Nothing to sort'); },
    dkCats: function () { ui.dock = false; nav(); catsLayer(); }, dkArch: function () { ui.dock = false; nav(); archiveLayer(); }, dkFixed: function () { ui.dock = false; nav(); fixedLayer(); },
    goCats: function () { closeSheet(); catsLayer(); },
    goGoals: function () { closeSheet(); goalsLayer(); }, dkGoals: function () { ui.dock = false; nav(); goalsLayer(); },
    goalOpen: function (id) { var g = goals().filter(function (x) { return x.id === id; })[0]; if (g) goalSheet(g); },
    goalNew: function () { goalEditSheet({ id: '', name: '', emoji: 'target', color: SW[(goals().length * 3 + 10) % SW.length], target: 0, saved: 0, due: '', kind: 'goal', log: [] }, true); setTimeout(function () { var e = document.getElementById('gName'); if (e) e.focus(); }, 250); },
    goalEdit: function () { goalEditSheet(ui.goal, false); },
    gKind: function (k) { ui.gEdit.kind = k; var b = document.querySelectorAll('#gKind button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === k ? 'on' : ''; if (k === 'wish' && ui.gEdit.emoji === 'target') ACT.gEmo('shopping-bag'); },
    gEmo: function (e) { ui.gEdit.emoji = e; document.getElementById('gPrev').innerHTML = I(e); var b = document.querySelectorAll('#gEmo button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === e ? 'on' : ''; hap(0); },
    gCol: function (x) { ui.gEdit.color = x; document.getElementById('gPrev').style.setProperty('--cc', mc(x)); var b = document.querySelectorAll('#gCol button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === x ? 'on' : ''; hap(0); },
    goalSave: function () {
      var e = ui.gEdit, g = e.g, nm = clean(val('gName')).slice(0, 30), t = parseFloat(val('gTarget')), st = parseFloat(val('gStart')) || 0;
      if (!nm) { toast('Give it a name'); return; } if (!(t > 0)) { toast('How much does it cost?'); return; }
      g.name = nm; g.target = Math.round(t); g.emoji = e.emoji; g.color = e.color; g.kind = e.kind; g.due = /^\d{4}-\d{2}$/.test(val('gDue')) ? val('gDue') : '';
      if (e.isNew) { g.id = 'g' + Date.now().toString(36); g.created = Date.now(); g.saved = 0; g.log = []; if (st > 0) { g.saved = Math.round(st); g.log.push({ ts: Date.now(), amt: g.saved, start: 1 }); } goals().push(g); }
      save(); hap(1); goalSheet(g); if (ui.layer === 'goals') goalsLayer(); else renderA();
    },
    goalDel: function () {
      if (!ui.gArm) { ui.gArm = true; toast('Tap Delete again to confirm'); setTimeout(function () { ui.gArm = false; }, 4000); return; }
      ui.gArm = false; state.goals.splice(state.goals.indexOf(ui.gEdit.g), 1); save(); closeSheet(); hap(2); toast('Goal deleted'); if (ui.layer === 'goals') goalsLayer(); else renderA();
    },
    gAdd: function (v) { goalDeposit(ui.goal, +v); if (ui.layer === 'goals') setTimeout(function () { var st = document.getElementById('full').scrollTop; goalsLayer(); document.getElementById('full').scrollTop = st; }, 1200); else setTimeout(renderA, 1200); },
    gAddAmt: function () { var v = parseFloat(val('gAmt')); if (!(v > 0)) { toast('Type an amount'); return; } document.getElementById('gAmt').value = ''; ACT.gAdd(v); },
    gTake: function () { var v = parseFloat(val('gAmt')); if (!(v > 0)) { toast('Type the amount to take out above'); var e = document.getElementById('gAmt'); if (e) e.focus(); else sheet('<div class="hd"><b>Take money out</b><button class="x" data-act="close">' + XI + '</button></div><input type="number" id="gAmt" inputmode="numeric" placeholder="Amount"><button class="btn danger" style="margin-top:12px" data-act="gTake">Take out</button>', 'goalTake'); return; } goalDeposit(ui.goal, -v); setTimeout(function () { goalSheet(ui.goal); if (ui.layer === 'goals') goalsLayer(); else renderA(); }, 500); },
    stash: function (v) { var a = v.split('|'), g = goals().filter(function (x) { return x.id === a[0]; })[0]; if (!g) return; state.stashDay = iso(Date.now()); goalSheet(g); setTimeout(function () { goalDeposit(g, +a[1], 'stash'); setTimeout(renderA, 1300); }, 350); },
    stashNo: function () { state.stashDay = iso(Date.now()); save(); renderA(); }, goArch: function () { closeSheet(); archiveLayer(); },
    viz: function (k) { if (ui.tab !== 'month') { ui.viz = k; ACT.tab('month'); return; } ui.viz = k; hap(0); keep(); var vb = document.querySelector('.vbody'); if (vb) animIn(vb); },
    fan: function () {
      ui.fan = !ui.fan; hap(0); var w = document.querySelector('.wallet'); if (!w) return;
      w.classList.toggle('fan', ui.fan); var cs = w.querySelectorAll('.wc'), i;
      for (i = 0; i < cs.length; i++) cs[i].setAttribute('data-act', ui.fan ? 'balOpen' : 'fan');
      w.querySelector('.fanb').textContent = ui.fan ? 'Tuck in' : 'See all ' + cs.length;
    },
    autoCsv: function () { state.autoCsv = state.autoCsv === false; save(); settingsSheet(); },
    catOpen: function (k) { var c = catOf(k); if (c) { ui.catRet = 'cats'; catSheet(c, false); } },
    catNew: function () { ui.catRet = 'cats'; catSheet({ k: '', e: 'tag', n: '', c: SW[(state.cats.length * 5) % SW.length], custom: true }, true); },
    newCat: function () {
      if (ui.sheet === 'edit') { ui.draftVals = { amt: val('eAmt'), who: val('eWho'), note: val('eNote'), acct: ui.draft.acct }; ui.catRet = 'edit'; } else if (ui.layer === 'sort') ui.catRet = 'sort'; else ui.catRet = '';
      catSheet({ k: '', e: 'tag', n: '', c: SW[(state.cats.length * 5) % SW.length], custom: true }, true);
      setTimeout(function () { var e = document.getElementById('cName'); if (e) e.focus(); }, 250);
    },
    cEmo: function (e) { ui.cat.e = e; document.getElementById('cPrev').innerHTML = I(e); var b = document.querySelectorAll('#cEmo button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === e ? 'on' : ''; hap(0); },
    cCol: function (x) { ui.cat.col = x; document.getElementById('cPrev').style.setProperty('--cc', mc(x)); var b = document.querySelectorAll('#cCol button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === x ? 'on' : ''; hap(0); },
    catClose: function () { closeSheet(); ACT.catBack(null); },
    catBack: function (nk) {
      var r = ui.catRet; ui.catRet = '';
      if (r === 'edit') { var dv = ui.draftVals || {}; editSheet(ui.draft.t, ui.draft.isNew); document.getElementById('eAmt').value = dv.amt || ''; document.getElementById('eWho').value = dv.who || ''; document.getElementById('eNote').value = dv.note || ''; if (dv.acct && document.getElementById('eAcct')) ACT.eAcct(dv.acct); if (nk) ACT.eB(nk); }
      else if (r === 'sort') { if (nk) ACT.sortB(nk); }
      else if (r === 'cats') catsLayer();
    },
    catSave: function () {
      var c = ui.cat.c, nm = clean(val('cName')).slice(0, 24), cap = parseFloat(val('cCap'));
      if (!nm) { toast('Give it a name'); return; }
      if (state.cats.some(function (x) { return x !== c && x.n.toLowerCase() === nm.toLowerCase(); })) { toast('You already have one called that'); return; }
      c.n = nm; c.e = toIcon(ui.cat.e); c.c = ui.cat.col; c.cap = cap > 0 ? cap : 0;
      if (ui.cat.isNew) { c.k = 'u' + Date.now().toString(36); c.custom = true; state.cats.push(c); }
      buildCats(); save(); closeSheet(); toast(ui.cat.isNew ? c.n + ' added' : 'Saved'); hap(1);
      ACT.catBack(ui.cat.isNew ? c.k : null);
    },
    catHide: function () { var c = ui.cat.c; if (!c.hide && ORDER.length <= 2) { toast('Keep at least two in the picker'); return; } c.hide = !c.hide; buildCats(); save(); closeSheet(); toast(c.hide ? 'Hidden. Past spends keep it' : 'Back in the picker'); ACT.catBack(null); },
    catDel: function () {
      if (!ui.catArm) { ui.catArm = true; toast('Tap Delete again to confirm'); setTimeout(function () { ui.catArm = false; }, 4000); return; }
      ui.catArm = false; var c = ui.cat.c; state.cats.splice(state.cats.indexOf(c), 1);
      state.txns.forEach(function (t) { if (t.b === c.k) t.b = 'other'; }); Object.keys(state.rules).forEach(function (r) { if (state.rules[r] === c.k) delete state.rules[r]; });
      buildCats(); save(); closeSheet(); hap(2); toast('Deleted'); ACT.catBack(null);
    },
    catUp: function (k) { var i = state.cats.indexOf(catOf(k)); if (i > 0) { var x = state.cats.splice(i, 1)[0]; state.cats.splice(i - 1, 0, x); buildCats(); save(); hap(0); var st = document.getElementById('full').scrollTop; catsLayer(); document.getElementById('full').scrollTop = st; } },
    catDown: function (k) { var i = state.cats.indexOf(catOf(k)); if (i >= 0 && i < state.cats.length - 1) { var x = state.cats.splice(i, 1)[0]; state.cats.splice(i + 1, 0, x); buildCats(); save(); hap(0); var st = document.getElementById('full').scrollTop; catsLayer(); document.getElementById('full').scrollTop = st; } },
    archOpen: function (mk) { closeSheet(); archMonth(mk); },
    archBack: function () { ui.catSnap = null; archiveLayer(); },
    archCsv: function () { var e = ui.arch; var ok = A.saveToDownloads('Slate-' + e.month + '-archive.csv', 'text/csv', csv(e.txns)); toast(ok ? 'Saved to Downloads' : 'Could not save the file'); },
    archImg: function () { var ok = false; try { ok = A.shareImage('Slate-' + ui.arch.month + '-' + Date.now() + '.png', wrapImage(ui.arch.w)); } catch (x) { } if (!ok) toast('Could not make the picture'); },
    archDel: function () {
      if (!ui.archArm) { ui.archArm = true; toast('Tap again to delete ' + mname(ui.arch.month) + ' for good'); setTimeout(function () { ui.archArm = false; }, 4000); return; }
      ui.archArm = false; state.archive.splice(state.archive.indexOf(ui.arch), 1); save(); hap(2); ACT.archBack(); toast('Deleted');
    },
    keepAsk: function () { sheet('<div class="hd"><b>Keep months for</b><button class="x" data-act="close">' + XI + '</button></div><div class="card" style="padding:4px 16px">' + [[6, '6 months'], [12, '1 year'], [24, '2 years'], [0, 'Forever']].map(function (o) { return '<div class="kv" data-act="keepSet" data-v="' + o[0] + '"><b>' + o[1] + '</b>' + ((state.keepMonths || 0) === o[0] ? I('check') : '') + '</div>'; }).join('') + '</div><p class="mute small" style="margin:4px">Each month takes very little space. Older months beyond this are removed when a new month is archived.</p>', 'keep'); },
    keepSet: function (v) { state.keepMonths = +v; save(); closeSheet(); archiveLayer(); },
    backup: function () { var ok = false; try { ok = A.saveToDownloads('Slate-backup-' + iso(Date.now()) + '.json', 'application/json', JSON.stringify({ app: 'slate', kind: 'backup', at: Date.now(), state: state })); } catch (x) { } toast(ok ? 'Backup saved to Downloads' : 'Could not save the backup'); if (ok) hap(1); },
    importGo: function () {
      var list = ui.importList; if (!list) return; ui.importList = null;
      if (state.onboarded && A.hasSmsPermission()) scan(false);       // read the latest SMS first so more entries match
      var r = importRows(list); save(); closeSheet(); if (ui.layer) closeFull(); renderA(); hap(1);
      toast(r.matched + ' matched · ' + r.added + ' added' + (r.past ? ' · ' + r.past + ' to the Archive' : '') + (r.cats.length ? ' · ' + r.cats.length + ' new categor' + (r.cats.length === 1 ? 'y' : 'ies') : ''));
    },
    importStart: function () { closeSheet(); try { A.pickBackup(); } catch (x) { toast('Importing needs the latest Slate'); } },
    restoreGo: function () {
      var o = ui.restoreData; if (!o) return; ACT.backup(); ui.restoreData = null;
      for (var k in o) state[k] = o[k]; load2(); rollover(); save(); closeSheet(); closeFull(); applyLook(); renderA(); hap(1); toast('Restored');
    },
    menu: menuSheet,
    go: function (v) { closeSheet(); ACT.tab(v); },
    goSort: function () { closeSheet(); ACT.sort(); }, goFixed: function () { closeSheet(); fixedLayer(); }, goIou: function () { closeSheet(); iouLayer(); }, goSettings: function () { settingsSheet(); },
    sortOne: function () { ACT.sort(); },
    railDay: function (v) { if (+v > new Date().getDate()) return; ui.selBar = +v; ui.tab = 'month'; renderA(); var b = document.querySelector('.dcard'); if (b) b.scrollIntoView({ block: 'center' }); },
    fixed: fixedLayer, iou: iouLayer, bals: balsLayer,
    balOpen: balSheet,
    balHint: function (v) { var e = document.getElementById('balVal'); e.value = Math.round(+v); e.setAttribute('data-exact', v); },
    balSave: function () { var v = parseFloat(document.getElementById('balVal').value); if (isNaN(v)) { toast('Type the amount'); return; } var hb = ui.balHint && ui.balHint.v === v;   // the bank's own figure: count everything after that SMS
      var was = balOf(ui.bal), a0 = state.accts[ui.bal];
      a0.base = hb ? { v: +document.getElementById('balVal').getAttribute('data-exact') || v, ts: ui.balHint.ts } : { v: v, ts: Date.now() }; save(); closeSheet(); balsLayer();
      // the figure Slate expected and the one typed differ: money moved that no message reported
      var diff = was ? Math.round((was.v - a0.base.v) * 100) / 100 : 0, out = a0.type === 'card' ? diff < 0 : diff > 0;
      if (was && Math.abs(diff) >= 1 && !hb) { ui.balGap = { acct: ui.bal, amt: Math.abs(diff), dir: out ? 'out' : 'in', ts: a0.base.ts - 1, expected: was.v };
        sheet('<div class="hd"><b>' + inr(Math.abs(diff)) + ' ' + (out ? 'went out' : 'came in') + ' unrecorded</b><button class="x" data-act="close" aria-label="Close">' + XI + '</button></div><p class="mute" style="margin:0 0 16px">Slate expected ' + inr(was.v) + ' ' + (a0.type === 'card' ? 'owed on' : 'in') + ' ' + esc(ui.bal) + '. The difference ' + (out ? 'left' : 'reached') + ' it without a message, often a small UPI payment your bank stopped texting about.</p>' +
          '<button class="btn pri" data-act="balGapAdd">Add it as ' + (out ? 'a spend' : 'money in') + '</button><button class="btn" data-act="close">Just correct the balance</button>', 'balGap'); }
      else toast('Saved. Slate takes it from here'); },
    balGapAdd: function () { var g = ui.balGap; if (!g) return; ui.balGap = null; closeSheet(); addGapTxn(g.acct, g.amt, g.dir, g.ts, 'Balance check'); },
    gapAdd: function (key) { var g = gaps().filter(function (x) { return x.key === key; })[0]; if (g) addGapTxn(g.acct, g.amt, g.dir, g.to - 1000, 'Between ' + when(g.from) + ' and ' + when(g.to)); },
    gapNo: function (key) { (state.gapOk = state.gapOk || {})[key] = 1; save(); renderA(); toast('Left as it is'); },
    notifAsk: function () { closeSheet(); if (notifOn()) { try { A.openNotifAccess(); } catch (e) { } return; } notifSheet(); },
    notifGo: function () { closeSheet(); state.notifAsked = Date.now(); save(); try { A.openNotifAccess(); } catch (e) { toast('Needs the latest Slate'); } },
    notifLater: function () { state.notifSnooze = Date.now(); save(); closeSheet(); renderA(); },
    mergeAsk: function () {
      var from = ui.bal, ty = state.accts[from].type;
      sheet('<div class="hd"><b>Merge ' + esc(from) + '</b><button class="x" data-act="close">' + XI + '</button></div><p class="mute" style="margin:0 0 10px">Banks sometimes quote your debit card digits in one message and your account digits in another. Pick the one this really belongs to. Its transactions move there, now and in future.</p><div class="card" style="padding:4px 16px">' +
        Object.keys(state.accts).filter(function (k) { return k !== from && state.accts[k].type === ty; }).map(function (k) { return '<div class="kv" data-act="mergeInto" data-v="' + esc(k) + '"><b>' + esc(k) + '</b>' + CHEV + '</div>'; }).join('') + '</div>', 'merge');
    },
    mergeInto: function (to) {
      var from = ui.bal; if (!state.accts[to] || !state.accts[from]) return;
      state.alias[from] = to; Object.keys(state.alias).forEach(function (k) { if (state.alias[k] === from) state.alias[k] = to; });
      state.txns.forEach(function (t) { if (t.acct === from) t.acct = to; });
      delete state.accts[from]; save(); closeSheet(); balsLayer(); toast('Merged into ' + to);
    },
    acctRemoveAsk: function () {
      var k = ui.bal, n = state.txns.filter(function (t) { return t.acct === k; }).length;
      sheet('<div class="hd"><b>Remove ' + esc(k) + '</b><button class="x" data-act="close">' + XI + '</button></div>' +
        '<div class="card" style="padding:4px 16px"><div class="kv" data-act="acctRemove" data-v="gone"><span><b>It is not mine</b><br><span class="mute small">Removes it' + (n ? ' and its ' + n + ' transaction' + (n === 1 ? '' : 's') : '') + '. Future messages about it are ignored, with no notifications.</span></span>' + CHEV + '</div>' +
        '<div class="kv" data-act="acctRemove" data-v="hide"><span><b>It is mine, just hide it</b><br><span class="mute small">Off the Balances screen. Its spends still count.</span></span>' + CHEV + '</div></div>' +
        '<p class="mute small" style="margin:4px 4px 0">You can bring it back from the bottom of Balances.</p>', 'acctRm');
    },
    acctRemove: function (mode) {
      var k = ui.bal; if (!state.accts[k]) return;
      var o = state.acctOff[k] = { mode: mode, type: state.accts[k].type, base: state.accts[k].base, ids: [] };
      if (mode === 'gone') state.txns = state.txns.filter(function (t) { if (t.acct !== k) return true; if (/^s/.test(t.id)) { state.deleted[t.id] = 1; o.ids.push(t.id); } return false; });
      delete state.accts[k]; save(); closeSheet(); hap(2); balsLayer(); toast(mode === 'gone' ? 'Removed. Its messages will be ignored' : 'Hidden from Balances');
    },
    acctBack: function (k) {
      var o = state.acctOff[k]; if (!o) return; delete state.acctOff[k];
      state.accts[k] = { type: o.type || 'bank', base: o.base || null };
      if (o.mode === 'gone') { (o.ids || []).forEach(function (id) { delete state.deleted[id]; }); scan(true); }     // only the messages this removal hid are read again
      save(); balsLayer(); toast(k + ' is back');
    },
    balStop: function () { state.accts[ui.bal].base = null; save(); closeSheet(); balsLayer(); },
    acctAdd: function () {
      ui.newType = 'bank';
      sheet('<div class="hd"><b>Add an account</b><button class="x" data-act="close">' + XI + '</button></div><div class="seg2" id="aType"><button data-act="aType" data-v="bank" class="on">Bank account</button><button data-act="aType" data-v="card">Credit card</button></div>' +
        '<label class="f">Name</label><input type="text" id="aName" placeholder="e.g. HDFC Savings"><p class="mute small" style="margin:10px 2px 0">Accounts your bank texts you about appear here on their own. Add one by hand only if it never shows up.</p><div style="margin-top:14px"><button class="btn pri" data-act="acctSave">Add</button></div>', 'acct');
    },
    aType: function (v) { ui.newType = v; var b = document.querySelectorAll('#aType button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === v ? 'on' : ''; },
    acctSave: function () { var nm = document.getElementById('aName').value.trim(); if (!nm) { toast('Give it a name'); return; } if (state.accts[nm]) { toast('That name is already there'); return; } state.accts[nm] = { type: ui.newType, base: null }; save(); closeSheet(); balsLayer(); },
    eAcct: function (k) { ui.draft.acct = k; document.getElementById('eAcct').innerHTML = acctChips(k); },
    fxAdd: function () { fxSheet({ id: 'f' + Date.now(), name: '', amt: 0, day: 0, keys: [], paid: '' }, true); },
    fxOpen: function (id) { var f = state.fixed.filter(function (x) { return x.id === id; })[0]; if (f) fxSheet(f, false); },
    fxSave: function () {
      var f = ui.fx.f, nm = document.getElementById('fName').value.trim(), amt = parseFloat(document.getElementById('fAmt').value), dy = parseInt(document.getElementById('fDay').value, 10);
      if (!nm) { toast('Give it a name'); return; } if (!(amt > 0)) { toast('Enter the amount'); return; }
      f.name = nm; f.amt = amt; f.day = dy >= 1 && dy <= 31 ? dy : 0; if (ui.fx.isNew) state.fixed.push(f);
      save(); closeSheet(); fixedLayer(); toast('Saved');
    },
    fxToggle: function () { var f = ui.fx.f; f.paid = f.paid === state.month ? '' : state.month; save(); fxSheet(f, false); fixedLayer(); hap(0); },
    fxLink: function (id) { var f = ui.fx.f, t = find(id); if (!t) return; var k = P.merchantKey(t.who); if (!k) return; f.keys = (f.keys || []).concat([k]); if (!state.rules[k]) { state.rules[k] = 'bills'; state.txns.forEach(function (x) { if (!x.edited && P.merchantKey(x.who) === k && x.b === '?') x.b = 'bills'; }); } save(); closeSheet(); fixedLayer(); toast('Linked. It will tick itself from now on'); },
    fxDel: function () { state.fixed.splice(state.fixed.indexOf(ui.fx.f), 1); save(); closeSheet(); fixedLayer(); toast('Deleted'); },
    txFixed: function () { var t = ui.draft.t, k = P.merchantKey(t.who); closeSheet(); var f = { id: 'f' + Date.now(), name: t.who || 'Fixed payment', amt: t.amt, day: new Date(t.ts).getDate(), keys: k ? [k] : [], paid: k ? '' : state.month }; state.fixed.push(f); if (k && !state.rules[k]) state.rules[k] = 'bills'; if (t.b === '?') { t.b = 'bills'; t.edited = true; } save(); renderA(); fixedLayer(); toast('Added to fixed payments'); },
    iouAdd: function () { iouSheet({ id: 'i' + Date.now(), dir: 'lent', who: '', amt: 0, note: '', ts: Date.now(), done: false }, true); },
    iouOpen: function (id) { var x = state.iou.filter(function (y) { return y.id === id; })[0]; if (x) iouSheet(x, false); },
    iDir: function (v) { ui.io.dir = v; var b = document.querySelectorAll('#iDir button'); for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-v') === v ? 'on' : ''; },
    iouSave: function () {
      var x = ui.io.x, amt = parseFloat(document.getElementById('iAmt').value), who = document.getElementById('iWho').value.trim();
      if (!(amt > 0)) { toast('Enter the amount'); return; } if (!who) { toast('Who was it?'); return; }
      x.amt = amt; x.who = who; x.note = document.getElementById('iNote').value.trim(); x.dir = ui.io.dir; if (ui.io.isNew) state.iou.unshift(x);
      save(); closeSheet(); iouLayer(); toast('Saved');
    },
    iouDone: function () { var x = ui.io.x; x.done = !x.done; x.doneTs = Date.now(); save(); closeSheet(); iouLayer(); toast(x.done ? 'Settled' : 'Reopened'); if (x.done) hap(1); },
    iouDel: function () { state.iou.splice(state.iou.indexOf(ui.io.x), 1); save(); closeSheet(); iouLayer(); toast('Deleted'); },
    iouNudge: function () { var x = ui.io.x, d = new Date(x.ts); A.shareText('Hi ' + x.who.split(' ')[0] + ', hope you are doing well! Just a gentle reminder about the ' + inr(x.amt) + ' from ' + d.getDate() + ' ' + MON[d.getMonth()] + (x.note ? ' (' + x.note + ')' : '') + '. Whenever it is convenient. Thank you!'); },
    txLent: function () { var t = ui.draft.t; closeSheet(); t.b = 'moved'; t.edited = true; state.iou.unshift({ id: 'i' + Date.now(), dir: 'lent', who: t.who || '', amt: t.amt, note: '', ts: t.ts, done: false }); save(); renderA(); iouLayer(); toast('Tracked as lent. Not counted as a spend'); },
    txBorrowed: function () { var t = ui.draft.t; closeSheet(); t.b = 'moved'; t.edited = true; state.iou.unshift({ id: 'i' + Date.now(), dir: 'borrowed', who: t.who || '', amt: t.amt, note: '', ts: t.ts, done: false }); save(); renderA(); iouLayer(); toast('Tracked as borrowed'); },
    fb: function (k) { ui.fb = ui.fb === k ? '' : k; keep(); },
    bar: function (v) { ui.selBar = ui.selBar === +v ? -1 : +v; keep(); },
    wrap: function () { var w = summary(); w.live = true; showWrap(w, true); },
    wrapTxt: function () { A.shareText(wrapText(ui.wrapData)); },
    wrapImg: function () { var ok = false; try { ok = A.shareImage('Slate-' + ui.wrapData.month + '-' + Date.now() + '.png', wrapImage(ui.wrapData)); } catch (e) { } if (!ok) toast('Could not make the picture'); },
    export: function () { if (!state.txns.length) { toast('Nothing to export yet'); return; } var ok = A.saveToDownloads('Slate-' + state.month + '-' + iso(Date.now()) + '.csv', 'text/csv', csv(state.txns)); toast(ok ? 'Saved to Downloads' : 'Could not save the file'); },
    rescan: function () { closeSheet(); scan(true); toast('Up to date'); },
    wipe: function () {
      if (!ui.armed) { ui.armed = true; toast('Tap again to clear this month'); setTimeout(function () { ui.armed = false; }, 4000); return; }
      ui.armed = false; var had = state.txns.length;
      if (had && state.autoCsv !== false) A.saveToDownloads('Slate-' + state.month + '-' + iso(Date.now()) + '.csv', 'text/csv', csv(state.txns));
      if (had) archiveNow(new Date().getDate());
      foldBalances(Date.now()); state.txns.forEach(function (t) { if (/^[sn]/.test(t.id)) state.deleted[t.id] = 1; }); state.txns = []; save(); closeSheet(); renderA(); toast(had ? 'Fresh start. The old entries are in your Archive' : 'Fresh start');
    }
  };
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== document.body && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
    if (!el || el === document.body || !el.getAttribute) return;
    var a = el.getAttribute('data-act'), f = ACT[a];
    if (ui.dock && a !== 'dock' && !/^dk/.test(a)) { ui.dock = false; nav(); }
    if (f) f(el.getAttribute('data-v'));
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') { ui.q = e.target.value; document.getElementById('list').innerHTML = listHtml(); }
    else if (e.target.id === 'aq' && ui.arch) { document.getElementById('alist').innerHTML = listHtml(ui.arch.txns, e.target.value, true); }
    else if (e.target.id === 'cEmoIn' && e.target.value.trim()) { document.getElementById('cPrev').textContent = clean(e.target.value); }
  });

  window.onNative = function (what, val) {
    if (what === 'perm') { ui.perm = !!val; ui.denied = !val; if (val) { scan(false); if (!state.budget) budgetSheet(true); } else render(); }
    else if (what === 'restore') { if (val == null) return; if (!val) { toast('Could not open that file'); return; } importFile(val); }
    else if (what === 'backupFile') {
      var o = null; try { o = JSON.parse(val); } catch (x) { }
      if (!o || o.app !== 'slate' || !o.state || !Array.isArray(o.state.txns)) { toast('That is not a Slate backup file'); return; }
      ui.restoreData = o.state; var d = new Date(o.at || Date.now()), ar = (o.state.archive || []).length;
      sheet('<div class="hd"><b>Restore this backup?</b><button class="x" data-act="close">' + XI + '</button></div><div class="card"><b>Saved ' + d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() + '</b><div class="mute small" style="margin-top:4px">' + o.state.txns.length + ' entries for ' + (o.state.month ? mlong(o.state.month) : 'its month') + ' · ' + ar + ' archived month' + (ar === 1 ? '' : 's') + ' · ' + ((o.state.cats || []).length || 'default') + ' categories</div></div>' +
        '<p class="mute small" style="margin:0 2px 12px">This replaces what is in Slate now. Your current data is backed up to Downloads first, just in case.</p><button class="btn pri" data-act="restoreGo">Restore</button><button class="btn" data-act="close">Cancel</button>', 'restore');
    }
    else if (what === 'notifyPerm') { if (ui.sheet === 'settings') settingsSheet(); }
    else if (what === 'openSms') { if (A.hasSmsPermission()) scan(false); var b0 = norm(val), ot = null; state.txns.forEach(function (t) { if (!ot && rawIs(t, b0)) ot = t; }); if (ot) { closeFull(); editSheet(ot, false); } }
    else if (what === 'resume') { if (ui.layer) return; rollover(); if (state.onboarded && A.hasSmsPermission()) { ui.anim = true; var n = scan(false); if (n) toast(n + ' new'); } if (ui.showWrap && state.wrap) { ui.showWrap = false; showWrap(state.wrap, false); } }
  };
  window.handleBack = function () {
    if (ui.dock) { ui.dock = false; nav(); return true; }
    if (ui.sheet === 'cat') { ACT.catClose(); return true; }
    if (ui.sheet) { closeSheet(); return true; }
    if (ui.layer === 'archMonth') { ACT.archBack(); return true; }
    if (ui.layer) { ACT.closeFull(); return true; }
    if (ui.tab !== 'today') { ACT.tab('today'); return true; }
    return false;
  };

  load(); rollover(); applyLook();
  ui.perm = A.hasSmsPermission();
  render();
  if (state.onboarded && ui.perm) { if (state.pv !== PARSER_V) { state.pv = PARSER_V; scan(true); } else scan(false); }   // a parser fix re-reads this month's messages once
  if (ui.showWrap && state.wrap) { ui.showWrap = false; showWrap(state.wrap, false); }
})();
