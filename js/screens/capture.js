/* ============================================================
   Screen: Voice Capture — the hero flow.
   Speak → transcript → AI extracts field-wise data (name, mobile,
   recognised Contact/Donor ID, message, action/task, seva, pledge)
   → review/edit → Save for later OR Post (AI backend review →
   ingested into CRM / knowledge graph, or flagged for human review).
   Voice is SIMULATED in this prototype (real app: device STT + Gemini).
   ============================================================ */
App.screens['capture'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  var state = null; // per-visit flow state

  function freshState(query) {
    return { phase: 'idle', sec: 0, timer: null, transcript: '', fields: null, scenario: null,
      linkContactId: (query && query.contact) || null };
  }

  /* ---------- simulated voice scenarios (entities resolved against live data) ---------- */
  function scenarios() {
    var s = store.get();
    var hero = s.contacts.find(function (c) { return c.hero; }) || s.contacts[0];
    var donor = s.contacts.filter(function (c) { return c.donorId && !c.hero && !c.consent.dnd; })[2] || hero;
    var yatri = s.contacts.filter(function (c) { return c.yatriId && !c.consent.dnd; })[1] || donor;
    return [
      { key: 'pledge', label: 'Existing donor pledge', contact: hero,
        transcript: 'Just met ' + hero.name + ' at his office in ' + hero.city + '. He is happy to sponsor the Maha Abhishekam seva for Janmashtami — eleven thousand rupees. Please send him the payment link on WhatsApp and set a follow-up call for Friday six PM. He also asked about the 80G receipt for last time.',
        fields: function (c) { return { name: c.name, mobile: c.mobile, matchedContactId: c.id, matchedDonorId: c.donorId, matchConfidence: 0.96, seva: 'Festival Seva (Abhishekam)', pledgeInr: 11000, campaignId: 'CMP-J26', message: 'Will sponsor Maha Abhishekam ₹11,000. Wants WhatsApp payment link + 80G receipt query from last donation.', action: { type: 'Send WhatsApp payment link + schedule follow-up call', due: 'Friday 6:00 PM', priority: 'High' }, location: c.city }; } },
      { key: 'new', label: 'New contact met', contact: null,
        transcript: 'Met a new gentleman at the gated community satsang — Suresh Menon, number nine eight eight six six five four three two one. Works in IT, family of four. Very interested in Gau Seva monthly donation, maybe five thousand one hundred per month. Create his contact and plan a home visit next Tuesday evening.',
        fields: function () { return { name: 'Suresh Menon', mobile: '+91 98866 54321', matchedContactId: null, matchedDonorId: null, matchConfidence: 0, seva: 'Gau Seva (monthly)', pledgeInr: 5100, campaignId: 'CMP-GAU', message: 'New IT professional, family of four, met at gated-community satsang. Keen on monthly Gau Seva ~₹5,100.', action: { type: 'Create contact + plan home visit', due: 'Next Tuesday evening', priority: 'Medium' }, location: 'Gated community satsang' }; } },
      { key: 'yatra', label: 'Yatra interest note', contact: yatri,
        transcript: 'Spoke with ' + yatri.name + ' after the class. The family wants to join the Vrindavan Kartik Yatra, two seniors and one child, needs the brochure and the early-bird price. Send the Yatra brochure on WhatsApp and call back tomorrow morning.',
        fields: function (c) { return { name: c.name, mobile: c.mobile, matchedContactId: c.id, matchedDonorId: c.donorId || null, matchConfidence: 0.91, seva: 'Vrindavan Kartik Yatra', pledgeInr: null, campaignId: 'CMP-VRJ', message: 'Family of 2 seniors + 1 child interested in Kartik Yatra; wants brochure + early-bird price.', action: { type: 'WhatsApp Yatra brochure + callback', due: 'Tomorrow 10:00 AM', priority: 'High' }, location: c.city }; } },
      { key: 'vague', label: 'Unclear identity (flags for review)', contact: donor,
        transcript: 'Somebody near the book table — I think it was ' + donor.name.split(' ')[0] + ' or his brother — mentioned wanting to do Annadaan for his father\'s remembrance day next month. I did not get the number. Check with the temple desk who it was.',
        fields: function (c) { return { name: c.name.split(' ')[0] + ' (?)', mobile: null, matchedContactId: null, matchedDonorId: null, matchConfidence: 0.41, seva: 'Annadaan (remembrance)', pledgeInr: null, campaignId: 'CMP-ANN', message: 'Annadaan intent for father\'s remembrance next month; identity + mobile unconfirmed.', action: { type: 'Verify identity via temple desk', due: 'This week', priority: 'Medium' }, location: 'Temple book table' }; } }
    ];
  }

  /* ---------- render by phase ---------- */
  function render(params, query) {
    if (!state || state.done) state = freshState(query);
    if (query && query.contact) state.linkContactId = query.contact;
    var wrap = el('div#cap-wrap');
    draw(wrap);
    return wrap;
  }

  function draw(wrap) {
    U.clear(wrap);
    if (state.phase === 'idle') wrap.appendChild(idle());
    else if (state.phase === 'rec') wrap.appendChild(recording(wrap));
    else if (state.phase === 'transcribing') wrap.appendChild(transcribing());
    else if (state.phase === 'review') wrap.appendChild(review(wrap));
    else if (state.phase === 'posting') wrap.appendChild(posting());
    else if (state.phase === 'result') wrap.appendChild(result());
  }
  function redraw() { var w = U.$('#cap-wrap'); if (w) draw(w); }

  function idle() {
    var linked = state.linkContactId ? store.contact(state.linkContactId) : null;
    return el('div', {}, [
      el('div.vc-stage', {}, [
        el('div', { text: 'VOICE CAPTURE', style: { fontSize: '10.5px', fontWeight: 800, letterSpacing: '.12em', color: '#a9aede' } }),
        linked ? el('div.mt8', {}, ui.badge('Linked to ' + linked.name, 'saffron')) : null,
        el('button.vc-mic', { onclick: startRec, 'aria-label': 'Start recording' }, '🎙️'),
        el('div.vc-hint', { text: 'Tap and speak — the person you met, their number, what they want, the seva, and what you will do next. AI files the rest.' })
      ]),
      ui.note('violet', '<b>Prototype:</b> the microphone is simulated — tapping it plays a realistic field scenario. In the real app this is device speech-to-text + Gemini extraction.', '🎙️'),
      ui.sect('Or type instead'),
      el('div.card', {}, [
        el('textarea.inp#cap-typed', { placeholder: 'Type the note… e.g. "Met Suresh Menon, 98866 54321, wants monthly Gau Seva, visit him Tuesday."' }),
        el('button.btn.acc.blk.mt8', { onclick: function () { var t = U.$('#cap-typed').value.trim(); if (!t) { ui.toast({ kind: 'warn', msg: 'Type a note first.' }); return; } typedFlow(t); } }, '✨ Extract from text')
      ]),
      ui.sect('Recent captures', 'Queue →', function () { router.go('/queue'); }),
      el('div.card.flat', {}, (store.get().captures || []).slice(0, 2).map(function (c) {
        return ui.li({ icon: '🎙️', iconBg: 'var(--violet-50)', title: (c.fields || {}).name || 'Voice note', sub: U.ago(c.ts), badge: ui.statusBadge(c.status), onClick: function () { router.go('/queue'); }, chev: true });
      }))
    ]);
  }

  function startRec() {
    state.phase = 'rec'; state.sec = 0;
    // pick scenario: linked contact → prefer matching one; else rotate deterministically by count
    var sc = scenarios();
    if (state.linkContactId) {
      var lc = store.contact(state.linkContactId);
      state.scenario = sc[0]; // pledge shape
      state.scenario = JSON.parse(JSON.stringify({ key: 'linked' }));
      var base = sc[0];
      state.scenario.transcript = 'Visited ' + lc.name + ' in ' + lc.city + '. ' + (lc.donorId ? 'He will continue his seva and asked for the payment link on WhatsApp; follow up day after tomorrow.' : 'Interested to start seva; send details on WhatsApp and call back this weekend.');
      state.scenario.fieldsResolved = { name: lc.name, mobile: lc.mobile, matchedContactId: lc.id, matchedDonorId: lc.donorId || null, matchConfidence: 0.97, seva: lc.donorId ? 'Continue seva' : 'New seva interest', pledgeInr: lc.donorId ? 5100 : null, campaignId: lc.campaignId || 'CMP-ANN', message: 'Visit note captured in the field.', action: { type: 'WhatsApp details + follow-up', due: 'In 2 days', priority: 'Medium' }, location: lc.city };
    } else {
      var n = (store.get().captures || []).length;
      var pick = sc[n % sc.length];
      state.scenario = { key: pick.key, transcript: pick.transcript, fieldsResolved: pick.fields(pick.contact) };
    }
    redraw();
    state.timer = setInterval(function () { state.sec++; var t = U.$('#vc-t'); if (t) t.textContent = fmt(state.sec); if (state.sec >= 8) stopRec(); }, 450);
  }
  function fmt(s) { return '0:' + (s < 10 ? '0' : '') + s; }
  function stopRec() {
    clearInterval(state.timer);
    state.phase = 'transcribing'; redraw();
    setTimeout(function () {
      state.transcript = state.scenario.transcript;
      state.fields = state.scenario.fieldsResolved;
      state.phase = 'review'; redraw();
    }, 1200);
  }
  function typedFlow(text) {
    state.phase = 'transcribing'; redraw();
    setTimeout(function () {
      state.transcript = text;
      // naive extraction demo for typed input: reuse "new contact" shape with the raw text as message
      var mob = (text.match(/(\+?\d[\d\s]{8,})/) || [])[1];
      var nameGuess = (text.match(/met\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i) || [])[1];
      var match = nameGuess ? store.get().contacts.find(function (c) { return c.name.toLowerCase().indexOf(nameGuess.toLowerCase().split(' ')[0]) > -1; }) : null;
      state.fields = { name: (match && match.name) || nameGuess || 'Unknown', mobile: (match && match.mobile) || (mob ? '+91 ' + mob.replace(/\s+/g, ' ').trim() : null),
        matchedContactId: match ? match.id : null, matchedDonorId: match ? match.donorId : null, matchConfidence: match ? 0.88 : (nameGuess ? 0.5 : 0.3),
        seva: /gau/i.test(text) ? 'Gau Seva' : /yatra/i.test(text) ? 'Yatra' : /anna/i.test(text) ? 'Annadaan' : 'General seva',
        pledgeInr: null, campaignId: null, message: text, action: { type: /visit/i.test(text) ? 'Plan visit' : 'Follow up', due: 'This week', priority: 'Medium' }, location: '' };
      state.phase = 'review'; redraw();
    }, 900);
  }

  function recording(wrap) {
    return el('div', {}, [
      el('div.vc-stage', {}, [
        el('div', { text: 'LISTENING…', style: { fontSize: '10.5px', fontWeight: 800, letterSpacing: '.12em', color: 'var(--saffron-400)' } }),
        el('button.vc-mic.rec', { onclick: stopRec, 'aria-label': 'Stop' }, '⏹'),
        el('div.vc-timer#vc-t', { text: fmt(state.sec) }),
        el('div.wave', {}, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return el('span', { style: { animationDelay: (i * 0.09) + 's' } }); })),
        el('div.vc-hint', { text: 'Speak naturally. Tap ⏹ when done.' })
      ])
    ]);
  }
  function transcribing() {
    return el('div', {}, [
      el('div.vc-stage', {}, [
        el('div.vc-mic.pulse', { style: { fontSize: '30px' }, text: '✨' }),
        el('div', { text: 'Transcribing & extracting…', style: { fontWeight: 700 } }),
        el('div.vc-hint', { text: 'Speech-to-text → entity match against CRM → field extraction (simulated Gemini).' })
      ])
    ]);
  }

  /* ---------- field-wise review ---------- */
  function review() {
    var f = state.fields;
    var matched = f.matchedContactId ? store.contact(f.matchedContactId) : null;
    function xf(icon, label, key, opts) {
      opts = opts || {};
      var input;
      if (opts.textarea) input = el('textarea.inp', { text: f[key] || '', oninput: function (e) { f[key] = e.target.value; } });
      else input = el('input.inp', { value: (key === 'pledgeInr' ? (f[key] != null ? f[key] : '') : (f[key] || '')), placeholder: opts.ph || '—', type: opts.num ? 'number' : 'text', oninput: function (e) { f[key] = opts.num ? (+e.target.value || null) : e.target.value; } });
      return el('div.xfield', {}, [
        el('span.xi', { text: icon }),
        el('div.xm', {}, [el('div.xl', { text: label }), input]),
        opts.conf != null ? el('span.conf', {}, ui.conf(opts.conf)) : null
      ]);
    }
    function xa() { // action / task compound field
      var a = f.action = f.action || { type: '', due: '', priority: 'Medium' };
      return el('div.xfield', {}, [
        el('span.xi', { text: '📋' }),
        el('div.xm', {}, [
          el('div.xl', { text: 'Action / task to be taken' }),
          el('input.inp', { value: a.type || '', oninput: function (e) { a.type = e.target.value; } }),
          el('div.grid2.mt8', {}, [
            el('input.inp', { value: a.due || '', placeholder: 'Due', oninput: function (e) { a.due = e.target.value; } }),
            el('select.inp', { onchange: function (e) { a.priority = e.target.value; } }, ['High', 'Medium', 'Low'].map(function (p) { var o = el('option', { value: p, text: p + ' priority' }); if (p === a.priority) o.selected = true; return o; }))
          ])
        ])
      ]);
    }
    return el('div', {}, [
      el('div.vc-transcript', {}, [
        el('div.tt', {}, [el('span', { text: '🗣️' }), 'Transcript', el('span', { style: { marginLeft: 'auto', color: 'var(--text-3)', fontWeight: 600, textTransform: 'none', letterSpacing: 0 }, text: (state.sec || 8) + 's audio' })]),
        el('div', { text: state.transcript }),
        el('button.btn.ghost.sm.mt8', { onclick: function () { state = freshState({}); redraw(); } }, '↺ Re-record')
      ]),
      /* identity match */
      matched
        ? el('div.match-card', {}, [ui.avatar(matched.name, matched.id), el('div.mm', {}, [el('b', { text: 'Recognised: ' + matched.name }), el('span', {}, [ui.idc(matched.id), ' ', matched.donorId ? ui.idc(matched.donorId) : '', ' · ' + matched.segment])]), ui.conf(f.matchConfidence)])
        : el('div.match-card.new', {}, [el('span.lv', { style: { background: 'var(--blue-500)' }, text: '＋' }), el('div.mm', {}, [el('b', { text: f.matchConfidence > 0.35 ? 'No confident CRM match' : 'New contact will be created' }), el('span', { text: 'A new Contact_ID is issued on ingestion (WF-006 identity rules apply)' })]), f.matchConfidence ? ui.conf(f.matchConfidence) : ui.badge('NEW', 'blue')]),
      /* extracted fields */
      ui.sect('Extracted — review & correct'),
      el('div.card', {}, [
        xf('👤', 'Name', 'name', { conf: matched ? f.matchConfidence : (f.name && f.name.indexOf('?') === -1 ? 0.85 : 0.4) }),
        xf('📱', 'Contact number', 'mobile', { ph: 'Not captured', conf: f.mobile ? 0.9 : 0.2 }),
        xf('🪔', 'Related seva', 'seva'),
        xf('₹', 'Pledge amount (₹)', 'pledgeInr', { num: true, ph: 'None mentioned' }),
        xf('💬', 'Message / note', 'message', { textarea: true }),
        xa(),
        xf('📍', 'Location', 'location', { ph: 'Where you met' })
      ]),
      ui.note('info', 'Post now and the <b>backend AI reviews it before ingesting</b> into the CRM & relationship graph — or save for later and review yourself first.', '🤖'),
      el('div.btnrow', {}, [
        el('button.btn.ghost', { onclick: function () { save('draft'); } }, '💾 Save for later'),
        el('button.btn.pri', { onclick: function () { save('post'); } }, '📤 Post to CRM')
      ]),
      el('button.btn.blk.mt8', { style: { border: 'none', color: 'var(--red-600)', background: 'transparent' }, onclick: function () { ui.confirm({ title: 'Discard capture?', message: 'The recording and extracted fields will be lost.', variant: 'dng', confirmLabel: 'Discard', onConfirm: function () { state = freshState({}); redraw(); } }); } }, 'Discard')
    ]);
  }

  /* ---------- save / post / AI review ---------- */
  function save(mode) {
    var s = store.get();
    var cap = { id: U.uid('CAP'), by: store.getSession().userId, ts: U.now().toISOString(), audioSec: state.sec || 8,
      transcript: state.transcript, fields: state.fields, status: mode === 'draft' ? 'draft' : 'pending_ai', aiReview: null };
    s.captures.unshift(cap);
    store.actions.audit(mode === 'draft' ? 'Saved voice capture (draft)' : 'Posted voice capture', 'data', cap.id, (state.fields.name || '') + ' · ' + (state.fields.seva || ''));
    if (mode === 'draft') { state.done = true; store.commit(); ui.toast({ kind: 'success', title: 'Saved to your queue', msg: 'Review and post when ready.' }); router.go('/queue'); return; }
    state.phase = 'posting'; state.capId = cap.id; redraw();
    setTimeout(function () { aiIngest(cap); }, 1600);
  }

  function aiIngest(cap) {
    var s = store.get(); var f = cap.fields;
    var ok = (f.matchConfidence >= 0.65 || f.matchedContactId) && f.mobile;
    var isNew = !f.matchedContactId && f.mobile && f.name && f.name.indexOf('?') === -1;
    if (isNew) ok = true;
    if (ok) {
      var contactId = f.matchedContactId;
      if (isNew) { // create contact through WF-006 identity rules
        contactId = 'CON-' + (100900 + s.contacts.length);
        s.contacts.unshift({ type: 'contact', id: contactId, name: f.name, mobile: f.mobile, email: '', city: f.location || 'Hyderabad', language: 'Telugu',
          source: 'field_capture', lastSource: 'field_capture', campaignId: f.campaignId, segment: 'New Lead', ownerId: cap.by,
          centerId: (store.currentUser() || {}).center || 'HYD', orgId: 'ORG-HKHT', consent: { dnd: false, optOut: false, channels: { call: true, whatsapp: true, sms: true, email: true } },
          createdDate: U.now().toISOString(), lastTouch: U.now().toISOString(), dqScore: 72, dupRisk: 12, donorId: null, yatriId: null, tags: ['field'], comments: [], history: [] });
        f.matchedContactId = contactId;
      }
      var c = store.contact(contactId);
      if (c) { c.comments = c.comments || []; c.comments.push({ by: cap.by, ts: U.now().toISOString(), text: '🎙️ Field note: ' + f.message }); c.lastTouch = U.now().toISOString(); }
      if (f.action && f.action.type) {
        s.tasks.unshift({ type: 'task', id: U.uid('TASK'), kind: 'Follow-up', contactId: contactId, contactName: f.name, callId: null,
          campaignId: f.campaignId, ownerId: cap.by, priority: f.action.priority || 'Medium', dueDate: U.hoursFromNow(f.action.priority === 'High' ? 24 : 72).toISOString(),
          status: 'Open', slaStatus: 'On track', createdAt: U.now().toISOString(), note: f.action.type + (f.action.due ? ' · ' + f.action.due : ''), centerId: (store.currentUser() || {}).center || 'HYD', deptId: 'DON' });
      }
      cap.status = 'ingested';
      cap.aiReview = { score: Math.round((f.matchConfidence || 0.8) * 100), notes: (isNew ? 'New Contact_ID issued (' + contactId + '). ' : 'Matched to CRM record. ') + 'Note filed to relationship timeline' + (f.action && f.action.type ? ' + follow-up task created' : '') + (f.pledgeInr ? ' · pledge ₹' + f.pledgeInr + ' recorded' : '') + '.' };
      store.actions.audit('AI ingested voice capture', 'data', cap.id, contactId);
    } else {
      cap.status = 'needs_review';
      cap.aiReview = { score: Math.round((f.matchConfidence || 0.3) * 100), notes: 'Flagged: ' + (!f.mobile ? 'missing mobile number' : 'low-confidence identity match') + ' — a data steward must confirm before ingestion (WF-006 identity rule: no record without a resolved Contact_ID).' };
      store.actions.audit('Voice capture flagged for review', 'data', cap.id, 'AI confidence ' + Math.round((f.matchConfidence || 0) * 100) + '%');
    }
    state.phase = 'result'; state.resultCap = cap;
    store.commit();
  }

  function posting() {
    return el('div', {}, [el('div.vc-stage', {}, [
      el('div.vc-mic.pulse', { style: { fontSize: '30px' }, text: '🤖' }),
      el('div', { text: 'Backend AI reviewing…', style: { fontWeight: 700 } }),
      el('div.vc-hint', { text: 'Identity resolution → consent check → dedupe → ingest to CRM & relationship graph.' })
    ])]);
  }
  function result() {
    var cap = state.resultCap; var ok = cap.status === 'ingested';
    var c = cap.fields.matchedContactId ? store.contact(cap.fields.matchedContactId) : null;
    return el('div', {}, [
      el('div.card', { style: { textAlign: 'center', padding: '26px 16px' } }, [
        el('div', { text: ok ? '✅' : '🔍', style: { fontSize: '44px' } }),
        el('h2', { text: ok ? 'Ingested into CRM' : 'Held for human review', style: { fontSize: '19px', marginTop: '8px' } }),
        el('div.t-sm.mut.mt8', { text: cap.aiReview.notes }),
        el('div.mt12', {}, [ui.badge('AI score ' + cap.aiReview.score + '%', ok ? 'green' : 'amber'), ' ', ui.idc(cap.id)])
      ]),
      ok && c ? el('div.card.flat', {}, [ui.li({ avatarName: c.name, avatarId: c.id, title: c.name, sub: c.id + (c.donorId ? ' · ' + c.donorId : '') + ' · view updated record', onClick: function () { state = freshState({}); router.go('/contact/' + c.id); } })]) : null,
      el('div.btnrow.mt8', {}, [
        el('button.btn.ghost', { onclick: function () { state = freshState({}); router.go('/queue'); } }, 'Capture queue'),
        el('button.btn.pri', { onclick: function () { state = freshState({}); redraw(); } }, '🎙️ Capture another')
      ])
    ]);
  }

  return { render: render, title: 'Voice Capture' };
})();
