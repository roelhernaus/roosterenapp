'use strict';
{
const C = window.CONFIG, $ = q => document.querySelector(q), HOOGTE = ['lid', 'docent', 'beheerder', 'eigenaar'];

// ---------- Woorden, kleuren en functies van de club ----------
const WOORD = { club: { club: 'clubs', studio: "studio's", school: 'scholen', vereniging: 'verenigingen' }, les: { les: 'lessen', training: 'trainingen', sessie: 'sessies' }, lid: { lid: 'leden', klant: 'klanten', deelnemer: 'deelnemers', leerling: 'leerlingen' }, docent: { docent: 'docenten', trainer: 'trainers', instructeur: 'instructeurs', coach: 'coaches', leraar: 'leraren' } };
const woord = (w, c = club) => c?.woorden?.[w] || w, meer = (w, c = club) => WOORD[w][woord(w, c)], Groot = t => t[0].toUpperCase() + t.slice(1), rolnaam = (r, c = club) => r === 'lid' || r === 'docent' ? woord(r, c) : r;
const aan = f => club?.functies?.[f] !== false;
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
  const [p, l, b] = await Promise.all([sb.from('profielen').select('id,naam,email,telefoon').eq('id', u.id).single(), sb.from('lidmaatschappen').select('id,rol,club:clubs(*)').eq('account_id', u.id).eq('status', 'actief'), sb.from('platform_beheerders').select('account_id')]);
  ik = ok(p); platform = ok(b).length > 0; clubs = ok(l).filter(x => x.club).map(x => ({ ...x.club, rol: x.rol, lid: x.id })).sort((x, y) => x.naam.localeCompare(y.naam, 'nl'));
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
    const B = [['start', 'Start', 'lid', start], aan('gezin') && ['gezin', 'Gezin', 'lid', gezin], ['leden', Groot(meer('lid')), 'beheerder', leden], ['uitnodigen', 'Uitnodigen', 'beheerder', uitnodigen], ['beheer', 'Beheer', 'eigenaar', beheer]].filter(b => b && mag(club.rol, b[2])), nu = B.find(b => b[0] === blad) || B[0];
    s = h('div.scherm', {}, top(club.naam, (clubs.length > 1 || platform) && wissel, acc), h('nav.nav', { 'aria-label': 'Onderdelen' }, B.map(b => h('button', { type: 'button', 'aria-current': b === nu ? 'page' : null, onclick: () => { blad = b[0]; teken() } }, b[1]))), h('main.blad', {}, ...await nu[3]()));
  } else s = h('div', {}, top(C.naam, plek !== 'kies' && wissel, plek !== 'account' && acc), h('main.mid', {}, ...await ({ kies, account, platform: platformblad })[plek]()));
  if (n === beurt) { kleed(hier); $('#app').replaceChildren(s); scrollTo(0, 0) }
}
async function kies() {
  return [h('h1', {}, 'Hoi ' + ik.naam.split(' ')[0]), clubs.length || platform ? h('div.clubs', {}, clubs.map(c => verf(h('button', { type: 'button', onclick: () => naarClub(c) }, logo(c), h('b', {}, c.naam), h('span', {}, c.status === 'actief' ? Groot(rolnaam(c.rol, c)) : 'Gepauzeerd')), c)), platform && h('button.pl', { type: 'button', onclick: () => { plek = 'platform'; teken() } }, 'Platformbeheer')) : h('p', {}, 'Je hoort nog niet bij een club. Open de uitnodiging die je van je club hebt gekregen, of scan de QR-code in de club.')];
}
async function start() {
  const mijn = ok(await sb.from('club_deelnemers').select('deelnemer:deelnemers!inner(id,naam,zelf,account_id)').eq('club_id', club.id).eq('deelnemers.account_id', ik.id));
  return [h('h1', {}, 'Welkom bij ' + club.naam), club.status !== 'actief' && h('p.vak.let', {}, `Deze ${woord('club')} staat op pauze. Alleen de eigenaar kan alles nu zien.`), h('p', {}, `Het rooster is hier nog niet beschikbaar. Je kunt wel alvast je gegevens${aan('gezin') ? ' en je gezin' : ''} op orde maken.`),
    club.afzeg_uren != null && h('p', {}, `Afzeggen kan kosteloos tot ${club.afzeg_uren ? club.afzeg_uren + ' uur voor' : 'het begin van'} de ${woord('les')}.`),
    aan('gezin') && h('section.st', {}, h('h2', {}, 'Wie doet er mee'), h('ul.lijst', {}, mijn.map(m => h('li', {}, h('div', {}, h('b', {}, m.deelnemer.naam), m.deelnemer.zelf ? 'Jijzelf' : 'Kind')))), knop('Kind toevoegen', () => { blad = 'gezin'; return teken() })), h('p.klein', {}, `Je rol bij deze ${woord('club')}: ${rolnaam(club.rol)}.`)];
}
async function gezin() {
  const [k, m] = await Promise.all([sb.from('deelnemers').select('id,naam,geboortejaar').eq('account_id', ik.id).eq('zelf', false).order('naam').then(ok), sb.from('club_deelnemers').select('deelnemer_id').eq('club_id', club.id).then(ok)]), mee = new Set(m.map(x => x.deelnemer_id));
  const form = x => venster(h('h2', {}, x ? 'Gegevens van ' + x.naam : 'Kind toevoegen'), h('form', { onsubmit: doe(async () => { const j = $('#kj').value, id = await roep('bewaar_kind', { kind: x?.id ?? null, naam: $('#kn').value, geboortejaar: j ? +j : null }); if (!x) await roep('koppel_kind', { club: club.id, kind: id, doet_mee: true }); dicht(); await teken() }) }, veld('Naam', { id: 'kn', required: true, maxLength: 80, value: x?.naam || '' }), veld('Geboortejaar (niet verplicht)', { id: 'kj', type: 'number', inputMode: 'numeric', min: new Date().getFullYear() - 21, max: new Date().getFullYear(), value: x?.geboortejaar || '' }), h('div.rij', {}, h('button.k', {}, 'Bewaar'), knop('Sluiten', dicht))));
  return [h('h1', {}, 'Gezin'), h('p', {}, `Je boekt en betaalt voor je kinderen vanuit je eigen account. Een ${woord('club')} ziet een kind alleen als je het daar laat meedoen.`),
    k.length ? h('ul.lijst', {}, k.map(x => h('li', {}, h('div', {}, h('b', {}, x.naam), x.geboortejaar ? 'Geboren in ' + x.geboortejaar : 'Geen geboortejaar'), h('label.v', {}, h('input', { type: 'checkbox', checked: mee.has(x.id), onchange: async e => { const el = e.target; el.disabled = true; try { await roep('koppel_kind', { club: club.id, kind: x.id, doet_mee: el.checked }) } catch (er) { el.checked = !el.checked; toast(vertaal(er)) } el.disabled = false } }), 'Doet hier mee'), knop('Wijzig', () => form(x)), knop('Verwijder', () => zeker('Kind verwijderen?', `${x.naam} verdwijnt bij alle clubs.`, 'Verwijder', async () => { await roep('verwijder_kind', { kind: x.id }); await teken() }))))) : h('p.klein', {}, 'Je hebt nog geen kinderen toegevoegd.'), h('div', {}, knop('Kind toevoegen', () => form(), ''))];
}
async function leden() {
  const [L, D] = await Promise.all([alles(() => sb.from('lidmaatschappen').select('id,rol,status,sinds,account_id,p:profielen(naam,email,telefoon)').eq('club_id', club.id).order('id')), alles(() => sb.from('club_deelnemers').select('deelnemer_id,d:deelnemers!inner(naam,account_id,zelf,geboortejaar)').eq('club_id', club.id).eq('deelnemers.zelf', false).order('deelnemer_id')).then(d => aan('gezin') ? d : [])]);
  L.sort((x, y) => (x.status > y.status) - (x.status < y.status) || x.p.naam.localeCompare(y.p.naam, 'nl'));
  const eig = club.rol === 'eigenaar', ul = h('ul.lijst'), n = L.filter(x => x.status === 'actief').length;
  const open = l => { const mij = l.account_id === ik.id, actief = l.status === 'actief', kan = eig || !mag(l.rol, 'beheerder');
    venster(h('h2', {}, l.p.naam), h('p', {}, l.p.email, h('br'), l.p.telefoon || 'Geen telefoonnummer', h('br'), 'Sinds ' + datum(l.sinds)), eig && actief && h('form', { onsubmit: doe(async () => { await roep('wijzig_rol', { lid: l.id, rol: $('#rol').value }); dicht(); toast('Rol gewijzigd.'); await laad() }) }, h('label', {}, 'Rol', h('select', { id: 'rol' }, HOOGTE.map(r => h('option', { value: r, selected: r === l.rol }, Groot(rolnaam(r)))))), h('button.k', {}, 'Bewaar rol')), h('div.rij', {}, kan && !mij && knop(actief ? 'Toegang stoppen' : 'Weer actief maken', async () => { await roep('zet_lid_status', { lid: l.id, status: actief ? 'gestopt' : 'actief' }); dicht(); await teken() }), knop('Sluiten', dicht))) };
  const vul = z => ul.replaceChildren(...L.filter(l => { const kd = D.filter(d => d.d.account_id === l.account_id); return (l.p.naam + ' ' + l.p.email + ' ' + kd.map(d => d.d.naam).join(' ')).toLowerCase().includes(z.toLowerCase()) }).map(l => h('li' + (l.status === 'actief' ? '' : '.weg'), {}, h('div', {}, h('b', {}, l.p.naam), l.p.email, D.some(d => d.d.account_id === l.account_id) && [h('br'), 'Kinderen: ' + D.filter(d => d.d.account_id === l.account_id).map(d => d.d.naam).join(', ')]), h('span.rol.' + l.rol, {}, l.status === 'actief' ? Groot(rolnaam(l.rol)) : 'Gestopt'), knop('Bekijk', () => open(l)))));
  vul('');
  return [h('h1', {}, Groot(meer('lid'))), h('p', {}, n === 1 ? '1 actief persoon.' : n + ' actieve personen.'), h('label', {}, 'Zoek op naam of e-mail', h('input', { type: 'search', oninput: e => vul(e.target.value) })), ul];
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
  const T = [['uiterlijk', 'Uiterlijk', uiterlijk], ['woorden', 'Woorden', woordkeus], ['functies', 'Functies en regels', functies], ['toezicht', 'Hulp en logboek', toezicht]], nu = T.find(t => t[0] === tab);
  return [h('h1', {}, 'Beheer'), h('div.keus.breed', {}, T.map(t => h('button', { type: 'button', 'aria-current': t === nu ? 'page' : null, onclick: () => { tab = t[0]; teken() } }, t[1]))), ...await nu[2]()];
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
  return [h('section.st', {}, h('h2', {}, 'Functies'), h('label.v', {}, h('input', { type: 'checkbox', id: 'f-gezin', checked: aan('gezin'), onchange: async e => { const el = e.target; el.disabled = true; try { await stel({ functies: { gezin: el.checked } }, el.checked ? 'Kinderen staat aan.' : 'Kinderen staat uit.') } catch (er) { el.checked = !el.checked; el.disabled = false; toast(vertaal(er)) } } }), 'Ouders kunnen kinderen aanmelden'),
    h('p.klein', {}, 'Zet je dit uit, dan verdwijnt het voor iedereen. De gegevens blijven bewaard. Kaarten, abonnementen en privésessies komen hier later bij.')),
  h('form', { onsubmit: doe(async () => { await stel({ plekken: +$('#pl').value, afzeg_uren: +$('#au').value }, 'Regels bewaard.') }) }, h('h2', {}, 'Regels'), h('div.smal.st', {}, veld(`Plekken per ${woord('les')}`, { id: 'pl', type: 'number', inputMode: 'numeric', required: true, min: 1, max: 500, value: club.plekken }), veld('Kosteloos afzeggen tot, in uren vooraf', { id: 'au', type: 'number', inputMode: 'numeric', required: true, min: 0, max: 336, value: club.afzeg_uren })), h('button.k', {}, 'Bewaar regels'))];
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
document.title = C.naam; if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
