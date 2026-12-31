'use strict';
{
const C = window.CONFIG, $ = q => document.querySelector(q), HOOGTE = ['lid', 'docent', 'beheerder', 'eigenaar'];

// ---------- Woorden, kleuren en functies van de club ----------
const WOORD = { club: { club: 'clubs', studio: "studio's", school: 'scholen', vereniging: 'verenigingen' }, les: { les: 'lessen', training: 'trainingen', sessie: 'sessies' }, lid: { lid: 'leden', klant: 'klanten', deelnemer: 'deelnemers', leerling: 'leerlingen' }, docent: { docent: 'docenten', trainer: 'trainers', instructeur: 'instructeurs', coach: 'coaches', leraar: 'leraren' } };
const woord = (w, c = club) => c?.woorden?.[w] || w, meer = (w, c = club) => WOORD[w][woord(w, c)], Groot = t => t[0].toUpperCase() + t.slice(1), rolnaam = (r, c = club) => r === 'lid' || r === 'docent' ? woord(r, c) : r;
const aan = f => ['tegoed', 'gezinsabo'].includes(f) ? club?.functies?.[f] === true : club?.functies?.[f] !== false;   // die twee zet een eigenaar zelf aan
const EIGEN = { kleur: '#0a4a57', steun: '#ffd166' }, INKT = '#000000';
const helder = k => { const [r, g, b] = [1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
const contrast = (a, b) => { const [x, y] = [helder(a), helder(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };
const tekstOp = k => contrast('#ffffff', k) >= 4.5 ? '#ffffff' : INKT;
// Tekst krijgt vanzelf wit of donker, zodat elke gekozen kleur leesbaar blijft
function verf(el, c) { const k = c?.kleur || EIGEN.kleur, s = c?.steun || EIGEN.steun; for (const [n, v] of Object.entries({ hoofd: k, ophoofd: tekstOp(k), steun: s, opsteun: tekstOp(s), hoofdtekst: contrast(k, '#ffffff') >= 4.5 ? k : INKT })) el.style.setProperty('--' + n, v); return el }
const kleed = c => { verf(document.documentElement, c); $('meta[name=theme-color]').content = c?.kleur || EIGEN.kleur };
const logo = c => c?.logo && h('span.logo' + (contrast(c.logo_kleur, c.kleur) >= 2.5 ? '' : helder(c.logo_kleur) > .4 ? '.donker' : '.licht'), {}, h('img', { src: c.logo, alt: '' }));
// Alle tekst gaat als tekst het scherm in, nooit als HTML. Zo kan een naam nooit code worden.
const h = (tag, at = {}, ...kids) => {
  const [t, ...kl] = tag.split('.'), e = document.createElement(t); if (kl.length) e.className = kl.join(' ');
  for (const [k, v] of Object.entries(at || {})) if (v === false || v == null) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e;
};
const mag = (rol, min) => HOOGTE.indexOf(rol) >= HOOGTE.indexOf(min);
const datum = d => new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const tijd = d => new Date(d).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const bewaar = { lees: k => { try { return localStorage.getItem(k) } catch { return null } }, zet: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} } };
// Lestijden zijn altijd Nederlandse tijd, ook als je telefoon in een ander land staat
const NLT = (d, o) => new Date(d).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam', ...o }), klok = d => NLT(d, { hour: '2-digit', minute: '2-digit' }), dagtekst = d => NLT(d, { weekday: 'long', day: 'numeric', month: 'long' }), wanneer = d => dagtekst(d) + ' om ' + klok(d);
const iso = (d = Date.now()) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }), plus = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }, maandag = s => plus(s, -((new Date(s + 'T12:00:00Z').getUTCDay() + 6) % 7));
const WEEK = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'], euro = c => c == null ? '' : (c / 100).toLocaleString('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 }), voorbij = d => new Date(d) <= new Date();
let tt; const toast = m => { const q = $('#toast'); q.textContent = m; try { q.hidePopover(); q.showPopover() } catch {} clearTimeout(tt); tt = setTimeout(() => { try { q.hidePopover() } catch {} }, 5000) };
const venster = (...k) => { const d = $('#dlg'); d.replaceChildren(h('div.st', {}, ...k)); if (!d.open) d.showModal(); }, dicht = () => $('#dlg').open && $('#dlg').close();

if (/VUL-IN/.test(C.url + C.sleutel)) { $('#app').replaceChildren(h('div.mid', {}, h('h1', {}, 'Nog niet ingesteld'), h('p', {}, 'Vul in config.js het adres en de publishable key van je Supabase-project in.'))); return_(); }
function return_() { throw new Error('config.js is nog niet ingevuld') }

const sb = window.supabase.createClient(C.url, C.sleutel, { auth: { flowType: 'pkce' } });
const NL = [[/invalid login/i, 'Dit e-mailadres en wachtwoord horen niet bij elkaar.'], [/not confirmed/i, 'Bevestig eerst je e-mailadres via de mail die je hebt gekregen.'], [/already registered/i, 'Er is al een account met dit adres. Log in.'], [/password.*(at least|short|weak|characters)|weak/i, 'Kies een sterker wachtwoord van minimaal 10 tekens.'], [/different from the old/i, 'Kies een ander wachtwoord dan je oude.'], [/rate limit|too many|security purposes/i, 'Te veel pogingen. Wacht even en probeer het opnieuw.'], [/not authorized|sending/i, 'De mail kon niet worden verstuurd. Neem contact op met de beheerder.'], [/fetch|network/i, 'Geen verbinding. Controleer je internet.'], [/JWT|expired/i, 'Je bent uitgelogd. Log opnieuw in.']];
const vertaal = e => { if (e.code === 'P0001') return e.message; const m = NL.find(([r]) => r.test(e.message || '')); if (m) return m[1]; console.error(e); return 'Er ging iets mis. Probeer het opnieuw.' };
const ok = r => { if (r.error) throw r.error; return r.data };
const roep = async (f, a) => ok(await sb.rpc(f, a));
const alles = async q => { const uit = []; for (let i = 0; ; i += 1000) { const d = ok(await q().range(i, i + 999)); uit.push(...d); if (d.length < 1000) return uit } };
// Een knop of formulier dat bezig is, kan niet nog een keer worden ingedrukt
const doe = f => async ev => { ev?.preventDefault?.(); const k = ev?.submitter || ev?.currentTarget; if (k?.disabled) return; if (k && 'disabled' in k) k.disabled = true; try { await f(ev) } catch (e) { toast(vertaal(e)) } finally { if (k && 'disabled' in k) k.disabled = false } };
const veld = (label, at) => h('label', {}, label, h('input', at));
const tekstvak = (label, id, tekst) => h('label', {}, label, h('textarea', { id, rows: 5, maxLength: 2000, value: tekst || '' }));
const knop = (t, f, kl = 'o') => h('button.k' + (kl ? '.' + kl : ''), { type: 'button', onclick: doe(f) }, t);
const zeker = (titel, tekst, ja, f) => venster(h('h2', {}, titel), h('p', {}, tekst), h('div.rij', {}, knop(ja, async () => { await f(); dicht() }, ''), knop('Sluiten', dicht)));

let ik = null, clubs = [], club = null, platform = false, blad = 'start', plek = 'kies', code = null, nieuwWw = false, authTab = 'in', viaInlog = false; // viaInlog: de uitnodiging stond al op het inlogscherm, dus het account is bewust gekozen
const leesCode = () => { const m = /^#uitnodiging=([0-9a-f]{64})$/.exec(location.hash); if (m) { viaInlog = false; bewaar.zet('uitnodiging', m[1]); history.replaceState(null, '', location.pathname) } code = bewaar.lees('uitnodiging') };

// ---------- Inloggen ----------
const NS = 'http://www.w3.org/2000/svg';
function weekbeeld() { // een weekrooster als poster
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 560 420'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); s.setAttribute('aria-hidden', 'true');
  const r = (x, y, w, H, f, o = 1) => { const e = document.createElementNS(NS, 'rect'); for (const [k, v] of Object.entries({ x, y, width: w, height: H, rx: 14, fill: f, opacity: o })) e.setAttribute(k, v); s.append(e) };
  for (let d = 0; d < 7; d++) r(d * 84 - 12, -20, 72, 480, '#ffffff', .06);
  [[0, 60, 76, '#ffd166'], [0, 250, 54, '#7fd1c7'], [1, 130, 54, '#f38b6b'], [1, 300, 96, '#ffd166'], [2, 40, 54, '#7fd1c7'], [2, 200, 76, '#ffffff'], [3, 110, 96, '#ffd166'], [3, 330, 54, '#f38b6b'], [4, 60, 54, '#ffffff'], [4, 230, 76, '#7fd1c7'], [5, 30, 120, '#f38b6b'], [6, 170, 76, '#ffd166'], [6, 310, 54, '#7fd1c7']].forEach(([d, y, H, f]) => r(d * 84 - 12, y, 72, H, f));
  return s;
}
const gezien = {}; // eenmaal opgehaald, zodat het formulier niet opnieuw wordt getekend terwijl iemand typt
async function toonInlog() {
  let u = null; if (code) { u = gezien[code]; if (!u) { try { u = gezien[code] = await roep('bekijk_uitnodiging', { code }) } catch {} if (ik) return } if (!u) { bewaar.zet('uitnodiging', null); code = null; toast('Deze uitnodiging is niet meer geldig. Vraag de club om een nieuwe.') } else if (authTab === 'in' && !toonInlog.gezien) { authTab = 'nieuw'; toonInlog.gezien = 1 } }
  viaInlog = !!u;
  kleed(u);
  const ga = t => () => { authTab = t; toonInlog() };
  const mail = () => veld('E-mailadres', { type: 'email', id: 'email', autocomplete: 'email', required: true, maxLength: 120 });
  const F = {
    in: () => h('form', { onsubmit: doe(async () => { ok(await sb.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#ww').value })) }) }, mail(), veld('Wachtwoord', { type: 'password', id: 'ww', autocomplete: 'current-password', required: true }), h('button.k', {}, 'Log in'), h('button.lnk', { type: 'button', onclick: ga('weg') }, 'Wachtwoord vergeten')),
    nieuw: () => h('form', { onsubmit: doe(async () => { const d = ok(await sb.auth.signUp({ email: $('#email').value.trim(), password: $('#ww').value, options: { data: { naam: $('#naam').value.trim() }, emailRedirectTo: location.origin + location.pathname } })); if (!d.session) { authTab = 'in'; await toonInlog(); venster(h('h2', {}, 'Kijk in je mail'), h('p', {}, 'Klik op de link in de mail om je account te bevestigen en log daarna in. Geen mail? Dan had je misschien al een account met dit adres.'), knop('Sluiten', dicht)) } }) }, veld('Je naam', { id: 'naam', autocomplete: 'name', required: true, maxLength: 80 }), mail(), veld('Wachtwoord, minimaal 10 tekens', { type: 'password', id: 'ww', autocomplete: 'new-password', required: true, minLength: 10 }), h('p.klein', {}, 'Is de les voor je kind? Maak dan een account op je eigen naam. Je kind voeg je daarna toe.'), h('button.k', {}, 'Maak account')),
    weg: () => h('form', { onsubmit: doe(async () => { ok(await sb.auth.resetPasswordForEmail($('#email').value.trim(), { redirectTo: location.origin + location.pathname })); toast('Als dit adres bekend is, krijg je een mail met een link.') }) }, h('p', {}, 'Je krijgt een mail met een link om een nieuw wachtwoord te kiezen. Open die op dit apparaat.'), mail(), h('button.k', {}, 'Stuur de mail')) };
  const t = (k, x) => h('button', { type: 'button', onclick: ga(k), 'aria-current': authTab === k ? 'page' : null }, x);
  $('#app').replaceChildren(h('div.in', {}, u?.logo ? h('div.beeld.eigen', {}, logo(u), h('h1', {}, u.club)) : h('div.beeld', {}, weekbeeld(), h('h1', {}, u ? u.club : 'Je lessen, je club, op één plek')), h('main', {}, u && h('p.uitn', {}, `${u.club} nodigt je uit als ${rolnaam(u.rol, u)}. ${u.voor_email ? 'Gebruik het e-mailadres waarop je bent uitgenodigd.' : 'Log in of maak een account.'}`), h('div.keus', {}, t('in', 'Inloggen'), t('nieuw', 'Account maken')), F[authTab]())));
}
function toonNieuwWw() {
  kleed(null);
  $('#app').replaceChildren(h('div.mid', {}, h('h1', {}, 'Kies een nieuw wachtwoord'), h('form', { onsubmit: doe(async () => { ok(await sb.auth.updateUser({ password: $('#ww').value })); nieuwWw = false; toast('Je wachtwoord is gewijzigd.'); await laad() }) }, veld('Nieuw wachtwoord, minimaal 10 tekens', { type: 'password', id: 'ww', autocomplete: 'new-password', required: true, minLength: 10 }), h('button.k', {}, 'Bewaar'))));
}

// Al ingelogd en een uitnodiging geopend: eerst vragen of dit het juiste account is
async function vraagAccount() {
  const u = await roep('bekijk_uitnodiging', { code });
  if (!u) { bewaar.zet('uitnodiging', null); code = null; toast('Deze uitnodiging is niet meer geldig. Vraag de club om een nieuwe.'); return false }
  const p = ok(await sb.from('profielen').select('naam,email').eq('id', (await sb.auth.getSession()).data.session.user.id).single());
  dicht(); kleed(u);
  $('#app').replaceChildren(h('div.mid', {}, h('h1', {}, u.club + ' nodigt je uit'), h('p', {}, `Je wordt ${rolnaam(u.rol, u)} met het account waarmee je nu bent ingelogd:`), h('div.vak', {}, h('b', {}, p.naam), h('br'), p.email),
    h('div.rij', {}, knop('Ja, dit ben ik', async () => { viaInlog = true; await laad() }, ''), knop('Ander account gebruiken', async () => { authTab = 'in'; toonInlog.gezien = 1; await uitloggen() }), knop('Niet nu', async () => { bewaar.zet('uitnodiging', null); code = null; await laad() }))));
  return true;
}

// ---------- Laden ----------
async function laad() {
  if (nieuwWw) return toonNieuwWw();
  const u = (await sb.auth.getSession()).data.session?.user; if (!u) { ik = club = null; clubs = []; return toonInlog() }
  let nieuweClub = null;
  if (code && !viaInlog && await vraagAccount()) return;
  if (code) { viaInlog = false; try { nieuweClub = await roep('accepteer_uitnodiging', { code }) } catch (e) { toast(vertaal(e)) } bewaar.zet('uitnodiging', null); code = null }
  const [p, l, b, z] = await Promise.all([sb.from('profielen').select('id,naam,email,telefoon').eq('id', u.id).single(), sb.from('lidmaatschappen').select('id,rol,club:clubs(*)').eq('account_id', u.id).eq('status', 'actief'), sb.from('platform_beheerders').select('account_id'), sb.from('sessiesoorten').select('club_id').eq('actief', true)]);
  ik = ok(p); platform = ok(b).length > 0; clubs = ok(l).filter(x => x.club).map(x => ({ ...x.club, rol: x.rol, lid: x.id, sessies: (z.data || []).some(q => q.club_id === x.club.id) })).sort((x, y) => x.naam.localeCompare(y.naam, 'nl'));
  const zoek = nieuweClub || club?.id || bewaar.lees('club:' + ik.id); club = clubs.find(c => c.id === zoek) || null;
  if (nieuweClub) { plek = 'club'; blad = 'start'; toast('Welkom bij ' + club?.naam + '.') }
  else if (plek === 'kies' && !laad.eerder) { if (club) plek = 'club'; else if (clubs.length === 1 && !platform) { club = clubs[0]; plek = 'club' } }
  laad.eerder = 1; if (plek === 'club' && !club) plek = 'kies'; await teken();
}
const naarClub = c => { club = c; plek = 'club'; blad = 'start'; bewaar.zet('club:' + ik.id, c.id); return teken() };
const uitloggen = async () => { await sb.auth.signOut({ scope: 'local' }); ik = club = null; clubs = []; plek = 'kies'; laad.eerder = 0 };

// ---------- Schermen ----------
let beurt = 0;
async function teken() {
  const n = ++beurt, hier = plek === 'club' ? club : null, top = (t, ...k) => h('header.top', {}, logo(hier), h('b', {}, t), ...k), acc = h('button', { type: 'button', onclick: () => { plek = 'account'; teken() } }, 'Account'), wissel = h('button', { type: 'button', onclick: () => { plek = 'kies'; teken() } }, clubs.length + platform > 1 ? 'Wissel' : 'Mijn clubs');
  let s;
  if (plek === 'club') {
    // vijfde veld: niet in het menu, wel te openen, met het menupunt waar het bij hoort
    const B = [['start', 'Start', 'lid', start], ['rooster', 'Rooster', 'lid', rooster], aan('prive') && (club.sessies || mag(club.rol, 'docent')) && ['prive', 'Privé', 'lid', prive], aan('gezin') && ['gezin', 'Gezin', 'lid', gezin, mag(club.rol, 'beheerder') && 'start'], ['leden', Groot(meer('lid')), 'beheerder', leden], ['uitnodigen', 'Uitnodigen', 'beheerder', uitnodigen, 'leden'], ['reeksen', 'Vast', 'beheerder', reeksen, 'rooster'], aan('tegoed') && ['open', 'Nog te betalen', 'beheerder', open, 'leden'], ['beheer', 'Beheer', 'eigenaar', beheer]].filter(b => b && mag(club.rol, b[2])), nu = B.find(b => b[0] === blad) || B[0];
    s = h('div.scherm', {}, top(club.naam, (clubs.length > 1 || platform) && wissel, acc), h('nav.nav', { 'aria-label': 'Onderdelen' }, B.filter(b => !b[4]).map(b => h('button', { type: 'button', 'aria-current': b[0] === (nu[4] || nu[0]) ? 'page' : null, onclick: () => { blad = b[0]; teken() } }, b[1]))), h('main.blad', {}, ...await nu[3]()));
  } else s = h('div', {}, top(C.naam, plek !== 'kies' && wissel, plek !== 'account' && acc), h('main.mid', {}, ...await ({ kies, account, platform: platformblad })[plek]()));
  if (n === beurt) { const zelfde = teken.plek === plek + blad, y = scrollY; teken.plek = plek + blad; kleed(hier); $('#app').replaceChildren(s); scrollTo(0, zelfde ? y : 0) }
}
async function kies() {
  return [h('h1', {}, 'Hoi ' + ik.naam.split(' ')[0]), clubs.length || platform ? h('div.clubs', {}, clubs.map(c => verf(h('button', { type: 'button', onclick: () => naarClub(c) }, logo(c), h('b', {}, c.naam), h('span', {}, c.status === 'actief' ? Groot(rolnaam(c.rol, c)) : 'Gepauzeerd')), c)), platform && h('button.pl', { type: 'button', onclick: () => { plek = 'platform'; teken() } }, 'Platformbeheer')) : h('p', {}, 'Je hoort nog niet bij een club. Open de uitnodiging die je van je club hebt gekregen, of scan de QR-code in de club.')];
}
async function start() {
  const [A, G] = await Promise.all([roep('mijn_agenda', { club: club.id }), aan('tegoed') ? roep('tegoed_van', { club: club.id }) : []]);
  const L = [...A.lessen.map(x => ({ ...x, soort: 'les' })), ...A.sessies.map(x => ({ ...x, soort: 'sessie' }))].sort((x, y) => new Date(x.start) - new Date(y.start));
  return [h('h1', {}, 'Welkom bij ' + club.naam), club.status !== 'actief' && h('p.vak.let', {}, `Deze ${woord('club')} staat op pauze. Alleen de eigenaar kan alles nu zien.`),
    A.meldingen.length > 0 && h('section.vak.let.st', {}, h('ul.berichten', {}, A.meldingen.slice(0, 8).map(m => h('li', {}, m.tekst))), knop('Gelezen', async () => { await roep('lees_meldingen', { club: club.id, tot_en_met: A.meldingen[0].id }); await teken() })),
    h('section.st', {}, h('h2', {}, 'Dit heb je geboekt'), L.length ? h('ul.lijst', {}, L.map(x => h('li', {}, h('div', {}, h('b', {}, x.les || x.naam), Groot(wanneer(x.start)), x.zelf === false && ', voor ' + x.naam, x.soort === 'sessie' && ', met ' + x.docent),
      x.open && h('span.rol', {}, 'Nog te betalen'),
      x.status === 'wachtlijst' && h('span.rol', {}, x.vrij ? 'Er is een plek vrij' : `Wachtlijst, plek ${x.rij}`),
      x.status === 'wachtlijst' && x.vrij > 0 && knop('Boek', async () => { try { await roep('boek', { les: x.les_id, wie: [x.deelnemer] }); toast('Geboekt.') } finally { await teken() } }, ''),
      knop(x.status === 'wachtlijst' ? 'Van de wachtlijst af' : 'Zeg af', () => zegAf(x)))))
      : h('p', {}, `Je hebt nog geen ${woord('les')} geboekt.`), knop('Bekijk het rooster', () => { blad = 'rooster'; return teken() }, L.length ? 'o' : '')),
    aan('tegoed') && h('section.st', {}, h('h2', {}, 'Mijn tegoed'), G.length ? h('ul.lijst', {}, G.map(t => h('li', {}, h('div', {}, h('b', {}, t.naam), tegoedTekst(t)), t.betaald === 'open' && h('span.rol', {}, 'Nog te betalen')))) : h('p', {}, 'Je hebt nu geen kaart of abonnement.'), knop('Bekijk de prijzen', prijzen)),
    aan('gezin') && mag(club.rol, 'beheerder') && h('div.rij', {}, knop('Mijn gezin', () => { blad = 'gezin'; return teken() })), h('p.klein', {}, `Je rol bij deze ${woord('club')}: ${rolnaam(club.rol)}.`)];
}
const mensen = async () => ok(await sb.from('club_deelnemers').select('deelnemer:deelnemers!inner(id,naam,zelf,account_id)').eq('club_id', club.id).eq('deelnemers.account_id', ik.id)).map(x => x.deelnemer).filter(x => x.zelf || aan('gezin')).sort((x, y) => y.zelf - x.zelf || x.naam.localeCompare(y.naam, 'nl'));

// ---------- Foto's ----------
const beelden = new Map(); let halen = null;   // een keer ophalen, daarna uit het geheugen
function beeld(id) {
  if (!beelden.has(id)) { let klaar; const p = new Promise(g => klaar = g); beelden.set(id, p); (halen ||= (setTimeout(async () => { const R = halen; halen = null; const { data } = await sb.from('plaatjes').select('id,data').in('id', [...R.keys()]); for (const [i, g] of R) { const d = data?.find(x => x.id === i)?.data; if (!d) beelden.delete(i); g(d) } }), new Map())).set(id, klaar) }
  return beelden.get(id);
}
const plaat = (id, kl = '') => { const i = h('img.plaat' + kl, { alt: '' }); beeld(id).then(d => { if (d) i.src = d; else i.hidden = true }); return i };
async function leesFoto(f) {
  const fout = m => { throw Object.assign(new Error(m), { code: 'P0001' }) }; if (f.size > 3e7) fout('Deze foto is te groot. Kies er een tot 30 MB.');
  const url = await new Promise((g, n) => { const r = new FileReader(); r.onload = () => g(r.result); r.onerror = n; r.readAsDataURL(f) }), i = new Image(); i.src = url; try { await i.decode() } catch { fout('Deze foto kan niet worden gelezen. Gebruik een JPG of PNG.') }
  for (const [max, q] of [[1000, .82], [900, .72], [700, .65], [480, .6]]) { const s = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q); if (d.length <= 3e5) return d }
  fout('Deze foto is te groot. Kies een andere.');
}
// Kiezen uit eerder gebruikte foto's of een nieuwe toevoegen. leeg: tekst voor geen eigen foto
async function fotoKeus(nu, leeg = 'Geen foto') {
  let F = ok(await sb.from('plaatjes').select('id').eq('club_id', club.id).order('op', { ascending: false })).map(x => x.id), zeker = 0;
  const el = h('fieldset.fotos', {}, h('legend', {}, 'Foto')), inp = h('input', { type: 'file', 'aria-label': 'Nieuwe foto', accept: 'image/jpeg,image/png,image/webp', onchange: async e => { const f = e.target.files[0]; if (!f) return; try { const d = await leesFoto(f), id = await roep('bewaar_plaatje', { club: club.id, data: d }); beelden.set(id, Promise.resolve(d)); F.unshift(id); nu = id; toon() } catch (er) { toast(vertaal(er)) } e.target.value = '' } }), rij = h('div.fotorij'), wis = knop('', async () => { if (!zeker) { zeker = 1; wis.textContent = 'Zeker weten? Hij verdwijnt overal'; return } await roep('verwijder_plaatje', { plaatje: nu }); F = F.filter(x => x !== nu); nu = null; toon() });
  const kies = id => () => { nu = id; toon() }, toon = () => { zeker = 0; wis.textContent = 'Verwijder deze foto'; wis.hidden = !nu; rij.replaceChildren(h('button.geen', { type: 'button', 'aria-pressed': String(!nu), onclick: kies(null) }, leeg), ...F.map((id, i) => h('button', { type: 'button', 'aria-label': 'Foto ' + (i + 1), 'aria-pressed': String(nu === id), onclick: kies(id) }, plaat(id)))) };
  el.append(rij, inp, h('p.klein', {}, 'Staan er mensen herkenbaar op? Gebruik de foto dan alleen met hun toestemming.'), wis); toon(); return { el, waarde: () => nu };
}

// ---------- Rooster ----------
// x: een boeking of een sessie van mij
function zegAf(x) {
  const wacht = x.status === 'wachtlijst', laat = !wacht && voorbij(x.gratis_tot), wat = x.les || x.naam;
  zeker(wacht ? 'Van de wachtlijst af?' : `${wat} afzeggen?`, wacht ? 'Je krijgt dan geen plek meer als er iemand afzegt.' : laat ? `Kosteloos afzeggen kon tot ${wanneer(x.gratis_tot)}. Je zegt nu af, maar de ${x.soort === 'sessie' ? 'sessie' : woord('les')} telt wel mee.` : `${Groot(wanneer(x.start))}. Je zegt op tijd af, dus dit is kosteloos.${aan('tegoed') && x.soort !== 'sessie' && !x.open ? ' Je tegoed krijg je terug.' : ''}`, wacht ? 'Haal me eraf' : laat ? 'Zeg toch af' : 'Zeg af',
    async () => { try { x.soort === 'sessie' ? await roep('zeg_sessie_af', { afspraak: x.id, laat_ok: laat }) : await roep('zeg_af', { boeking: x.id, laat_ok: laat }); toast(wacht ? 'Je staat niet meer op de wachtlijst.' : 'Afgezegd.') } finally { await teken() } });
}
let week = null;   // leeg: nog niet geopend, dan de eerste week waar iets te doen is
const datumKort = d => datum(d + 'T12:00:00Z'), lessenTekst = n => n + ' ' + (n === 1 ? woord('les') : meer('les'));
const tegoedTekst = t => (t.soort === 'abonnement' ? `${lessenTekst(t.per_week)} per week${t.gezin ? ', voor het hele gezin' : ''}` : t.soort === 'inhaal' ? 'Voor een ' + woord('les') + ' die niet doorging' : t.over === t.lessen ? lessenTekst(t.over) : `Nog ${t.over} van ${lessenTekst(t.lessen)}`) + (t.voor ? ', voor ' + t.voor : '') + (t.van > iso() ? ', vanaf ' + datumKort(t.van) : '') + (t.tot ? ', geldig tot en met ' + datumKort(t.tot) : '');
const dekTekst = (d, id) => { const t = d.wie[id]; return !t ? 'Geen tegoed' + (d.mag_open ? ', je betaalt later' : '') : t.soort === 'abonnement' ? 'Valt onder je abonnement' : t.soort === 'inhaal' ? 'Gaat van je inhaalles af' : `Gaat van ${t.naam} af, daar staan er nog ${t.over} op` };
const geldigTekst = p => p.soort === 'abonnement' ? `${lessenTekst(p.per_week)} per week${p.gezin ? ' voor het hele gezin samen' : ''}` : `${lessenTekst(p.lessen)}, ${p.geldig} ${p.eenheid === 'week' ? (p.geldig === 1 ? 'week' : 'weken') : (p.geldig === 1 ? 'maand' : 'maanden')} geldig`;
const producten = async () => ok(await sb.from('producten').select('*').eq('club_id', club.id).order('soort', { ascending: false }).order('prijs_cent'));
async function prijzen() {
  const P = (await producten()).filter(p => p.actief);
  venster(h('h2', {}, 'Prijzen'), P.length ? h('ul.lijst', {}, P.map(p => h('li', {}, h('div', {}, h('b', {}, p.naam), geldigTekst(p), p.omschrijving && h('span.regels.klein', {}, p.omschrijving)), h('b', {}, euro(p.prijs_cent) + (p.soort === 'abonnement' ? ' per maand' : ''))))) : h('p', {}, 'Er staan nog geen prijzen in de app.'), P.length > 0 && h('p', {}, `Wil je een kaart of abonnement? Vraag het aan bij ${club.naam}. Betalen in de app kan nog niet.`), knop('Sluiten', dicht));
}

// ---------- Tegoed beheren ----------
const HOE = { contant: 'Contant betaald', overgemaakt: 'Overgemaakt', gratis: 'Gratis', open: 'Nog te betalen' }, hoeKeus = (nu = 'contant', K = HOE) => h('label', {}, 'Betaling', h('select', { id: 'th' }, Object.entries(K).map(([v, t]) => h('option', { value: v, selected: v === nu }, t))));
async function tegoedVenster(a, naam) {
  const G = await roep('tegoed_van', { club: club.id, account: a });
  const wijzig = t => venster(h('h2', {}, t.naam), h('p.klein', {}, `Van ${naam}. ${tegoedTekst(t)}.`), h('form', { onsubmit: doe(async () => { await roep('wijzig_tegoed', { tegoed: t.id, over: t.soort === 'abonnement' ? null : +$('#to').value, tot: $('#tt').value || null, betaald: $('#th').value }); toast('Bewaard.'); await teken(); await tegoedVenster(a, naam) }) }, t.soort !== 'abonnement' && veld(`Aantal ${meer('les')} over`, { id: 'to', type: 'number', inputMode: 'numeric', required: true, min: 0, max: 500, value: t.over }),
    veld(t.soort === 'abonnement' ? 'Laatste dag (leeg: loopt door)' : 'Geldig tot en met', { id: 'tt', type: 'date', required: t.soort !== 'abonnement', min: t.van, value: t.tot || '' }), hoeKeus(t.betaald), t.soort === 'abonnement' && h('p.klein', {}, `Al geboekte ${meer('les')} na de laatste dag gaan van een kaart af als die er is. Anders komen ze bij Nog te betalen.`), h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Terug', () => tegoedVenster(a, naam)))));
  venster(h('h2', {}, `Tegoed van ${naam}`), G.length ? h('ul.lijst', {}, G.map(t => h('li', {}, h('div', {}, h('b', {}, t.naam), tegoedTekst(t)), t.betaald === 'open' && h('span.rol', {}, 'Nog te betalen'), knop('Wijzig', () => wijzig(t))))) : h('p', {}, 'Er is geen lopend tegoed.'), h('div.rij', {}, knop('Tegoed geven', () => geefVenster(a, naam), ''), knop('Sluiten', dicht)));
}
async function geefVenster(a, naam) {
  const [P, D] = await Promise.all([producten().then(p => p.filter(x => x.actief)), sb.from('club_deelnemers').select('deelnemer:deelnemers!inner(id,naam,zelf,account_id)').eq('club_id', club.id).eq('deelnemers.account_id', a).then(ok)]);
  const mens = D.map(x => x.deelnemer).sort((x, y) => y.zelf - x.zelf), keus = h('select', { id: 'tp', onchange: () => zet() }, P.map(p => h('option', { value: p.id }, `${p.naam}, ${euro(p.prijs_cent)}`)), h('option', { value: '' }, 'Los tegoed')), wie = h('label', {}, 'Voor wie', h('select', { id: 'tw' }, mens.map(m => h('option', { value: m.id }, m.naam)))),
    le = veld('x', { id: 'tl', type: 'number', inputMode: 'numeric', min: 1, max: 500 }), tot = veld('x', { id: 'tt', type: 'date', min: iso() });
  const zet = () => { const p = P.find(x => x.id === keus.value), abo = p?.soort === 'abonnement'; wie.hidden = !abo || p.gezin; le.hidden = tot.hidden = abo; le.firstChild.data = `Aantal ${meer('les')}` + (p ? ` (leeg: ${p.lessen})` : ''); tot.firstChild.data = 'Geldig tot en met' + (p ? ' (leeg: vanzelf)' : ''); le.lastChild.required = tot.lastChild.required = !p };
  venster(h('h2', {}, `Tegoed geven aan ${naam}`), h('form', { onsubmit: doe(async () => { const p = P.find(x => x.id === keus.value), abo = p?.soort === 'abonnement'; await roep('geef_tegoed', { club: club.id, account: a, product: p?.id ?? null, deelnemer: abo && !p.gezin ? $('#tw').value : null, betaald: $('#th').value, van: $('#tv').value, lessen: abo || !$('#tl').value ? null : +$('#tl').value, tot: abo ? null : $('#tt').value || null }); toast('Tegoed gegeven.'); await teken(); await tegoedVenster(a, naam) }) },
    h('label', {}, 'Wat', keus), wie, h('div.twee', {}, le, tot), veld('Begint op', { id: 'tv', type: 'date', required: true, value: iso(), min: plus(iso(), -366), max: plus(iso(), 366) }), hoeKeus(), h('p.klein', {}, 'Zet je een lopende kaart over? Vul dan het aantal in dat nog over is en de echte einddatum.'), h('div.rij', {}, h('button.k', {}, 'Geef tegoed'), knop('Terug', () => tegoedVenster(a, naam)))));
  zet();
}
const rekenAf = (id, tekst, klaar = dicht) => venster(h('h2', {}, `${Groot(woord('les'))} afrekenen`), h('p', {}, tekst), h('form', { onsubmit: doe(async () => { await roep('reken_af', { boeking: id, hoe: $('#th').value }); toast('Afgerekend.'); await teken(); await klaar() }) }, hoeKeus('tegoed', { tegoed: 'Van kaart of abonnement af', contant: 'Contant betaald', overgemaakt: 'Overgemaakt', gratis: 'Kwijtschelden' }), h('div.rij', {}, h('button.k', {}, 'Reken af'), knop('Terug', klaar))));
async function open() {
  const O = await roep('nog_te_betalen', { club: club.id });
  return [h('h1', {}, 'Nog te betalen'), h('div.rij', {}, knop(`Terug naar ${meer('lid')}`, () => { blad = 'leden'; return teken() })),
    !O.lessen.length && !O.tegoeden.length && h('p', {}, 'Er staat niets open.'),
    O.lessen.length > 0 && h('section.st', {}, h('h2', {}, `${Groot(meer('les'))} zonder tegoed`), h('ul.lijst', {}, O.lessen.map(x => h('li', {}, h('div', {}, h('b', {}, x.lid + (x.wie && x.wie !== x.lid ? `, voor ${x.wie}` : '')), `${x.les}, ${wanneer(x.start)}`), x.laat && h('span.rol', {}, 'Laat afgezegd'), knop('Geef tegoed', () => tegoedVenster(x.account, x.lid)), knop('Reken af', () => rekenAf(x.id, `${x.lid}, ${x.les} op ${wanneer(x.start)}.`), ''))))),
    O.tegoeden.length > 0 && h('section.st', {}, h('h2', {}, 'Kaarten en abonnementen'), h('ul.lijst', {}, O.tegoeden.map(x => h('li', {}, h('div', {}, h('b', {}, x.lid), `${x.naam}, sinds ${datumKort(x.van)}`), h('b', {}, euro(x.prijs_cent)), ...['contant', 'overgemaakt'].map(v => knop(Groot(v), async () => { await roep('wijzig_tegoed', { tegoed: x.id, over: x.over, tot: x.tot, betaald: v }); toast('Betaald.'); await teken() }))))))];
}
async function rooster() {
  const nu = maandag(iso()), team = mag(club.rol, 'docent'), beh = mag(club.rol, 'beheerder'), eind = maandag(plus(iso(), 7 * (club.vooruit_weken + (team ? 4 : 0))));
  const eerste = !week; if (!week || (!team && week < nu)) week = nu;
  let [L, mijn] = await Promise.all([roep('rooster', { club: club.id, van: week, dagen: 7 }), mensen()]);
  if (eerste && !L.some(l => !voorbij(l.start))) { const V = await roep('rooster', { club: club.id, van: plus(nu, 7), dagen: 7 }); if (V.length) { L = V; week = plus(nu, 7) } }
  const zondag = plus(week, 6), D = d => NLT(d + 'T12:00:00Z', { day: 'numeric', month: 'long' }), ga = w => () => { week = w; return teken() };
  const dagen = [...new Set(L.map(l => iso(l.start)))], gekozen = bewaar.lees('weergave'), soort = ['lijst', 'blokken', 'week'].includes(gekozen) ? gekozen : L.some(l => l.plaatje) ? 'blokken' : 'lijst';
  const pijl = (t, w, aan) => { const k = knop(t, ga(w)); k.disabled = !aan; return k };
  return [h('h1', {}, 'Rooster'), beh && h('div.rij', {}, knop(`${Groot(woord('les'))} toevoegen`, nieuweLes, ''), knop(`Vaste ${meer('les')}`, () => { blad = 'reeksen'; return teken() })),
    h('div.week', {}, pijl('Vorige', plus(week, -7), team || week > nu), h('h2', {}, `${D(week)} tot en met ${D(zondag)}`), pijl('Volgende', plus(week, 7), week < eind)),
    L.length ? h('div.keus.breed.weergave', { role: 'group', 'aria-label': 'Weergave' }, [['lijst', 'Lijst'], ['blokken', 'Blokken'], ['week', 'Week']].map(([k, t]) => h('button', { type: 'button', 'aria-current': k === soort ? 'true' : null, onclick: () => { bewaar.zet('weergave', k); teken() } }, t))) : null,
    ...(!L.length ? [h('p', {}, `Er zijn deze week geen ${meer('les')}${team ? '' : ' die je kunt boeken'}.`)] : { lijst: alsLijst, blokken: alsBlokken, week: alsWeek }[soort](L, mijn, dagen))].filter(Boolean);
}
const metWie = l => [l.docent && 'Met ' + l.docent, l.duur + ' minuten'].filter(Boolean).join(', ');
function stand(l) {   // hoe staat deze les ervoor, voor mij
  const er = l.mijn.filter(m => m.status === 'geboekt'), wa = l.mijn.filter(m => m.status === 'wachtlijst'), af = l.status === 'afgelast', weg = voorbij(l.start), wie = m => m.map(x => x.zelf ? 'jij' : x.naam).join(' en ');
  return { af, weg, van: er.length || wa.length, tekst: af ? 'Gaat niet door' + (l.reden ? ': ' + l.reden : '') : er.length ? h('span.rol.eigenaar', {}, `Geboekt voor ${wie(er)}`) : wa.length ? h('span.rol', {}, l.vrij ? 'Er is een plek vrij' : `Wachtlijst, plek ${wa[0].rij}`) : weg ? '' : l.vrij ? (l.vrij === 1 ? 'Nog 1 plek' : l.vrij + ' plekken vrij') : 'Vol' };
}
const boekKnop = (l, mijn, s) => !s.af && !s.weg && knop(s.van ? 'Bekijk' : l.vrij ? 'Boek' : 'Wachtlijst', () => lesVenster(l, mijn), s.van ? 'o' : '');
const teamKnoppen = (l, s) => l.beheer && !s.af && h('div.team', {}, knop(`Deelnemers (${l.geboekt}${l.wacht ? ' + ' + l.wacht : ''})`, () => lijst(l)), mag(club.rol, 'beheerder') && !s.weg && knop('Aanpassen', () => pasAan(l)), !s.weg && knop('Annuleren', () => annuleer(l), 'rood'));
const alsLijst = (L, mijn, dagen) => dagen.map(d => h('section.dag', {}, h('h3', {}, Groot(dagtekst(d + 'T12:00:00Z')), d === iso() && ', vandaag'), h('ul.lijst', {}, L.filter(l => iso(l.start) === d).map(l => { const s = stand(l);
  return h('li.les' + (s.af || s.weg ? '.weg' : ''), {}, h('time', {}, klok(l.start)), l.plaatje && plaat(l.plaatje, '.mini'), h('div', {}, h(s.af ? 's' : 'b', {}, l.naam), metWie(l)), h('span.stand', {}, s.tekst), boekKnop(l, mijn, s), teamKnoppen(l, s)) }))));
const alsBlokken = (L, mijn) => [h('ul.blokken', {}, L.map(l => { const s = stand(l);
  return h('li' + (s.af || s.weg ? '.weg' : ''), {}, l.plaatje ? plaat(l.plaatje) : h('div.plaat.kaal', { 'aria-hidden': 'true' }, logo(club) || l.naam[0]), h('div.st', {}, h('p.klein', {}, `${Groot(dagtekst(l.start))}, ${klok(l.start)}`), h('h3', {}, s.af ? h('s', {}, l.naam) : l.naam), h('p', {}, metWie(l)), h('div.onder', {}, h('span', {}, s.tekst), boekKnop(l, mijn, s)), teamKnoppen(l, s))) }))];
let dagKeus = null;
function alsWeek(L, mijn, dagen) {
  const D = Array.from({ length: 7 }, (_, i) => plus(week, i)), smal = matchMedia('(max-width:760px)').matches;
  if (smal) { if (!D.includes(dagKeus)) dagKeus = D.includes(iso()) && dagen.includes(iso()) ? iso() : dagen.find(d => d >= iso()) || dagen[0];
    return [h('div.dagen', { role: 'group', 'aria-label': 'Kies een dag' }, D.map((d, i) => h('button', { type: 'button', 'aria-current': d === dagKeus ? 'true' : null, 'aria-label': dagtekst(d + 'T12:00:00Z'), onclick: () => { dagKeus = d; teken() } }, h('small', {}, WEEK[i].slice(0, 2)), h('b', {}, String(+d.slice(8))), h('i' + (dagen.includes(d) ? '.er' : ''))))), ...(dagen.includes(dagKeus) ? alsLijst(L, mijn, [dagKeus]) : [h('p', {}, `Op ${dagtekst(dagKeus + 'T12:00:00Z')} zijn er geen ${meer('les')}.`)])] }
  return [h('div.weekraster', {}, D.map((d, i) => h('section' + (d === iso() ? '.nu' : ''), { 'aria-label': dagtekst(d + 'T12:00:00Z') }, h('h3', {}, h('small', {}, Groot(WEEK[i])), String(+d.slice(8))), L.filter(l => iso(l.start) === d).map(l => { const s = stand(l);
    return h('button.wl' + (s.van && !s.af ? '.mijn' : '') + (s.af || s.weg ? '.weg' : ''), { type: 'button', onclick: doe(() => lesVenster(l, mijn)) }, l.plaatje && plaat(l.plaatje), h('b', {}, klok(l.start)), h(s.af ? 's' : 'span', {}, l.naam), h('small', {}, s.af ? 'Gaat niet door' : s.weg ? '' : s.van ? (l.mijn.some(m => m.status === 'geboekt') ? 'Geboekt' : 'Wachtlijst') : l.vrij ? l.vrij + ' vrij' : 'Vol')) }))))];
}
const annuleer = l => venster(h('h2', {}, `${l.naam} annuleren?`), h('p', {}, `${Groot(wanneer(l.start))}. ${l.vast ? `Alleen deze ene ${woord('les')} gaat niet door. ` : ''}Iedereen op de lijst krijgt bericht in de app${aan('tegoed') ? ' en krijgt het tegoed terug' : ''}. Dit kun je niet terugdraaien.`), h('form', { onsubmit: doe(async () => { await roep('gelast_af', { les: l.id, reden: $('#rd').value }); dicht(); toast('Geannuleerd.'); await teken() }) }, veld('Reden (niet verplicht)', { id: 'rd', maxLength: 200 }), h('div.rij', {}, h('button.k.rood', {}, `${Groot(woord('les'))} annuleren`), knop('Sluiten', dicht))));
async function lesVenster(l, mijn) {
  const st = stand(l), kop = [l.plaatje && plaat(l.plaatje), h('h2', {}, l.naam), h('p', {}, Groot(wanneer(l.start)), h('br'), metWie(l)), l.omschrijving && h('p.regels', {}, l.omschrijving)];
  if (st.af || st.weg) return venster(...kop, st.af && h('p', {}, st.tekst), teamKnoppen(l, st), knop('Sluiten', dicht));
  const dek = aan('tegoed') ? await roep('mijn_dekking', { les: l.id }) : null;
  const vrije = mijn.filter(m => !l.mijn.some(x => x.deelnemer === m.id && (x.status === 'geboekt' || !l.vrij))), vol = !l.vrij;
  const vak = vrije.map(m => h('label.v', {}, h('input', { type: 'checkbox', value: m.id, checked: vrije.length === 1 || (m.zelf && !l.mijn.length) }), dek ? h('span', {}, m.zelf ? 'Ikzelf' : m.naam, h('small', {}, dekTekst(dek, m.id))) : m.zelf ? 'Ikzelf' : m.naam)), leeg = dek && !dek.mag_open && vrije.length > 0 && !vrije.some(m => dek.wie[m.id]);
  venster(...kop,
    l.mijn.length > 0 && h('ul.lijst', {}, l.mijn.map(m => h('li', {}, h('div', {}, h('b', {}, m.zelf ? 'Jij' : m.naam), m.status === 'geboekt' ? 'Geboekt' : `Wachtlijst, plek ${m.rij}`), knop(m.status === 'geboekt' ? 'Zeg af' : 'Van de lijst af', () => zegAf({ ...m, les: l.naam, start: l.start }))))),
    leeg && h('div.st', {}, h('p', {}, dek.week_vol ? `Je abonnement is die week al gebruikt en je hebt geen ander tegoed.` : `Je hebt geen tegoed voor deze ${woord('les')}.`), knop('Bekijk de prijzen', prijzen)),
    vrije.length > 0 && !leeg && h('form', { onsubmit: doe(async () => {
      const wie = vak.map(v => v.querySelector('input')).filter(i => i.checked).map(i => i.value); if (!wie.length) return toast('Kies wie er meedoet.');
      try { await roep('boek', { les: l.id, wie, wachtlijst: vol }); dicht(); toast(vol ? 'Je staat op de wachtlijst.' : 'Geboekt.') } catch (e) { if (/volgeraakt|weer een plek|bestaat niet|gaat niet door|begonnen/.test(e.message)) dicht(); throw e } finally { await teken() }
    }) }, vrije.length > 1 || l.mijn.length ? h('fieldset', {}, h('legend', {}, 'Wie doet er mee?'), vak) : h('div', {}, h('div', { hidden: true }, vak), dek && h('p', {}, dekTekst(dek, vrije[0].id) + '.')),
      h('p', {}, vol ? `Deze ${woord('les')} is vol. Komt er een plek vrij, dan schuift de eerste op de wachtlijst vanzelf door. Vanaf ${club.afzeg_uren} uur voor de ${woord('les')} krijgt iedereen op de wachtlijst bericht en heeft wie het eerst boekt de plek.` : voorbij(l.gratis_tot) ? 'Let op: kosteloos afzeggen kan niet meer.' : `Kosteloos afzeggen kan tot ${wanneer(l.gratis_tot)}.`),
      h('button.k', {}, vol ? 'Zet op de wachtlijst' : 'Boek')), teamKnoppen(l, st), knop('Sluiten', dicht));
}
const teamlijst = async () => ok(await sb.from('lidmaatschappen').select('id,rol,p:profielen(naam)').eq('club_id', club.id).eq('status', 'actief').in('rol', ['docent', 'beheerder', 'eigenaar'])).sort((x, y) => x.p.naam.localeCompare(y.p.naam, 'nl'));
const docentKeus = (T, nu, leeg = 'Niemand') => h('label', {}, Groot(woord('docent')), h('select', { id: 'ld-doc' }, leeg && h('option', { value: '' }, leeg), T.map(t => h('option', { value: t.id, selected: t.id === nu }, t.p.naam))));
const plekVeld = nu => veld(`Plekken (leeg: ${club.plekken})`, { id: 'ld-pl', type: 'number', inputMode: 'numeric', min: 1, max: 500, value: nu ?? '' }), getal = id => $(id).value ? +$(id).value : null;
async function lijst(l) {
  const beh = mag(club.rol, 'beheerder'), N = await roep('les_lijst', { les: l.id }), kan = iso(l.start) <= iso(), weg = voorbij(l.start), er = N.filter(x => x.status === 'geboekt'), opnieuw = async () => { await teken(); await lijst(l) };
  const rij = x => h('li', {}, h('div', {}, h('b', {}, x.naam), x.kind && 'Kind'), x.status === 'wachtlijst' && h('span.rol', {}, 'Wachtlijst'), x.status === 'laat' && h('span.rol', {}, 'Laat afgezegd'), x.open && knop('Nog te betalen', () => rekenAf(x.id, `${x.naam}, ${l.naam} op ${wanneer(l.start)}.`, () => lijst(l))),
    x.status === 'geboekt' && kan && h('label.v', {}, h('input', { type: 'checkbox', checked: x.aanwezig === true, onchange: async e => { const el = e.target; el.disabled = true; try { await roep('zet_aanwezig', { boeking: x.id, aanwezig: el.checked }) } catch (er) { el.checked = !el.checked; toast(vertaal(er)) } el.disabled = false } }), 'Aanwezig'),
    beh && !weg && x.status !== 'laat' && knop('Haal weg', () => zeker(`${x.naam} van de lijst halen?`, 'Dit is kosteloos. De persoon krijgt bericht in de app.', 'Haal weg', async () => { await roep('zeg_af', { boeking: x.id }); await teken() })));
  venster(h('h2', {}, l.naam), h('p', {}, `${Groot(wanneer(l.start))}. ${er.length} van ${l.plekken} plekken bezet.`), N.length ? h('ul.lijst', {}, N.map(rij)) : h('p.klein', {}, 'Er staat nog niemand op de lijst.'),
    !weg && h('div.rij', {}, beh && knop(`${Groot(woord('lid'))} toevoegen`, async () => {
      const D = (await alles(() => sb.from('club_deelnemers').select('deelnemer_id,d:deelnemers!inner(naam)').eq('club_id', club.id).order('deelnemer_id'))).sort((x, y) => x.d.naam.localeCompare(y.d.naam, 'nl'));
      venster(h('h2', {}, 'Wie wil je toevoegen?'), h('form', { onsubmit: doe(async () => { await roep('boek', { les: l.id, wie: [$('#wie').value], wachtlijst: !l.vrij }); toast('Toegevoegd.'); await teken(); dicht() }) }, h('label', {}, 'Naam', h('select', { id: 'wie' }, D.map(d => h('option', { value: d.deelnemer_id }, d.d.naam)))), !l.vrij && h('p', {}, 'Er is geen plek vrij, dus deze persoon komt op de wachtlijst. Wil je iemand extra toelaten, geef de les dan eerst een plek meer.'), h('div.rij', {}, h('button.k', {}, 'Voeg toe'), knop('Terug', () => lijst(l)))));
    })), knop('Sluiten', dicht));
}
async function pasAan(l) {
  const [T, F] = await Promise.all([teamlijst(), fotoKeus(l.eigen_plaatje, l.vast ? 'Zoals de vaste ' + woord('les') : 'Geen foto')]);
  venster(h('h2', {}, `${Groot(woord('les'))} aanpassen`), h('p.klein', {}, Groot(wanneer(l.start)) + '.' + (l.vast ? ` Dit geldt alleen voor deze ene ${woord('les')}. Alle weken tegelijk wijzig je bij Vaste ${meer('les')}.` : '')), h('form', { onsubmit: doe(async () => { await roep('wijzig_les', { les: l.id, naam: $('#ld-n').value, plekken: getal('#ld-pl'), docent: $('#ld-doc').value || null, omschrijving: $('#ld-o').value, plaatje: F.waarde() }); dicht(); toast('Aangepast.'); await teken() }) },
    veld('Naam', { id: 'ld-n', maxLength: 80, value: l.naam, required: !l.vast }), tekstvak('Omschrijving (niet verplicht)', 'ld-o', l.omschrijving), F.el, h('div.twee', {}, plekVeld(l.eigen_plekken), docentKeus(T, l.docent_id, l.docent_id ? null : 'Niemand')), h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Sluiten', dicht))));
}
async function nieuweLes() {
  const [T, F] = await Promise.all([teamlijst(), fotoKeus(null)]), hint = h('p.klein'), zet = () => { const d = $('#ln-d').value; hint.textContent = !d ? '' : $('#ln-e').value === 'ja' ? `Elke ${WEEK[(new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7]}, voor het eerst op ${datumKort(d)}. Stoppen kan altijd bij Vaste ${meer('les')}.` : `Alleen op ${dagtekst(d + 'T12:00:00Z')}.` };
  venster(h('h2', {}, `${Groot(woord('les'))} toevoegen`), h('form', { onsubmit: doe(async () => { const elke = $('#ln-e').value === 'ja'; await roep('maak_les', { club: club.id, naam: $('#ln-n').value, omschrijving: $('#ln-o').value, datum: $('#ln-d').value, tijd: $('#ln-t').value, duur: +$('#ln-m').value, plekken: getal('#ld-pl'), docent: $('#ld-doc').value || null, elke_week: elke, plaatje: F.waarde() }); week = maandag($('#ln-d').value); dicht(); toast('Toegevoegd.'); await teken() }) },
    veld('Naam', { id: 'ln-n', required: true, maxLength: 80 }), h('div.twee', {}, veld('Datum', { id: 'ln-d', type: 'date', required: true, min: iso(), max: plus(iso(), 366), value: week && week > iso() ? week : iso(), oninput: zet }), veld('Begintijd', { id: 'ln-t', type: 'time', required: true })),
    h('label', {}, `Terugkerende ${woord('les')}`, h('select', { id: 'ln-e', onchange: zet }, h('option', { value: 'nee' }, 'Nee, eenmalig'), h('option', { value: 'ja' }, 'Ja, elke week'))), hint, h('div.twee', {}, veld('Duur in minuten', { id: 'ln-m', type: 'number', inputMode: 'numeric', required: true, min: 5, max: 720, value: 60 }), plekVeld()), docentKeus(T, club.lid), tekstvak('Omschrijving (niet verplicht)', 'ln-o'), F.el,
    h('div.rij', {}, h('button.k', {}, 'Voeg toe'), knop('Sluiten', dicht)))); zet();
}
async function reeksen() {
  const [R, T] = await Promise.all([sb.from('lesreeksen').select('*').eq('club_id', club.id).or('tot.is.null,tot.gte.' + iso()).order('weekdag').order('tijd').then(ok), teamlijst()]);
  const pas = async x => { const F = await fotoKeus(x.plaatje_id); venster(h('h2', {}, x.naam), h('p.klein', {}, `Geldt voor alle komende ${meer('les')}, behalve waar je er een apart hebt aangepast. Andere dag of tijd? Stop deze en maak een nieuwe.`), h('form', { onsubmit: doe(async () => { await roep('wijzig_reeks', { reeks: x.id, naam: $('#ln-n').value, omschrijving: $('#ln-o').value, plekken: getal('#ld-pl'), docent: $('#ld-doc').value || null, plaatje: F.waarde() }); dicht(); toast('Bewaard.'); await teken() }) }, veld('Naam', { id: 'ln-n', required: true, maxLength: 80, value: x.naam }), plekVeld(x.plekken), docentKeus(T, x.docent_id), tekstvak('Omschrijving (niet verplicht)', 'ln-o', x.omschrijving), F.el, h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Sluiten', dicht)))) };
  const stop = x => venster(h('h2', {}, `${x.naam} stoppen?`), h('p', {}, `Na de laatste dag verdwijnen de ${meer('les')} uit het rooster. Wie daarna al geboekt had, krijgt bericht dat het niet doorgaat.`), h('form', { onsubmit: doe(async () => { await roep('stop_reeks', { reeks: x.id, laatste_dag: $('#sd').value }); dicht(); toast('Gestopt.'); await teken() }) }, veld('Laatste dag', { id: 'sd', type: 'date', required: true, min: iso(), max: x.tot || '', value: iso() }), h('div.rij', {}, h('button.k', {}, 'Stop'), knop('Sluiten', dicht))));
  return [h('h1', {}, `Vaste ${meer('les')}`), h('div.rij', {}, knop('Terug naar het rooster', () => { blad = 'rooster'; return teken() }), knop(`${Groot(woord('les'))} toevoegen`, nieuweLes, '')),
    R.length ? h('ul.lijst', {}, R.map(x => h('li', {}, x.plaatje_id && plaat(x.plaatje_id, '.mini'), h('div', {}, h('b', {}, x.naam), `${Groot(WEEK[x.weekdag - 1])} om ${x.tijd.slice(0, 5)}, ${x.duur} minuten, ${x.plekken || club.plekken} plekken`, x.vanaf > iso() && [h('br'), 'Vanaf ' + datum(x.vanaf)], x.tot && [h('br'), 'Laatste dag ' + datum(x.tot)]), knop('Wijzig', () => pas(x)), knop('Stop', () => stop(x))))) : h('p', {}, `Er zijn nog geen vaste ${meer('les')}.`)];
}

// ---------- Privé ----------
async function prive() {
  const team = mag(club.rol, 'docent'), beh = mag(club.rol, 'beheerder');
  const [S, V, A, T] = await Promise.all([sb.from('sessiesoorten').select('*').eq('club_id', club.id).order('naam').then(ok), team ? sb.from('tijdvakken').select('*').eq('club_id', club.id).or('datum.is.null,datum.gte.' + iso()).order('datum', { nullsFirst: true }).order('weekdag').order('van').then(ok) : [], team ? roep('sessie_agenda', { club: club.id }) : [], beh ? teamlijst() : [{ id: club.lid, p: { naam: ik.naam } }]]);
  const wie = i => T.find(t => t.id === i)?.p.naam || 'Niet meer in het team', aktief = S.filter(x => x.actief);
  const soort = x => venster(h('h2', {}, x ? x.naam : 'Sessie toevoegen'), h('form', { onsubmit: doe(async () => { const p = $('#sp').value; await roep('bewaar_sessiesoort', { club: club.id, soort: x?.id ?? null, naam: $('#sn').value, omschrijving: $('#so').value, duur: +$('#sm').value, prijs_cent: p === '' ? null : Math.round(+p * 100), actief: $('#sa').checked }); dicht(); toast('Bewaard.'); await laad() }) }, veld('Naam', { id: 'sn', required: true, maxLength: 80, value: x?.naam || '' }), tekstvak('Omschrijving (niet verplicht)', 'so', x?.omschrijving), h('div.twee', {}, veld('Duur in minuten', { id: 'sm', type: 'number', inputMode: 'numeric', required: true, min: 5, max: 720, value: x?.duur || 60 }), veld('Prijs in euro', { id: 'sp', type: 'number', inputMode: 'decimal', step: '0.01', min: 0, max: 100000, value: x?.prijs_cent == null ? '' : x.prijs_cent / 100 })), h('label.v', {}, h('input', { type: 'checkbox', id: 'sa', checked: x?.actief ?? true }), 'Te boeken'), x && h('p.klein', {}, 'Bestaande afspraken houden hun duur en prijs.'), h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Sluiten', dicht))));
  const vak = () => { const soortv = h('select', { id: 'tv-s', onchange: () => zet() }, h('option', { value: 'w' }, 'Elke week'), h('option', { value: 'd' }, 'Op een datum'), h('option', { value: 'x' }, 'Juist niet, op een datum')), zet = () => { const w = soortv.value === 'w'; wd.hidden = !w; dt.hidden = w; dt.querySelector('input').required = !w; hint.hidden = soortv.value !== 'x' }, wd = h('label', {}, 'Dag', h('select', { id: 'tv-w' }, WEEK.map((d, i) => h('option', { value: i + 1 }, Groot(d))))), dt = veld('Datum', { id: 'tv-d', type: 'date', min: iso() }), hint = h('p.klein', {}, 'Al geboekte sessies blijven staan. Zeg die zelf af als dat nodig is.');
    venster(h('h2', {}, 'Tijden toevoegen'), h('form', { onsubmit: doe(async () => { const w = soortv.value === 'w'; await roep('maak_tijdvak', { docent: $('#ld-doc')?.value || club.lid, weekdag: w ? +$('#tv-w').value : null, datum: w ? null : $('#tv-d').value, van: $('#tv-v').value, tot: $('#tv-t').value, dicht: soortv.value === 'x' }); dicht(); toast('Bewaard.'); await teken() }) }, T.length > 1 && docentKeus(T, club.lid, null), h('label', {}, 'Wanneer', soortv), wd, dt, h('div.twee', {}, veld('Van', { id: 'tv-v', type: 'time', required: true, value: '09:00' }), veld('Tot', { id: 'tv-t', type: 'time', required: true, value: '17:00' })), hint, h('div.rij', {}, h('button.k', {}, 'Voeg toe'), knop('Sluiten', dicht)))); zet() };
  return [h('h1', {}, 'Privé'), aktief.length ? h('ul.lijst', {}, aktief.map(x => h('li', {}, h('div', {}, h('b', {}, x.naam), x.omschrijving && h('span.regels', {}, x.omschrijving), [x.duur + ' minuten', euro(x.prijs_cent)].filter(Boolean).join(', ')), knop('Kies een tijd', () => tijden(x), '')))) : h('p', {}, 'Er zijn nog geen privésessies te boeken.'),
    team && h('section.st', {}, h('h2', {}, 'Geboekte sessies'), A.length ? h('ul.lijst', {}, A.map(x => h('li', {}, h('div', {}, h('b', {}, `${x.lid}, ${x.naam}`), `${Groot(wanneer(x.start))} tot ${klok(x.eind)}`, beh && T.length > 1 && ', met ' + x.docent), !voorbij(x.start) && knop('Zeg af', () => zeker('Deze sessie afzeggen?', `${x.lid} krijgt bericht in de app.`, 'Zeg af', async () => { await roep('zeg_sessie_af', { afspraak: x.id }); await teken() }))))) : h('p.klein', {}, 'Er staan geen sessies gepland.')),
    team && h('section.st', {}, h('h2', {}, beh ? 'Beschikbare tijden' : 'Mijn beschikbare tijden'), h('p.klein', {}, `Binnen deze tijden kunnen ${meer('lid')} een sessie kiezen. Geef je dan een ${woord('les')}, dan is die tijd vanzelf niet te boeken.`), V.length > 0 && h('ul.lijst', {}, V.map(v => h('li', {}, h('div', {}, h('b', {}, (v.weekdag ? 'Elke ' + WEEK[v.weekdag - 1] : Groot(dagtekst(v.datum + 'T12:00:00Z'))) + `, ${v.van.slice(0, 5)} tot ${v.tot.slice(0, 5)}`), T.length > 1 && wie(v.docent_id)), v.dicht && h('span.rol', {}, 'Niet beschikbaar'), knop('Verwijder', async () => { await roep('verwijder_tijdvak', { tijdvak: v.id }); await teken() })))), knop('Tijden toevoegen', vak)),
    beh && h('section.st', {}, h('h2', {}, 'Soorten sessies'), S.length > 0 && h('ul.lijst', {}, S.map(x => h('li' + (x.actief ? '' : '.weg'), {}, h('div', {}, h('b', {}, x.naam), x.actief ? '' : 'Niet te boeken'), knop('Wijzig', () => soort(x))))), knop('Sessie toevoegen', () => soort()))];
}
async function tijden(x) {
  let van = iso(); const eind = plus(iso(), 7 * club.vooruit_weken), vakken = h('div.st'), meerKnop = knop('Laat latere dagen zien', () => haal());
  const kies = t => venster(h('h2', {}, x.naam), h('p', {}, Groot(wanneer(t.start)), h('br'), `Met ${t.naam}, ${x.duur} minuten`, x.prijs_cent != null && ', ' + euro(x.prijs_cent)), h('p', {}, (g => voorbij(g) ? 'Let op: kosteloos afzeggen kan bij deze tijd niet meer.' : `Kosteloos afzeggen kan tot ${wanneer(g)}.`)(new Date(new Date(t.start) - club.prive_gratis * 36e5))), h('div.rij', {}, knop('Boek', async () => { try { await roep('boek_sessie', { soort: x.id, docent: t.docent, start: t.start }) } catch (e) { if (/net bezet/.test(e.message)) tijden(x); throw e } dicht(); toast('Geboekt.'); blad = 'start'; await teken() }, ''), knop('Andere tijd', () => tijden(x))));
  const haal = async () => { const L = await roep('vrije_tijden', { soort: x.id, van, dagen: 28 }), veel = new Set(L.map(t => t.docent)).size > 1; van = plus(van, 28); meerKnop.hidden = van > eind;
    vakken.append(...[...new Set(L.map(t => iso(t.start)))].map(d => h('section.dag', {}, h('h3', {}, Groot(dagtekst(d + 'T12:00:00Z'))), h('div.rij', {}, L.filter(t => iso(t.start) === d).map(t => knop(klok(t.start) + (veel ? ' ' + t.naam.split(' ')[0] : ''), () => kies(t))))))); if (!vakken.childElementCount) vakken.append(h('p', {}, meerKnop.hidden ? 'Er zijn nu geen vrije tijden.' : 'Er zijn de komende weken geen vrije tijden.')) };
  await haal(); venster(h('h2', {}, x.naam), vakken, h('div.rij', {}, meerKnop, knop('Sluiten', dicht)));
}
async function gezin() {
  const [k, m] = await Promise.all([sb.from('deelnemers').select('id,naam,geboortejaar').eq('account_id', ik.id).eq('zelf', false).order('naam').then(ok), sb.from('club_deelnemers').select('deelnemer_id').eq('club_id', club.id).then(ok)]), mee = new Set(m.map(x => x.deelnemer_id));
  const form = x => venster(h('h2', {}, x ? 'Gegevens van ' + x.naam : 'Kind toevoegen'), h('form', { onsubmit: doe(async () => { const j = $('#kj').value, id = await roep('bewaar_kind', { kind: x?.id ?? null, naam: $('#kn').value, geboortejaar: j ? +j : null }); if (!x) await roep('koppel_kind', { club: club.id, kind: id, doet_mee: true }); dicht(); await teken() }) }, veld('Naam', { id: 'kn', required: true, maxLength: 80, value: x?.naam || '' }), veld('Geboortejaar (niet verplicht)', { id: 'kj', type: 'number', inputMode: 'numeric', min: new Date().getFullYear() - 21, max: new Date().getFullYear(), value: x?.geboortejaar || '' }), h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Sluiten', dicht))));
  return [h('h1', {}, 'Gezin'), h('p', {}, `Je boekt en betaalt voor je kinderen vanuit je eigen account. Een ${woord('club')} ziet een kind alleen als je het daar laat meedoen.`),
    k.length ? h('ul.lijst', {}, k.map(x => h('li', {}, h('div', {}, h('b', {}, x.naam), x.geboortejaar ? 'Geboren in ' + x.geboortejaar : 'Geen geboortejaar'), h('label.v', {}, h('input', { type: 'checkbox', checked: mee.has(x.id), onchange: async e => { const el = e.target; el.disabled = true; try { await roep('koppel_kind', { club: club.id, kind: x.id, doet_mee: el.checked }) } catch (er) { el.checked = !el.checked; toast(vertaal(er)) } el.disabled = false } }), 'Doet hier mee'), knop('Wijzig', () => form(x)), knop('Verwijder', () => zeker('Kind verwijderen?', `${x.naam} verdwijnt bij alle clubs.`, 'Verwijder', async () => { await roep('verwijder_kind', { kind: x.id }); await teken() }))))) : h('p.klein', {}, 'Je hebt nog geen kinderen toegevoegd.'), h('div', {}, knop('Kind toevoegen', () => form(), ''))];
}
async function leden() {
  const [L, D, O] = await Promise.all([alles(() => sb.from('lidmaatschappen').select('id,rol,status,sinds,account_id,p:profielen(naam,email,telefoon)').eq('club_id', club.id).order('id')), alles(() => sb.from('club_deelnemers').select('deelnemer_id,d:deelnemers!inner(naam,account_id,zelf,geboortejaar)').eq('club_id', club.id).eq('deelnemers.zelf', false).order('deelnemer_id')).then(d => aan('gezin') ? d : []), aan('tegoed') ? roep('nog_te_betalen', { club: club.id }) : null]);
  L.sort((x, y) => (x.status > y.status) - (x.status < y.status) || x.p.naam.localeCompare(y.p.naam, 'nl'));
  const eig = club.rol === 'eigenaar', ul = h('ul.lijst'), n = L.filter(x => x.status === 'actief').length;
  const open = l => { const mij = l.account_id === ik.id, actief = l.status === 'actief', kan = eig || !mag(l.rol, 'beheerder');
    venster(h('h2', {}, l.p.naam), h('p', {}, l.p.email, h('br'), l.p.telefoon || 'Geen telefoonnummer', h('br'), 'Sinds ' + datum(l.sinds)), eig && actief && h('form', { onsubmit: doe(async () => { await roep('wijzig_rol', { lid: l.id, rol: $('#rol').value }); dicht(); toast('Rol gewijzigd.'); await laad() }) }, h('label', {}, 'Rol', h('select', { id: 'rol' }, HOOGTE.map(r => h('option', { value: r, selected: r === l.rol }, Groot(rolnaam(r)))))), h('button.k', {}, 'Bewaar rol')), h('div.rij', {}, aan('tegoed') && actief && knop('Tegoed', () => tegoedVenster(l.account_id, l.p.naam), ''), kan && !mij && knop(actief ? 'Toegang stoppen' : 'Weer actief maken', async () => { await roep('zet_lid_status', { lid: l.id, status: actief ? 'gestopt' : 'actief' }); dicht(); await teken() }), knop('Sluiten', dicht))) };
  const vul = z => ul.replaceChildren(...L.filter(l => { const kd = D.filter(d => d.d.account_id === l.account_id); return (l.p.naam + ' ' + l.p.email + ' ' + kd.map(d => d.d.naam).join(' ')).toLowerCase().includes(z.toLowerCase()) }).map(l => h('li' + (l.status === 'actief' ? '' : '.weg'), {}, h('div', {}, h('b', {}, l.p.naam), l.p.email, D.some(d => d.d.account_id === l.account_id) && [h('br'), 'Kinderen: ' + D.filter(d => d.d.account_id === l.account_id).map(d => d.d.naam).join(', ')]), h('span.rol.' + l.rol, {}, l.status === 'actief' ? Groot(rolnaam(l.rol)) : 'Gestopt'), knop('Bekijk', () => open(l)))));
  vul('');
  return [h('h1', {}, Groot(meer('lid'))), h('div.rij', {}, knop('Uitnodigen', () => { blad = 'uitnodigen'; return teken() }, ''), O && knop(`Nog te betalen (${O.lessen.length + O.tegoeden.length})`, () => { blad = 'open'; return teken() })), h('p', {}, n === 1 ? '1 actief persoon.' : n + ' actieve personen.'), h('label', {}, 'Zoek op naam of e-mail', h('input', { type: 'search', oninput: e => vul(e.target.value) })), ul];
}
const link = c => location.origin + location.pathname + '#uitnodiging=' + c;
function deelLink(c, wie, qr) {
  const q = qrcode(0, 'M'); q.addData(link(c)); q.make();
  return venster(h('h2', {}, 'De uitnodiging is klaar'), h('p', {}, wie), h('div.code', {}, link(c)), qr && h('div.qr', {}, h('img', { src: q.createDataURL(8, 0), alt: 'QR-code met de uitnodiging' })), h('p.klein', {}, 'Bewaar de link nu. Om veiligheidsredenen kunnen we hem later niet meer laten zien.'), h('div.rij', {}, knop('Kopieer link', async () => { try { await navigator.clipboard.writeText(link(c)); toast('Gekopieerd.') } catch { toast('Selecteer de link en kopieer hem zelf.') } }, ''), navigator.share && knop('Deel', async () => { try { await navigator.share({ url: link(c) }) } catch {} }), knop('Sluiten', dicht)));
}
async function uitnodigen() {
  const U = ok(await sb.from('uitnodigingen').select('id,rol,email,max_gebruik,gebruikt,verloopt_op').eq('club_id', club.id).eq('ingetrokken', false).gt('verloopt_op', new Date().toISOString()).order('aangemaakt_op', { ascending: false })).filter(u => u.gebruikt < u.max_gebruik), eig = club.rol === 'eigenaar';
  return [h('h1', {}, 'Uitnodigen'), h('div.twee', {},
    h('form.vak', { onsubmit: doe(async () => { const c = await roep('maak_uitnodiging', { club: club.id, rol: 'lid', dagen: +$('#ld').value, aantal: +$('#la').value }); await teken(); deelLink(c, `Deel deze link met je ${meer('lid')}, zet hem op je website of hang de QR-code op.`, true) }) }, h('h2', {}, Groot(meer('lid'))), h('p', {}, 'Eén link of QR-code voor iedereen.'), h('label', {}, 'Geldig', h('select', { id: 'ld' }, h('option', { value: 30 }, '30 dagen'), h('option', { value: 90 }, '3 maanden'), h('option', { value: 365 }, '1 jaar'))), h('label', {}, 'Voor hoeveel personen', h('input', { id: 'la', type: 'number', min: 1, max: 5000, value: 100, required: true })), h('button.k', {}, 'Maak link')),
    h('form.vak', { onsubmit: doe(async () => { const m = $('#tm').value.trim(), c = await roep('maak_uitnodiging', { club: club.id, rol: $('#tr').value, email: m, dagen: 14, aantal: 1 }); await teken(); deelLink(c, 'Stuur deze link naar ' + m + '. Hij werkt één keer en alleen voor dit adres.') }) }, h('h2', {}, 'Team'), h('p', {}, 'Een persoonlijke link, 14 dagen geldig.'), veld('E-mailadres', { id: 'tm', type: 'email', required: true, maxLength: 120 }), h('label', {}, 'Rol', h('select', { id: 'tr' }, HOOGTE.slice(1).filter(r => eig || r === 'docent').map(r => h('option', { value: r }, Groot(rolnaam(r)))))), h('button.k', {}, 'Maak link'))),
    h('section.st', {}, h('h2', {}, 'Openstaande uitnodigingen'), U.length ? h('ul.lijst', {}, U.map(u => h('li', {}, h('div', {}, h('b', {}, u.email || 'Link voor ' + meer('lid')), `${Groot(rolnaam(u.rol))}, geldig tot ${datum(u.verloopt_op)}, ${u.gebruikt} van ${u.max_gebruik} gebruikt`), (eig || !mag(u.rol, 'beheerder')) && knop('Trek in', () => zeker('Uitnodiging intrekken?', 'De link werkt daarna niet meer.', 'Trek in', async () => { await roep('trek_uitnodiging_in', { uitnodiging: u.id }); await teken() }))))) : h('p.klein', {}, 'Er staan geen uitnodigingen open.'))];
}
async function toezicht() {
  const L = ok(await sb.from('logboek').select('id,wat,op,door,details').eq('club_id', club.id).order('id', { ascending: false }).limit(50)), P = ok(await sb.from('profielen').select('id,naam').in('id', [...new Set(L.flatMap(l => [l.door, l.details.lid]).filter(Boolean))])), wie = i => P.find(p => p.id === i)?.naam, open = club.hulp_tot && new Date(club.hulp_tot) > new Date();
  const uitleg = l => { const d = l.details; if (d.lid) return [wie(d.lid) || 'Onbekend', d.rol !== d.rol_was && `van ${rolnaam(d.rol_was)} naar ${rolnaam(d.rol)}`, d.status !== d.status_was && 'nu ' + d.status].filter(Boolean).join(', '); if (d.velden) return d.velden.join(', '); if (d.uren) return d.uren + ' uur'; return d.rol ? Groot(rolnaam(d.rol)) : '' };
  return [h('section.vak' + (open ? '.let' : '') + '.st', {}, h('h2', {}, 'Hulp van ' + C.naam), h('p', {}, open ? `We kunnen je ledenlijst bekijken tot ${tijd(club.hulp_tot)}. We kunnen niets wijzigen.` : 'Wij kunnen je leden niet zien. Heb je hulp nodig, dan kun je ons tijdelijk laten meekijken. We kunnen dan niets wijzigen.'), knop(open ? 'Stop toegang nu' : 'Laat 24 uur meekijken', async () => { await roep('geef_hulp_toegang', { club: club.id, uren: open ? 0 : 24 }); await laad() }, '')),
    h('section.st', {}, h('h2', {}, 'Wat is er gewijzigd'), h('ul.lijst', {}, L.map(l => h('li', {}, h('div', {}, h('b', {}, l.wat), uitleg(l)), h('span.klein', {}, (wie(l.door) || C.naam) + ', ' + tijd(l.op))))))];
}
// ---------- Instellingen ----------
let tab = 'uiterlijk';
async function beheer() {
  const T = [['uiterlijk', 'Uiterlijk', uiterlijk], ['woorden', 'Woorden', woordkeus], ['functies', 'Functies en regels', functies], aan('tegoed') && ['prijzen', 'Prijzen', prijsbeheer], ['toezicht', 'Hulp en logboek', toezicht]].filter(Boolean), nu = T.find(t => t[0] === tab) || T[0];
  return [h('h1', {}, 'Beheer'), h('div.keus.breed', {}, T.map(t => h('button', { type: 'button', 'aria-current': t === nu ? 'page' : null, onclick: () => { tab = t[0]; teken() } }, t[1]))), ...await nu[2]()];
}
async function prijsbeheer() {
  const P = await producten();
  const form = (x, soort = x?.soort) => { const kaart = soort === 'kaart';
    venster(h('h2', {}, x ? x.naam : kaart ? 'Kaart toevoegen' : 'Abonnement toevoegen'), h('form', { onsubmit: doe(async () => { const g = i => $(i).value === '' ? null : +$(i).value; await roep('bewaar_product', { club: club.id, product: x?.id ?? null, wat: { soort, naam: $('#pn').value, omschrijving: $('#po').value, prijs_cent: Math.round(+$('#pp').value * 100), btw: g('#pb'), actief: $('#pa').checked, ...(kaart ? { lessen: g('#ple'), geldig: g('#pg'), eenheid: $('#pe').value, eenmalig: $('#pm').checked } : { per_week: g('#pw'), gezin: !!$('#pz')?.checked }) } }); dicht(); toast('Bewaard.'); await teken() }) },
      veld('Naam', { id: 'pn', required: true, maxLength: 80, value: x?.naam || '' }), h('div.twee', {}, veld(kaart ? 'Prijs in euro' : 'Prijs per maand in euro', { id: 'pp', type: 'number', inputMode: 'decimal', step: '0.01', min: 0, max: 100000, required: true, value: x ? x.prijs_cent / 100 : '' }), h('label', {}, 'Btw', h('select', { id: 'pb' }, [9, 21, 0].map(b => h('option', { value: b, selected: b === (x?.btw ?? 9) }, b + '%'))))),
      kaart ? h('div.drie', {}, veld(`Aantal ${meer('les')}`, { id: 'ple', type: 'number', inputMode: 'numeric', min: 1, max: 500, required: true, value: x?.lessen || '' }), veld('Geldig', { id: 'pg', type: 'number', inputMode: 'numeric', min: 1, max: 104, required: true, value: x?.geldig || '' }), h('label', {}, 'Eenheid', h('select', { id: 'pe' }, [['week', 'weken'], ['maand', 'maanden']].map(([v, t]) => h('option', { value: v, selected: v === x?.eenheid }, t))))) : veld(`${Groot(meer('les'))} per week`, { id: 'pw', type: 'number', inputMode: 'numeric', min: 1, max: 50, required: true, value: x?.per_week || '' }),
      kaart && h('label.v', {}, h('input', { type: 'checkbox', id: 'pm', checked: !!x?.eenmalig }), 'Hoogstens een keer per persoon'), !kaart && (aan('gezinsabo') || x?.gezin) && h('label.v', {}, h('input', { type: 'checkbox', id: 'pz', checked: !!x?.gezin }), `Voor het hele gezin, dat deze ${meer('les')} samen gebruikt`),
      tekstvak('Omschrijving (niet verplicht)', 'po', x?.omschrijving), h('label.v', {}, h('input', { type: 'checkbox', id: 'pa', checked: x?.actief ?? true }), 'Te krijgen'), x && h('p.klein', {}, 'Wie deze al heeft, houdt de prijs en voorwaarden van toen.'), h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Sluiten', dicht)))) };
  return [h('div.rij', {}, knop('Kaart toevoegen', () => form(null, 'kaart'), ''), knop('Abonnement toevoegen', () => form(null, 'abonnement'), '')), P.length ? h('ul.lijst', {}, P.map(p => h('li' + (p.actief ? '' : '.weg'), {}, h('div', {}, h('b', {}, p.naam), geldigTekst(p) + (p.eenmalig ? ', een keer per persoon' : '') + (p.actief ? '' : ', niet meer te krijgen')), h('b', {}, euro(p.prijs_cent) + (p.soort === 'abonnement' ? ' per maand' : '')), knop('Wijzig', () => form(p))))) : h('p', {}, 'Er zijn nog geen prijzen.')];
}
const stel = async (wat, tekst) => { await roep('wijzig_instellingen', { club: club.id, wat }); await laad(); toast(tekst) };

// Elk plaatje wordt hier opnieuw getekend als PNG: bijgesneden, verkleind en zonder verborgen inhoud
async function leesLogo(f) {
  const fout = m => { throw Object.assign(new Error(m), { code: 'P0001' }) };
  if (f.size > 1e7) fout('Dit bestand is te groot. Kies een plaatje tot 10 MB.');
  const url = await new Promise((g, n) => { const r = new FileReader(); r.onload = () => g(r.result); r.onerror = n; r.readAsDataURL(f) }), i = new Image(); i.src = url;
  try { await i.decode() } catch { fout('Dit plaatje kan niet worden gelezen. Gebruik een PNG, JPG of SVG.') }
  const teken = (x, y, b, H, max) => { const s = Math.min(1, max / Math.max(b, H)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b * s)); c.height = Math.max(1, Math.round(H * s)); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, x, y, b, H, 0, 0, c.width, c.height); return [c, g.getImageData(0, 0, c.width, c.height).data] };
  const W = i.naturalWidth, H = i.naturalHeight; if (!W || !H) fout('Dit plaatje heeft geen afmetingen. Gebruik een PNG.');
  let [c, d] = teken(0, 0, W, H, 600), x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, n = 0, rgb = [0, 0, 0];
  for (let y = 0, p = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, p += 4) if (d[p + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n += d[p + 3]; for (const q of [0, 1, 2]) rgb[q] += d[p + q] * d[p + 3] }
  if (!n) fout('Dit plaatje is helemaal doorzichtig.');
  const s = W / c.width, t = H / c.height; let uit;
  for (const max of [480, 320, 220, 140]) { uit = teken(x0 * s, y0 * t, (x1 - x0 + 1) * s, (y1 - y0 + 1) * t, max)[0].toDataURL('image/png'); if (uit.length <= 2e5) break }
  if (uit.length > 2e5) fout('Dit plaatje is te groot. Kies een eenvoudiger logo.');
  return { logo: uit, logo_kleur: '#' + rgb.map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('') };
}
const SETS = [['Petrol en geel', '#0a4a57', '#ffd166'], ['Wijnrood en roze', '#4a1230', '#f3d3d0'], ['Bosgroen en zand', '#24452f', '#ecd9a8'], ['Nachtblauw en koraal', '#1d2a5b', '#ff9b85'], ['Paars en mint', '#4b2a7b', '#a9e5cf'], ['Zwart en limoen', '#1b1b1b', '#cdea5a'], ['Rood en wit', '#b3161f', '#f2e9e4'], ['Oranje en blauw', '#ffa62b', '#12355b']];
async function uiterlijk() {
  const nieuw = { naam: club.naam, kleur: club.kleur, steun: club.steun, logo: club.logo, logo_kleur: club.logo_kleur }, k = h('input', { type: 'color', id: 'hk', value: nieuw.kleur }), s = h('input', { type: 'color', id: 'sk', value: nieuw.steun }), vb = h('div.voorbeeld'), wis = knop('Logo verwijderen', () => { nieuw.logo = nieuw.logo_kleur = null; toon() });
  const toon = () => { nieuw.kleur = k.value; nieuw.steun = s.value; kleed(nieuw); wis.hidden = !nieuw.logo; $('.top .logo')?.remove(); const l = logo(nieuw); if (l) $('.top')?.prepend(l); vb.replaceChildren(...[logo(nieuw), h('b', {}, $('#cnm')?.value || nieuw.naam)].filter(Boolean)) };
  k.oninput = s.oninput = toon; toon();
  return [h('form.st', { onsubmit: doe(async () => { nieuw.naam = $('#cnm').value; await stel(nieuw, 'Uiterlijk bewaard.') }) },
    h('p', {}, `Zo zien je ${meer('lid')} de app. Je ziet een wijziging hier meteen, je ${meer('lid')} pas als je bewaart.`), vb,
    h('div.smal', {}, veld('Naam', { id: 'cnm', required: true, minLength: 2, maxLength: 80, value: club.naam, oninput: toon })),
    h('fieldset', {}, h('legend', {}, 'Logo'), h('p.klein', {}, 'Kies liefst een beeldmerk zonder tekst, met doorzichtige achtergrond. De naam staat er al naast.'), h('div.smal', {}, h('input', { type: 'file', id: 'lg', 'aria-label': 'Logo kiezen', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', onchange: async e => { const f = e.target.files[0]; if (!f) return; try { Object.assign(nieuw, await leesLogo(f)); toon() } catch (er) { e.target.value = ''; toast(vertaal(er)) } } })), wis),
    h('fieldset', {}, h('legend', {}, 'Kleuren'), h('div.sets', {}, SETS.map(x => verf(h('button', { type: 'button', onclick: () => { k.value = x[1]; s.value = x[2]; toon() } }, x[0]), { kleur: x[1], steun: x[2] }))), h('div.rij.kl', {}, h('label', {}, 'Hoofdkleur', k), h('label', {}, 'Steunkleur', s)), h('p.klein', {}, 'De tekst wordt vanzelf wit of donker, zodat alles leesbaar blijft.')),
    h('button.k', {}, 'Bewaar uiterlijk'))];
}
async function woordkeus() {
  const V = { club: 'Zo noem je je organisatie', les: 'Wat je geeft', lid: 'Wie er meedoet', docent: 'Wie er lesgeeft' };
  return [h('form', { onsubmit: doe(async () => { await stel({ woorden: Object.fromEntries(Object.keys(V).map(w => [w, $('#w-' + w).value])) }, 'Woorden bewaard.') }) }, h('p', {}, 'Deze woorden komen terug in de hele app.'),
    h('div.smal.st', {}, Object.keys(V).map(w => h('label', {}, V[w], h('select', { id: 'w-' + w }, Object.entries(WOORD[w]).map(([e, m]) => h('option', { value: e, selected: e === woord(w) }, `${Groot(e)}, ${m}`)))))), h('button.k', {}, 'Bewaar woorden'))];
}
async function functies() {
  const F = { gezin: 'Ouders kunnen kinderen aanmelden', prive: 'Privésessies', tegoed: 'Kaarten en abonnementen', ...(aan('tegoed') && { gezinsabo: 'Gezinsabonnementen' }) }, R = { plekken: [`Plekken per ${woord('les')}`, 1, 500], vooruit_weken: ['Boeken kan tot, in weken vooruit', 1, 26], afzeg_uren: ['Kosteloos afzeggen tot, in uren vooraf', 0, 336] }, P = { prive_vooraf: ['Boeken kan tot, in uren vooraf', 0, 336], prive_gratis: ['Kosteloos afzeggen tot, in uren vooraf', 0, 336], prive_pauze: ['Pauze rond een sessie, in minuten', 0, 120] };
  const regels = (kop, X) => h('form', { onsubmit: doe(async () => { await stel(Object.fromEntries(Object.keys(X).map(k => [k, +$('#r-' + k).value])), 'Regels bewaard.') }) }, h('h2', {}, kop), h('div.smal.st', {}, Object.entries(X).map(([k, [t, min, max]]) => veld(t, { id: 'r-' + k, type: 'number', inputMode: 'numeric', required: true, min, max, value: club[k] }))), h('button.k', {}, 'Bewaar regels'));
  return [h('section.st', {}, h('h2', {}, 'Functies'), Object.entries(F).map(([f, t]) => h('label.v', {}, h('input', { type: 'checkbox', id: 'f-' + f, checked: aan(f), onchange: async e => { const el = e.target; el.disabled = true; try { await stel({ functies: { [f]: el.checked } }, el.checked ? 'Staat aan.' : 'Staat uit.') } catch (er) { el.checked = !el.checked; el.disabled = false; toast(vertaal(er)) } } }), t)),
    h('p.klein', {}, 'Zet je iets uit, dan verdwijnt het voor iedereen. De gegevens en bestaande afspraken blijven bewaard. Met kaarten en abonnementen aan heeft iemand tegoed nodig om te boeken.')),
    regels(`Regels voor ${meer('les')}`, R), aan('tegoed') && regels('Regels voor kaarten en abonnementen', { zonder_tegoed: [`${Groot(meer('les'))} boeken zonder tegoed, hoogstens`, 0, 20], inhaal_weken: ['Inhalen na annuleren door jou, in weken (0: geen)', 0, 52], kaart_extra_weken: ['Kaart minstens geldig na annuleren door jou, in weken', 0, 52] }), aan('prive') && regels('Regels voor privésessies', P), h('p.klein', {}, 'Een nieuwe afzegtermijn geldt voor nieuwe boekingen. Wie al geboekt heeft, houdt de termijn van toen.')];
}

async function account() {
  return [h('h1', {}, 'Mijn account'), h('form', { onsubmit: doe(async () => { await roep('bewaar_profiel', { naam: $('#an').value, telefoon: $('#at').value }); toast('Bewaard.'); await laad() }) }, veld('Naam', { id: 'an', required: true, maxLength: 80, value: ik.naam, autocomplete: 'name' }), veld('Telefoon (niet verplicht)', { id: 'at', type: 'tel', maxLength: 20, value: ik.telefoon || '', autocomplete: 'tel' }), h('p.klein', {}, 'E-mailadres: ' + ik.email), h('button.k', {}, 'Bewaar')),
    clubs.length > 0 && h('section.st', {}, h('h2', {}, 'Mijn clubs'), h('ul.lijst', {}, clubs.map(c => h('li', {}, h('div', {}, h('b', {}, c.naam), Groot(rolnaam(c.rol, c))), knop('Verlaat club', () => zeker(c.naam + ' verlaten?', 'Je kunt dan niet meer bij deze club. Wil je terug, vraag dan een nieuwe uitnodiging.', 'Verlaat club', async () => { await roep('verlaat_club', { club: c.id }); await laad() })))))),
    h('div.rij', {}, knop('Wachtwoord wijzigen', () => { nieuwWw = true; toonNieuwWw() }), knop('Uitloggen', uitloggen))];
}
async function platformblad() {
  const K = await roep('platform_overzicht'), wat = 'Stuur deze link naar de eigenaar. Hij werkt één keer en alleen voor dit adres, 14 dagen lang.';
  const opnieuw = k => venster(h('h2', {}, 'Eigenaar uitnodigen voor ' + k.naam), h('form', { onsubmit: doe(async () => { const c = await roep('nodig_eigenaar_uit', { club: k.id, email: $('#oe').value }); deelLink(c, wat) }) }, veld('E-mailadres', { id: 'oe', type: 'email', required: true }), h('div.rij', {}, h('button.k', {}, 'Maak link'), knop('Sluiten', dicht))));
  return [h('h1', {}, 'Platformbeheer'), h('form.vak', { onsubmit: doe(async () => { const r = await roep('maak_club', { naam: $('#cn').value, email_eigenaar: $('#ce').value }); await teken(); deelLink(r.code, wat) }) }, h('h2', {}, 'Nieuwe club'), veld('Naam van de club', { id: 'cn', required: true, maxLength: 80 }), veld('E-mailadres van de eigenaar', { id: 'ce', type: 'email', required: true, maxLength: 120 }), h('button.k', {}, 'Maak club')),
    h('section.st', {}, h('h2', {}, 'Clubs'), K.length ? h('ul.lijst', {}, K.map(k => h('li', {}, h('div', {}, h('b', {}, k.naam), k.heeft_eigenaar ? `${k.leden} ${+k.leden === 1 ? 'lid' : 'leden'}, ${k.team} in het team` : 'Wacht op de eigenaar', k.status !== 'actief' && ', gepauzeerd', k.hulp_tot && new Date(k.hulp_tot) > new Date() && [h('br'), 'Meekijken mag tot ' + tijd(k.hulp_tot)]), k.hulp_tot && new Date(k.hulp_tot) > new Date() && knop('Leden', () => meekijken(k)), !k.heeft_eigenaar && knop('Nieuwe link', () => opnieuw(k)), knop(k.status === 'actief' ? 'Pauzeer' : 'Activeer', () => zeker(k.status === 'actief' ? k.naam + ' pauzeren?' : k.naam + ' activeren?', k.status === 'actief' ? 'Leden en team kunnen er dan niet meer bij. De eigenaar nog wel.' : 'Iedereen kan er weer bij.', k.status === 'actief' ? 'Pauzeer' : 'Activeer', async () => { await roep('zet_club_status', { club: k.id, status: k.status === 'actief' ? 'gepauzeerd' : 'actief' }); await teken() }))))) : h('p.klein', {}, 'Er zijn nog geen clubs.'))];
}
async function meekijken(k) { const L = await alles(() => sb.from('lidmaatschappen').select('id,rol,status,p:profielen(naam,email)').eq('club_id', k.id).order('id')); venster(h('h2', {}, k.naam), h('ul.lijst', {}, L.map(l => h('li', {}, h('div', {}, h('b', {}, l.p.naam), l.p.email), h('span.rol.' + l.rol, {}, Groot(l.rol))))), knop('Sluiten', dicht)) }

// ---------- Start ----------
leesCode(); addEventListener('hashchange', () => { leesCode(); if (code) laad().catch(e => toast(vertaal(e))) });
let wieNu; sb.auth.onAuthStateChange((ev, ses) => { if (ev === 'PASSWORD_RECOVERY') nieuwWw = true; const id = ses?.user?.id || null; if (ev === 'PASSWORD_RECOVERY' || id !== wieNu) { wieNu = id; dicht(); setTimeout(() => laad().catch(e => { toast(vertaal(e)); if (!ik) $('#app').replaceChildren(h('div.mid', {}, h('h1', {}, 'Laden lukt niet'), h('p', {}, vertaal(e)), h('button.k', { onclick: () => location.reload() }, 'Probeer opnieuw'))) }), 0) } });
// Terug in de app: laat de nieuwste stand zien, maar nooit terwijl iemand iets invult
document.addEventListener('visibilitychange', () => { if (!document.hidden && ik && plek === 'club' && ['start', 'rooster'].includes(blad) && !$('#dlg').open) teken().catch(() => {}) });
document.title = C.naam; if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
