/* Enquiry sorter for a made-up moving company. Reads a message, fills a row, sets its urgency,
   merges repeats and writes a first reply that only asks for what is missing. */
const HOMES = { studio: 180, '1 bed': 260, '2 bed': 420, '3 bed': 640, '4 bed': 850 };
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WD = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nice = d => WD[d.getDay()].slice(0, 3).replace(/^./, c => c.toUpperCase()) + ' ' + d.getDate() + ' ' + MON[d.getMonth()].replace(/^./, c => c.toUpperCase());

function findDate(t, now) {
  t = t.toLowerCase(); let m; const n0 = day0(now);
  if (/\bday after tomorrow\b/.test(t)) return plus(n0, 2);
  if (/\b(tomorrow|tmrw)\b/.test(t)) return plus(n0, 1);
  if (/\btoday\b/.test(t)) return n0;
  if ((m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?(?: of)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/)) || (m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?\b/))) {
    const a = /\d/.test(m[1]) ? [+m[1], m[2]] : [+m[2], m[1]]; let d = new Date(now.getFullYear(), MON.indexOf(a[1]), a[0]);
    if (d.getDate() !== a[0]) return null; if (d < n0) d = new Date(now.getFullYear() + 1, MON.indexOf(a[1]), a[0]); return d;
  }
  if ((m = t.match(/\bin (\d+|a|two|three) (day|week)s?\b/))) return plus(n0, ({ a: 1, two: 2, three: 3 }[m[1]] || +m[1]) * (m[2] === 'week' ? 7 : 1));
  if ((m = t.match(/\b(next )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/))) { let n = (WD.indexOf(m[2]) - now.getDay() + 7) % 7 || 7; if (m[1] && n < 7 - ((now.getDay() + 6) % 7)) n += 7; return plus(n0, n); }
  return null;
}
function read(msg, now) {
  const t = msg.text.replace(/[’`]/g, "'"), l = t.toLowerCase(), r = { id: msg.id, email: msg.email || '' }; let m;
  const inText = t.match(/[\w.+-]+@[\w-]+\.[a-z.]*[a-z]/i); if (!r.email && inText) r.email = inText[0];
  const ph = t.match(/\+?\(?\d[\d\s().-]{6,}\d/); if (ph && ph[0].replace(/\D/g, '').length >= 7) r.phone = ph[0].trim();
  r.name = msg.name || ''; if (!r.name && (m = t.match(/\b(?:my name is|this is|i'm|i am) ([A-Z][\w'-]+(?: [A-Z][\w'-]+)?)/))) r.name = m[1];
  if (!r.name && (m = t.match(/(?:thanks|regards|cheers|best)[,.!]?\s+([A-Z][\w'-]+(?: [A-Z][\w'-]+)?)\s*$/i))) r.name = m[1];
  if (/\b(seo|backlinks?|guest post|rank(ing)? (your|on)|crypto|loan offer|first page of google|unsubscribe)\b/.test(l)) r.kind = 'Junk';
  else if (/\b(broken|broke|damaged?|scratched|smashed|refund|complain\w*|unhappy|missing box|never (arrived|turned up))\b/.test(l)) r.kind = 'Complaint';
  else if (/\b(vacanc\w*|hiring|my cv|my resume|apply for)\b/.test(l)) r.kind = 'Job application';
  else if (/\b(mov(e|ing)|removals?|van|quote|relocat\w*|storage|bed(room)?s?|flat|apartment)\b/.test(l)) r.kind = 'New enquiry';
  else r.kind = 'Unclear';
  if (r.kind === 'New enquiry') {
    const w = { one: 1, two: 2, three: 3, four: 4 };
    if (/\bstudio\b/.test(l)) r.home = 'studio'; else if ((m = l.match(/\b([1-4]|one|two|three|four)[ -]?bed/))) r.home = (w[m[1]] || m[1]) + ' bed'; else if (/\boffice\b/.test(l)) r.home = 'office';
    const P = "([A-Z][\\w'-]+(?: [A-Z][\\w'-]+)?)";
    if ((m = t.match(new RegExp('\\bfrom ' + P + '.{0,40}?\\bto ' + P)))) { r.from = m[1]; r.to = m[2]; }
    else { if ((m = t.match(new RegExp('\\b(?:from|leaving|out of) ' + P)))) r.from = m[1]; if ((m = t.match(new RegExp('\\b(?:to|into) ' + P)))) r.to = m[1]; }
    if (!r.from && (m = t.match(new RegExp('\\b(?:flat|house|home|apartment|studio|live|living|place)\\b[^.]{0,15}? in ' + P)))) r.from = m[1];
    for (const k of ['from', 'to']) if (/^(jan|january|feb|february|march|april|may|june|july|aug|august|sept?|september|oct|october|nov|november|dec|december|sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/i.test(r[k] || '')) delete r[k];
    const d = findDate(t, now); if (d) r.date = d.getTime();
    if (HOMES[r.home]) r.guide = HOMES[r.home];
    r.missing = [!r.date && 'the moving date', !r.from && 'where you are moving from', !r.to && 'where you are moving to', !r.home && 'the size of your home', !r.phone && 'a phone number'].filter(Boolean);
  }
  const days = r.date ? Math.round((new Date(r.date) - day0(now)) / 864e5) : null;
  r.when = r.kind === 'Junk' ? 'None' : r.kind === 'Complaint' ? 'Now' : r.kind === 'New enquiry' ? (days !== null && days <= 7 ? 'Today' : 'This week') : 'This week';
  return r;
}
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function draft(r) {
  const hi = 'Hi ' + (r.name ? r.name.split(' ')[0] : 'there') + ',\n\n', bye = '\n\nTwo Van Movers';
  if (r.kind === 'Junk') return '';
  if (r.kind === 'Complaint') return hi + "I'm sorry this happened. The manager has your message and will ring you" + (r.phone ? ' on ' + r.phone : '') + ' today.' + (r.phone ? '' : ' What is the best number to reach you on?') + ' If you have photos, please reply with them.' + bye;
  if (r.kind === 'Job application') return hi + 'Thanks for getting in touch about work. I have passed your message to the manager, who will write to you if there is a place.' + bye;
  if (r.kind === 'Unclear') return hi + 'Thanks for your message. Could you tell me a little more about what you need?' + bye;
  const trip = (r.home ? (r.home === 'office' ? 'your office' : 'your ' + (r.home === 'studio' ? 'studio' : r.home[0] + '-bed home')) : 'your move') + (r.from ? ' from ' + r.from : '') + (r.to ? ' to ' + r.to : '') + (r.date ? ' on ' + nice(new Date(r.date)) : '');
  return hi + 'Thanks for asking us about ' + trip + '.' + (r.guide ? ' A guide price for that size is $' + r.guide + ', and we confirm it on a short call.' : r.home === 'office' ? ' For offices we look at the space first, then send a fixed price.' : '') +
    (r.missing.length ? ' To plan it, I still need ' + and(r.missing) + '.' : ' I have everything I need. Someone will ring you on ' + r.phone + ' to confirm.') + bye;
}
/* add one message to the sheet; a repeat fills gaps in the row that is there */
function addTo(rows, msg, now) {
  const r = read(msg, now), dig = p => (p || '').replace(/\D/g, '').slice(-9);
  if (r.kind === 'New enquiry') {
    const old = rows.find(x => x.kind === 'New enquiry' && ((r.email && x.email === r.email) || (r.phone && dig(x.phone) === dig(r.phone))));
    if (old) {
      for (const k of ['name', 'phone', 'email', 'from', 'to', 'home', 'date', 'guide']) if (r[k]) old[k] = r[k];
      old.missing = [!old.date && 'the moving date', !old.from && 'where you are moving from', !old.to && 'where you are moving to', !old.home && 'the size of your home', !old.phone && 'a phone number'].filter(Boolean);
      if (old.date && (old.date - day0(now)) / 864e5 <= 7) old.when = 'Today';
      old.merged = (old.merged || 0) + 1; old.draft = draft(old); return { row: old, merged: true };
    }
  }
  r.draft = draft(r); rows.push(r); return { row: r };
}
function samples(now) {
  const d = n => { const x = plus(now, n); return x.getDate() + ' ' + MON[x.getMonth()].replace(/^./, c => c.toUpperCase()); };
  return [
    { id: 1, old: 1, name: 'Hannah Reyes', email: 'hannah@example.com', text: `Hello, we're moving from Fairhill to Westhaven on ${d(24)}. It's a 3 bed house with a piano. My number is 555 010 2291. Thanks, Hannah` },
    { id: 2, old: 1, name: 'Rank Boosters', email: 'team@example.net', text: 'Dear owner, we can put your site on the first page of Google. Cheap SEO and 500 backlinks. Reply today!' },
    { id: 3, name: 'Marcus Bell', email: 'marcus.b@example.com', text: `hi need a van asap, landlord wants me out by ${d(3)}. studio flat in Oldbridge, going to Linden. can you do it?? call me 555-010-8834` },
    { id: 4, name: 'Joan Whitlock', email: 'jwhitlock@example.org', text: 'Your men were here on Saturday and my dresser arrived with a broken leg and a deep mark on the side. I would like to know what you are going to do about it. 555 010 4417' },
    { id: 5, name: '', email: 'deepa.k@example.com', text: 'Hi there! How much for a two bedroom apartment? Not sure of the date yet, some time in spring. Thanks, Deepa Kaur' },
    { id: 6, name: 'Hannah Reyes', email: 'hannah@example.com', text: `Me again, sorry! The date has changed to ${d(27)}. Everything else is the same.\n\nPS I'd still love a quote for the move.` },
    { id: 7, name: 'Tom Okafor', email: 'tom@example.org', text: `We are relocating our office from Easton Quay to Marlow Green on ${d(40)}. About 12 desks. Who can come and look? 555 010 6620` },
    { id: 8, name: 'Leo Marsh', email: 'leo.m@example.com', text: 'Good afternoon, are you hiring drivers? I have a clean licence and can start next week.' }
  ];
}
function csv(rows) {
  const q = v => { v = String(v || ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return [['Answer', 'Type', 'Name', 'Phone', 'Email', 'Moving date', 'From', 'To', 'Home', 'Guide price'], ...rows.filter(r => r.kind !== 'Junk').map(r => [r.when, r.kind, r.name, r.phone, r.email, r.date ? nice(new Date(r.date)) : '', r.from, r.to, r.home, r.guide])].map(r => r.map(q).join(',')).join('\n');
}
if (typeof module !== 'undefined') module.exports = { read, draft, addTo, samples, csv, nice, findDate };
