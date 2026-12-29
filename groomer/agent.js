/* Booking assistant for the sample groomer site.
   Reading the customer is one step (understand). Prices, free times and bookings are
   decided by plain code below it, so the assistant can never invent a price or a slot. */
const SHOP = {
  slots: ['09:00', '10:30', '12:00', '14:00', '15:30'],
  openDow: [2, 3, 4, 5, 6],
  closed: { '12-25': 'Christmas Day', '01-01': "New Year's Day" },
  services: {
    bath: { name: 'Bath and brush', min: 45, price: { small: 35, medium: 45, large: 60 } },
    groom: { name: 'Full groom', min: 90, price: { small: 55, medium: 70, large: 95 } },
    puppy: { name: 'Puppy first visit', min: 45, flat: 40 },
    nails: { name: 'Nail trim', min: 15, flat: 15 }
  }
};
// places already taken when the demo opens: weekday -> { slot: dog }
const TAKEN = {
  2: { '09:00': 'Olive', '12:00': 'Rufus' }, 3: { '10:30': 'Maple', '14:00': 'Ziggy', '15:30': 'Dot' },
  4: { '09:00': 'Bruno' }, 5: { '09:00': 'Nell', '10:30': 'Otto', '14:00': 'Fig' },
  6: { '09:00': 'Pip', '10:30': 'Daisy', '12:00': 'Hugo', '15:30': 'Lola' }
};
const BREEDS = {
  small: ['chihuahua', 'pug', 'shih tzu', 'yorkie', 'yorkshire terrier', 'pomeranian', 'maltese', 'dachshund', 'sausage dog', 'bichon', 'toy poodle', 'miniature poodle', 'mini poodle', 'cavapoo', 'maltipoo', 'jack russell', 'westie', 'havanese', 'cavalier'],
  medium: ['cocker spaniel', 'spaniel', 'cockapoo', 'beagle', 'french bulldog', 'frenchie', 'bulldog', 'border collie', 'collie', 'whippet', 'corgi', 'staffie', 'schnauzer', 'kelpie', 'shiba'],
  large: ['labradoodle', 'goldendoodle', 'golden retriever', 'retriever', 'labrador', 'lab', 'german shepherd', 'alsatian', 'husky', 'standard poodle', 'rottweiler', 'boxer', 'doberman', 'great dane', 'bernese', 'dalmatian', 'newfoundland', 'malamute', 'samoyed', 'greyhound', 'akita']
};
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const cap = s => s.replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase());
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayName = s => { const d = toDate(s); return cap(DAYS[d.getDay()]) + ' ' + d.getDate() + ' ' + cap(MONTHS[d.getMonth()]).slice(0, 3); };
const clock = t => { let [h, m] = t.split(':').map(Number); const p = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return h + ':' + pad(m) + ' ' + p; };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];

function newState() { return { f: {}, ask: null, bookings: [], misses: 0, seq: 1 }; }

/* ---- the diary ---- */
function closedWhy(day) {
  const d = toDate(day), h = SHOP.closed[day.slice(5)];
  if (h) return h;
  return SHOP.openDow.includes(d.getDay()) ? '' : cap(DAYS[d.getDay()]) + 's';
}
function takenBy(st, day, t) {
  const b = st.bookings.find(b => b.day === day && b.time === t);
  if (b) return b.dog;
  return (TAKEN[toDate(day).getDay()] || {})[t] || '';
}
function free(st, day, now, part) {
  if (closedWhy(day)) return [];
  const today = iso(now), nowMin = now.getHours() * 60 + now.getMinutes();
  return SHOP.slots.filter(t => !takenBy(st, day, t) && (day > today || (day === today && mins(t) > nowMin + 30)) &&
    (!part || (part === 'morning') === (mins(t) < 720)));
}
function nextDays(st, now, n, part, from) {
  const out = []; let d = from ? toDate(from) : now;
  for (let i = 0; i < 28 && out.length < n; i++) { const s = iso(addDays(d, i)); if (free(st, s, now, part).length) out.push(s); }
  return out;
}
const needsSize = s => s && !SHOP.services[s].flat;
function price(s, size) { const v = SHOP.services[s]; return v.flat || (size ? v.price[size] : 0); }

/* ---- reading one message ---- */
function understand(raw, now, ask) {
  const o = {}; let t = ' ' + raw.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
  const mail = t.match(/[\w.+-]+@[\w-]+\.[\w.]+/); if (mail) { o.phone = mail[0].replace(/\.$/, ''); t = t.replace(mail[0], ' '); }
  const ph = t.match(/\+?\(?\d[\d\s().-]{5,}\d/); if (ph && ph[0].replace(/\D/g, '').length >= 7) { o.phone = ph[0].trim(); t = t.replace(ph[0], ' '); }
  o.t = t;
  const w = t.match(/(\d+(?:\.\d+)?)\s*(kgs?|kilos?|lbs?|pounds?)\b/);
  if (w) { const kg = +w[1] * (/^k/.test(w[2]) ? 1 : 0.4536); o.size = kg <= 10 ? 'small' : kg <= 25 ? 'medium' : 'large'; t = t.replace(w[0], ' '); }
  const m2 = t.match(/(\d+)\s*(?:months?|weeks?|wks?)\s*old/); if (m2) { t = t.replace(m2[0], ' puppy '); }
  // service
  if (/\bnails?\b|\bclaws?\b/.test(t) && !/groom|bath|wash|haircut/.test(t)) o.service = 'nails';
  else if (/\bpupp(y|ies)\b/.test(t)) o.service = 'puppy';
  else if (/\b(groom|grooming|haircut|hair cut|trim|trimmed|clip|clipped|full works)\b/.test(t)) o.service = 'groom';
  else if (/\b(bath|bathe|wash|washed|shampoo|brush|de-?shed(ding)?)\b/.test(t)) o.service = 'bath';
  // size
  if (!o.size) {
    let best = '';
    for (const s in BREEDS) for (const b of BREEDS[s]) if (b.length > best.length && new RegExp('\\b' + b + 's?\\b').test(t)) { best = b; o.size = s; o.breed = b; }
    if (!o.size) o.size = /\b(small|little|tiny|toy)\b/.test(t) ? 'small' : /\b(medium|mid[- ]?sized?|average)\b/.test(t) ? 'medium' : /\b(large|big|huge|giant)\b/.test(t) ? 'large' : undefined;
  }
  // day
  const today = iso(now); let m;
  if (/\bday after tomorrow\b/.test(t)) o.day = iso(addDays(now, 2));
  else if (/\b(tomorrow|tmrw|tmr)\b/.test(t)) o.day = iso(addDays(now, 1));
  else if (/\b(today|tonight)\b/.test(t)) o.day = today;
  else if (/\bweekend\b/.test(t)) o.day = iso(addDays(now, (6 - now.getDay() + 7) % 7));
  else if ((m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?(?: of)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/)) || (m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?\b/))) {
    const n = +(/\d/.test(m[1]) ? m[1] : m[2]), mo = MONTHS.findIndex(x => x.startsWith(/\d/.test(m[1]) ? m[2] : m[1]));
    let d = new Date(now.getFullYear(), mo, n); if (iso(d) < today) d = new Date(now.getFullYear() + 1, mo, n);
    if (d.getDate() === n) o.day = iso(d); else o.badDay = true;
    t = t.replace(m[0], ' ');
  } else {
    m = t.match(/\b(next |this )?(sun|mon|tue|tues|wed|weds|thu|thur|thurs|fri|sat|sunday|monday|tuesday|wednesday|thursday|friday|saturday)s?\b/);
    if (m && !(m[2] === 'sun' && !/\bsun\b/.test(t))) {
      const k = DAYS.findIndex(d => d.startsWith(m[2].slice(0, 3))); let n = (k - now.getDay() + 7) % 7;
      if (m[1] === 'next ' && n < 7 - ((now.getDay() + 6) % 7)) n += 7;  // "next Friday" = the one in next week
      o.day = iso(addDays(now, n)); o.dowOnly = true;
    }
  }
  // time
  if ((m = t.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.?|p\.m\.?)(?![a-z])/)) || (m = t.match(/\b(\d{1,2})[:.](\d{2})\b/)) || (m = t.match(/\b(?:at|around|about|by|after|before|from)\s+(\d{1,2})(?!\d|\s*(?:dogs?|weeks?|months?|years?))\b/)) || (ask === 'time' && (m = t.match(/^\s*(\d{1,2})\s*(?:o'?clock)?\s*(?:please)?\s*$/)))) {
    let h = +m[1]; const mi = +(m[2] || 0), p = (m[3] || '')[0];
    if (p === 'p' && h < 12) h += 12; if (p === 'a' && h === 12) h = 0; if (!p && h < 8) h += 12;
    if (h < 24 && mi < 60) { o.time = pad(h) + ':' + pad(mi); if (/\bafter\b|\bfrom\b/.test(t)) o.rel = 'after'; if (/\bbefore\b|\bby\b/.test(t)) o.rel = 'before'; }
  } else if (/\b(noon|midday)\b/.test(t)) o.time = '12:00';
  else if (/\bmorning\b/.test(t) && !/good morning/.test(t)) o.part = 'morning';
  else if (/\bafternoon\b/.test(t) && !/good afternoon/.test(t)) o.part = 'afternoon';
  // names
  const N = "([\\p{L}][\\p{L}'-]{1,18})", src = raw.replace(/[’`]/g, "'");
  m = src.match(new RegExp("(?:dog|puppy|pup|he|she|his|her|their|dog's|labrador|spaniel|poodle|pug)(?:'s| is|s)?(?: name)?(?: is|'s)? (?:called|named|name is) " + N, 'iu')) || src.match(new RegExp("(?:his|her|dog's|dogs|puppy's) name(?: is|'s) " + N, 'iu')) || src.match(new RegExp('\\b(?:called|named) ' + N, 'iu'));
  if (m) o.dog = cap(m[1]);
  m = src.match(new RegExp("\\b(?:my name is|my name's|this is|i am|i'm) (\\p{Lu}[\\p{L}'-]{1,18}(?: \\p{Lu}[\\p{L}'-]{1,18})?)", 'u')) || src.match(new RegExp("\\bmy name(?: is|'s) " + N, 'iu'));
  if (m) o.owner = cap(m[1]);
  o.yes = /^\s*(y|yes|yeah|yep|yup|sure|ok|okay|correct|perfect|great|please do|go ahead|confirm|book it|sounds good|that works|looks good|yes please)\b/.test(t);
  o.no = /^\s*(n|no|nope|nah|not yet|wrong|incorrect|not right)\b/.test(t);
  o.q = /\?|^\s*(what|when|where|how|do|does|is|are|can|could|will|which|who|why)\b/.test(t);
  return o;
}

/* ---- fixed answers: only what the shop has written down ---- */
const FAQ = [
  [/\b(cats?|kittens?|rabbits?)\b/, "We only look after dogs, sorry. Cats need a quieter room than ours."],
  [/\b(open|opening|hours|close|closing)\b/, 'We open Tuesday to Saturday, 9 AM to 5 PM. Closed on Sundays and Mondays.'],
  [/\b(where|address|located|location|parking|park|directions)\b/, "We're at 14 Canal Row, with two parking spaces behind the shop."],
  [/\b(vaccin\w*|jabs?|shots)\b/, 'Dogs need to be up to date with their vaccinations. Puppies can come two weeks after their second one.'],
  [/\b(pay|payment|cards?|cash|deposit)\b/, 'You pay in the shop after the visit, by card or cash. There is no deposit.'],
  [/\b(how long|take long|duration|pick (him|her|them) up)\b/, 'A bath and brush takes 45 minutes, a full groom 90, a puppy visit 45 and a nail trim 15.'],
  [/\b(cancellation|cancel(l?ing)? policy|late)\b/, 'You can move or cancel free of charge up to 24 hours before. If you are more than 20 minutes late we may need a new time.'],
  [/\b(stay|watch|wait with|leave (him|her|my dog|them))\b/, 'You can stay for puppy visits. For the others, most dogs settle faster once their person has left.'],
  [/\b(what('s| is) included|include[sd]?|difference)\b/, 'A bath and brush is a wash, blow-dry and brush out. A full groom adds a haircut, nails and ears.'],
  [/\b(shampoo|products|allerg\w*|sensitive)\b/, 'We use a plain oat shampoo with no perfume. You are welcome to bring your own.']
];
function priceLine() {
  const s = SHOP.services;
  return 'Bath and brush is $35 small, $45 medium, $60 large. A full groom is $55, $70 or $95. A puppy visit is $40 and a nail trim $15.';
}

/* ---- the conversation ---- */
function respond(st, raw, now) {
  const say = [], events = []; let chips = [];
  const o = understand(raw, now, st.ask), t = o.t, f = st.f, before = JSON.stringify(f);
  const done = () => ({ say, chips, events });
  const ticket = (why, urgent) => { events.push({ type: 'ticket', why, urgent: !!urgent, phone: o.phone || f.phone || '', text: raw.slice(0, 200) }); };

  // 1. safety and people first
  if (/\b(bleed\w*|seizure|poison\w*|unconscious|collapsed|can'?t breathe|not breathing|choking|emergency)\b/.test(t)) {
    ticket('Possible emergency', true); say.push('That needs a vet, not a groomer. Please ring your nearest emergency vet now. I have flagged this to the shop as well.'); return done();
  }
  if (st.ask === 'ticketPhone') {
    if (o.phone) { f.phone = o.phone; events.push({ type: 'ticketPhone', phone: o.phone }); st.ask = null; say.push('Thanks. Someone from the shop will ring you on ' + o.phone + '.'); chips = ['Book a visit', 'See prices']; return done(); }
    if (o.no) { st.ask = null; say.push('No problem. What else can I do?'); chips = ['Book a visit', 'See prices']; return done(); }
  }
  if (/\b(bites?|bitten|biting|aggressive|snaps?|attack\w*|muzzle|matted|infection|infected|wound|stitches|surgery|lump|rash|sore|pregnant|nervous|anxious|scared|fearful|reactive)\b/.test(t)) {
    take(); ticket('Needs a groomer to decide', false); st.ask = f.phone ? null : 'ticketPhone';
    say.push("I'd like one of the groomers to look at that before we book, so your dog is safe and comfortable. " + (f.phone ? 'They will ring you on ' + f.phone + '.' : 'What number can they ring you on?')); return done();
  }
  if (/\b(human|real person|someone real|speak to|talk to|call me|ring me|manager|complain\w*|refund)\b/.test(t)) {
    if (o.phone) f.phone = o.phone;
    ticket(/complain|refund/.test(t) ? 'Complaint' : 'Asked for a person', /complain|refund/.test(t)); st.ask = f.phone ? null : 'ticketPhone';
    say.push(f.phone ? 'Of course. Someone from the shop will ring you on ' + f.phone + '.' : 'Of course. What number should they ring?'); return done();
  }
  if (/\b(robot|bot|a person|an ai|chatgpt|are you real)\b/.test(t)) { say.push("I'm the shop's booking assistant, a computer program. I can check times, prices and book you in, or get a person to ring you."); return again(); }

  // 2. bookings already made
  const last = st.bookings[st.bookings.length - 1];
  if (st.ask === 'cancelSure') {
    if (o.yes) { st.bookings = st.bookings.filter(b => b !== last); st.ask = null; events.push({ type: 'cancel', b: last }); say.push('Done. ' + last.dog + "'s visit on " + dayName(last.day) + ' is cancelled and the place is free again.'); chips = ['Book a new visit']; return done(); }
    st.ask = null; say.push("I've left the booking as it was."); return done();
  }
  if (/\b(cancel|call off)\b/.test(t) && !/policy|can i cancel/.test(t)) {
    if (last) { st.ask = 'cancelSure'; say.push('Cancel ' + last.dog + "'s " + SHOP.services[last.service].name.toLowerCase() + ' on ' + dayName(last.day) + ' at ' + clock(last.time) + '?'); chips = ['Yes, cancel it', 'No, keep it']; return done(); }
    if (Object.keys(f).length) { st.f = {}; st.ask = null; say.push("All right, I've dropped that. Nothing was booked."); chips = ['Start again', 'See prices']; return done(); }
    say.push("I can't see a booking made in this chat. If you booked another way, the shop can find it for you."); chips = ['Ask a person to call me']; return done();
  }
  if (last && !st.ask && (/\b(move|reschedule|change|switch|different (day|time))\b/.test(t))) {
    st.f = { ...last, moving: last.id }; delete st.f.day; delete st.f.time; delete st.f.id; take(); say.push("Let's move " + last.dog + "'s visit."); return next();
  }
  if (/\b(another (dog|visit|booking)|second dog|other dog|book again|new visit|start again)\b/.test(t)) {
    st.f = { owner: f.owner || (last && last.owner), phone: f.phone || (last && last.phone) }; take(); return next();
  }

  // 3. yes or no to the read-back
  if (st.ask === 'confirm') {
    take();
    const changed = JSON.stringify(st.f) !== before;
    if (!changed && o.yes) return book();
    if (!changed && (o.no || /change/.test(t))) {
      if (/day|time|date/.test(t)) { if (/day|date/.test(t)) delete st.f.day; delete st.f.time; delete st.f.part; return next(); }
      if (/service/.test(t)) { delete st.f.service; return next(); }
      st.ask = 'what'; say.push('What should I change?'); chips = ['The day or time', 'The service', "The dog's name", 'My phone number']; return done();
    }
    if (changed) { say.push('Changed.'); return next(); }
  }
  if (st.ask === 'what') {
    take();
    if (JSON.stringify(st.f) === before) {
      if (/day|time|date/.test(t)) { if (/day|date/.test(t)) delete st.f.day; delete st.f.time; delete st.f.part; }
      else if (/service/.test(t)) delete st.f.service; else if (/dog/.test(t)) delete st.f.dog; else if (/phone|number/.test(t)) delete st.f.phone; else if (/name/.test(t)) delete st.f.owner; else if (/size/.test(t)) { delete st.f.size; }
    }
    return next();
  }

  // 4. questions
  const asksPrice = /\b(price|prices|pricing|cost|costs|how much|charge|fee|rates?|quote)\b/.test(t);
  if (asksPrice) {
    take(); const s = st.f.service, z = st.f.size;
    if (s && (z || !needsSize(s))) say.push(SHOP.services[s].name + (needsSize(s) ? ' for a ' + z + ' dog' : '') + ' is $' + price(s, z) + '.');
    else if (s) { const p = SHOP.services[s].price; say.push(SHOP.services[s].name + ' is $' + p.small + ' for a small dog, $' + p.medium + ' for medium and $' + p.large + ' for large.'); }
    else say.push(priceLine());
    if (!st.ask || st.ask === 'offer') { st.ask = 'offer'; say[say.length - 1] += ' Shall I find you a time?'; chips = ['Yes, find a time', 'What is included?']; return done(); }
    return again();
  }
  if (!(st.ask === 'dog' || st.ask === 'owner') || o.q) {
    const hit = FAQ.find(([re]) => re.test(t));
    const booky = o.day || (o.service && /\b(book|need|want|like|get|have)\b/.test(t));
    if (hit && !(booky && !/\b(cats?|kittens?|rabbits?|vaccin\w*|parking|address|pay)\b/.test(t))) { take(); say.push(hit[1]); return again(); }
  }

  // 5. small talk
  if (/^\s*(hi|hey|hello|hiya|good (morning|afternoon|evening))\b[\s!.,a-z]{0,8}$/.test(t)) { say.push('Hello! I can book a visit, check a price or answer a question.'); return again(); }
  if (/\b(thanks|thank you|cheers|bye)\b/.test(t) && !o.service && !o.day) { say.push(st.ask ? "You're welcome." : "You're welcome. See you soon!"); return st.ask ? again() : done(); }

  // 6. booking details
  if (st.ask === 'offer' && o.no) { st.ask = null; say.push('No problem. Ask me anything else.'); return done(); }
  take();
  const learned = JSON.stringify(st.f) !== before;
  if (o.badDay) { say.push("That date doesn't exist. Which day did you mean?"); st.ask = 'day'; return next(true); }
  if (learned || (st.ask === 'size' && /\bpoodle/.test(t)) || (st.ask === 'offer' && o.yes) || /\b(book|booking|appointment|slot|availab\w*|find a time|visit|when can)\b/.test(t)) { st.misses = 0; return next(); }
  // 7. not understood: say so, and hand over the second time
  st.misses++;
  if (st.misses >= 2) { st.misses = 0; say.push("I'm not sure about that one, and I'd rather not guess. I can have someone from the shop ring you."); chips = ['Ask a person to call me', st.ask ? 'Carry on booking' : 'Book a visit']; return done(); }
  say.push("Sorry, I didn't catch that."); return again();

  /* helpers that share this message's state */
  function take() {
    const f = st.f, clean = raw.trim().replace(/[.!,]+$/, '');
    if (o.service && !(f.service === 'puppy' && o.service !== 'nails' && st.ask && st.ask !== 'service' && st.ask !== 'what' && st.ask !== 'confirm')) f.service = o.service;
    if (o.size) f.size = o.size; if (o.breed) f.breed = o.breed;
    if (o.day && o.day !== f.day) { f.day = o.day; if (!o.time) { delete f.time; } }
    if (o.time) { f.time = o.time; f.rel = o.rel; delete f.part; } if (o.part) { f.part = o.part; if (f.time) delete f.time; }
    if (st.ask === 'time' && f.only && o.yes && !o.time && !o.part && !o.day) f.time = f.only;
    if (o.time || o.part || o.day || f.time) delete f.only;
    if (o.phone) f.phone = o.phone; if (o.dog) f.dog = o.dog; if (o.owner) f.owner = o.owner;
    const plain = !o.q && !o.phone && clean.split(/\s+/).length <= 4 && /^[\p{L}' .-]+$/u.test(clean) && !/^(yes|no|ok|okay|sure|hello|hi|carry on.*|book.*|ask .*)$/i.test(clean) && !/\b(know|skip|rather|why|later|dunno)\b/i.test(clean);
    if (st.ask === 'dog' && !o.dog && plain) f.dog = cap(clean.replace(/^(it'?s|it is|he'?s|she'?s|he is|she is|his name is|her name is)\s+/i, ''));
    if (st.ask === 'owner' && !o.owner && plain) f.owner = cap(clean.replace(/^(it'?s|it is|i'?m|i am|my name is|this is)\s+/i, ''));
    // a dog called Pug or an owner called May must not rewrite the booking
    if (st.ask === 'dog' || st.ask === 'owner') { const b = JSON.parse(before); if (plain) for (const k of ['service', 'size', 'breed', 'day', 'time', 'part']) { if (b[k] === undefined) delete f[k]; else f[k] = b[k]; } }
  }
  function again() { if (st.ask && st.ask !== 'offer') return next(true); if (!chips.length) chips = ['Book a visit', 'See prices', 'Opening hours']; return done(); }

  function next(repeat) {
    const f = st.f, S = SHOP.services;
    if (!f.service) { st.ask = 'service'; say.push('What does your dog need?'); chips = ['Bath and brush', 'Full groom', 'Puppy first visit', 'Nail trim']; return done(); }
    if (needsSize(f.service) && !f.size) { st.ask = 'size'; if (/\bpoodle/.test(t)) { say.push('Poodles come in every size. Is yours a toy, miniature or standard?'); chips = ['Toy poodle', 'Miniature poodle', 'Standard poodle']; return done(); } say.push('How big is your dog? A breed or a weight works too.'); chips = ['Small, up to 10 kg', 'Medium, 10 to 25 kg', 'Large, over 25 kg']; return done(); }
    const last4w = iso(addDays(now, 28)), today = iso(now);
    if (f.day) {
      const why = closedWhy(f.day);
      if (f.day > last4w) { say.push('I can only book four weeks ahead.'); delete f.day; }
      else if (why) { say.push("We're closed on " + why + '.'); const back = iso(addDays(toDate(f.day), -2)), from = back > today ? back : today; delete f.day; const d = nextDays(st, now, 3, f.part, from); st.ask = 'day'; say.push('The nearest days with space are ' + list(d.map(dayName)) + '.'); chips = d.map(dayName); return done(); }
      else if (!free(st, f.day, now).length) { say.push(dayName(f.day) + (f.day === today ? ' has no places left.' : ' is full.')); const from = f.day; delete f.day; delete f.time; const d = nextDays(st, now, 3, f.part, from); st.ask = 'day'; say.push('I have space on ' + list(d.map(dayName)) + '.'); chips = d.map(dayName); return done(); }
    }
    if (!f.day) { st.ask = 'day'; const d = nextDays(st, now, 4, f.part); say.push('Which day suits you?'); chips = d.map(dayName); return done(); }
    if (f.time && (f.rel || !free(st, f.day, now).includes(f.time))) {
      const all = free(st, f.day, now), want = mins(f.time);
      let near = f.rel === 'after' ? all.filter(x => mins(x) >= want) : f.rel === 'before' ? all.filter(x => mins(x) <= want) : all.slice().sort((a, b) => Math.abs(mins(a) - want) - Math.abs(mins(b) - want)).slice(0, 2).sort();
      const none = !near.length; if (none) near = all;
      const real = SHOP.slots.includes(f.time);
      say.push(none ? "I don't have a place then on " + dayName(f.day) + ', but I have ' + list(near.map(clock)) + '.' : f.rel ? 'On ' + dayName(f.day) + ' I have ' + list(near.map(clock)) + '.' : (real ? clock(f.time) + ' is taken on ' : 'We have no visit starting at ' + clock(f.time) + ' on ') + dayName(f.day) + '. The nearest is ' + list(near.map(clock)) + '.');
      delete f.time; delete f.rel; f.only = near.length === 1 ? near[0] : undefined; st.ask = 'time'; chips = near.map(clock); return done();
    }
    if (!f.time) {
      let s = free(st, f.day, now, f.part);
      if (!s.length) { say.push('No ' + f.part + ' places on ' + dayName(f.day) + '.'); s = free(st, f.day, now); }
      st.ask = 'time'; f.only = s.length === 1 ? s[0] : undefined; say.push('On ' + dayName(f.day) + ' I have ' + list(s.map(clock)) + (s.length > 1 ? '. Which one?' : ' left. Does that suit you?')); chips = s.map(clock); return done();
    }
    if (!f.dog) { st.ask = 'dog'; say.push((repeat ? '' : clock(f.time) + ' on ' + dayName(f.day) + ' is free. ') + "What's your dog's name?"); return done(); }
    if (!f.owner) { st.ask = 'owner'; say.push('And your name?'); return done(); }
    if (!f.phone) { st.ask = 'phone'; say.push('What number should we text the confirmation to?'); return done(); }
    st.ask = 'confirm';
    say.push((f.moving ? 'Move ' + f.dog + "'s " + S[f.service].name.toLowerCase() + ' to ' : S[f.service].name + ' for ' + f.dog + ', ') + dayName(f.day) + ' at ' + clock(f.time) + ', $' + price(f.service, f.size) + '. Is that right?');
    chips = [f.moving ? 'Yes, move it' : 'Yes, book it', 'Change something']; return done();
  }
  function book() {
    const f = st.f;
    if (!free(st, f.day, now).includes(f.time)) { say.push('That place has just gone, sorry.'); delete f.time; return next(); }
    const b = { id: f.moving || st.seq++, service: f.service, size: f.size, dog: f.dog, owner: f.owner, phone: f.phone, day: f.day, time: f.time, price: price(f.service, f.size) };
    if (f.moving) st.bookings = st.bookings.filter(x => x.id !== f.moving);
    st.bookings.push(b); events.push({ type: f.moving ? 'moved' : 'booked', b });
    st.f = { owner: f.owner, phone: f.phone }; st.ask = null; st.misses = 0;
    say.push((f.moving ? 'Moved. ' : 'Booked. ') + 'See you and ' + b.dog + ' on ' + dayName(b.day) + ' at ' + clock(b.time) + '.');
    chips = ['Move it', 'Cancel it', 'Book another dog']; return done();
  }
}
if (typeof module !== 'undefined') module.exports = { respond, newState, SHOP, free, iso, addDays, dayName, clock, takenBy, closedWhy, price, needsSize };
