/* Screen: contact 360 (mobile) — identity, timeline, donor, actions */
App.screens['contact-detail'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  var tab = 'timeline';
  function render(params) {
    var c = store.contact(params.id);
    if (!c) return ui.empty('🔍', 'Contact not found', params.id);
    var s = store.get();
    var donor = store.donorByContact(c.id);
    var calls = U.sortBy(store.callsForContact(c.id), function (x) { return x.createdAt; }, 'desc');
    var tasks = store.tasksForContact(c.id);
    var wa = store.waForContact(c.id);
    var camp = c.campaignId ? store.campaign(c.campaignId) : null;

    var head = el('div.card', {}, [
      el('div.row.gap10', {}, [
        ui.avatar(c.name, c.id, 52),
        el('div.grow', { style: { minWidth: 0 } }, [
          el('b', { text: c.name, style: { fontSize: '17px', fontFamily: 'var(--font-display)' } }),
          el('div.t-sm.mut', { text: c.mobile + ' · ' + c.city + ' · ' + c.language }),
          el('div.row.gap6.mt8', { style: { flexWrap: 'wrap' } }, [ui.idc(c.id), c.donorId ? ui.idc(c.donorId) : null, ui.consent(c.consent), ui.badge(c.segment, 'saffron')].filter(Boolean))
        ])
      ]),
      el('div.btnrow.mt12', {}, [
        el('button.btn.sm' + (c.consent.dnd ? '' : '.grn'), { onclick: function () { if (c.consent.dnd) { ui.toast({ kind: 'error', title: 'Blocked by DND', msg: 'Consent gate: calling suppressed.' }); return; } ui.toast({ kind: 'success', title: 'Calling… (simulated)', msg: 'Logged as a field call touchpoint.' }); store.actions.audit('Field call placed', 'data', c.id, 'mobile dial'); } }, '📞 Call'),
        el('button.btn.sm' + (c.consent.optOut ? '' : '.acc'), { onclick: function () { if (c.consent.optOut) { ui.toast({ kind: 'error', title: 'Opted out', msg: 'WhatsApp suppressed for this contact.' }); return; } waSheet(c); } }, '💬 WhatsApp'),
        el('button.btn.sm.pri', { onclick: function () { router.go('/capture?contact=' + c.id); } }, '🎙️ Voice note')
      ]),
      el('button.btn.ghost.blk.mt8.sm', { onclick: function () { router.go('/journey/' + c.id); } }, '🧭 Full golden journey →')
    ]);

    var tabs = ui.chips([{ id: 'timeline', label: '🕐 Timeline' }, { id: 'donor', label: '🪔 Donor' }, { id: 'notes', label: '💬 Field notes' }, { id: 'gov', label: '🛡️ Governance' }], tab, function (t) { tab = t; store.emit(); });

    var body;
    if (tab === 'timeline') {
      var evs = [];
      calls.forEach(function (x) { evs.push({ t: x.createdAt, cls: x.escalated ? 'red' : '', b: '📞 Call — ' + x.outcome, d: x.intent || x.status }); });
      wa.forEach(function (m) { evs.push({ t: m.createdAt, cls: 'grn', b: '💬 WhatsApp — ' + m.status, d: m.reply ? 'Reply: ' + m.reply : '' }); });
      tasks.forEach(function (t2) { evs.push({ t: t2.createdAt, cls: 'ind', b: '📋 ' + t2.kind + ' — ' + t2.status, d: t2.note || '' }); });
      (donor && donor.gifts || []).slice(0, 3).forEach(function (g) { evs.push({ t: g.date, cls: 'grn', b: '🪔 Donation ' + U.inr(g.amount), d: g.seva + ' · ' + g.status }); });
      evs = U.sortBy(evs, function (e) { return new Date(e.t).getTime(); }, 'desc').slice(0, 12);
      body = el('div.card', {}, [el('div.tl', {}, evs.length ? evs.map(function (e) {
        return el('div.tli' + (e.cls ? '.' + e.cls : ''), {}, [el('div.tt', { text: U.fmtDateTime(e.t) }), el('div.tb', { text: e.b }), e.d ? el('div.td', { text: e.d }) : null]);
      }) : [ui.empty('🕐', 'No touchpoints yet')])]);
    } else if (tab === 'donor') {
      body = donor ? el('div', {}, [
        el('div.kpis', {}, [ui.kpi('Lifetime giving', U.inr(donor.totalGiven, { compact: true }), donor.tier, true), ui.kpi('Gifts', String(donor.gifts.length), 'last ' + U.fmtDate(donor.lastGift))]),
        el('div.card.flat', {}, U.sortBy(donor.gifts, function (g) { return g.date; }, 'desc').slice(0, 6).map(function (g) {
          return ui.li({ icon: '🪔', iconBg: 'var(--saffron-50)', title: U.inr(g.amount), sub: g.seva + ' · ' + U.fmtDate(g.date), badge: ui.badge(g.status, g.status === 'Receipted' ? 'green' : 'amber') });
        })),
        /HNI|CSR/.test(donor.tier) ? ui.note('amber', '<b>High-value donor.</b> Sensitive messages, merges and asks need donor-approver sign-off.', '🛡️') : null
      ]) : ui.empty('🪔', 'Not a donor yet', 'Capture a pledge by voice to start the journey.');
    } else if (tab === 'notes') {
      var notes = (c.comments || []).slice().reverse();
      body = el('div', {}, [
        notes.length ? el('div.card', {}, notes.map(function (n) {
          return el('div', { style: { padding: '9px 0', borderBottom: '1px solid var(--n-100)' } }, [
            el('div.row.gap6', {}, [ui.avatar((store.user(n.by) || { name: '?' }).name, n.by, 24), el('b.t-sm', { text: (store.user(n.by) || { name: n.by }).name }), el('span.t-xs.mut3', { text: U.ago(n.ts) })]),
            el('div.t-sm.mt8', { text: n.text })]);
        })) : ui.empty('💬', 'No field notes yet', 'Voice notes you post appear here.'),
        el('button.btn.pri.blk', { onclick: function () { router.go('/capture?contact=' + c.id); } }, '🎙️ Add voice note')
      ]);
    } else {
      var raci = store.raciFor('WF-006', c);
      var audits = store.auditFor(c.id).slice(0, 6);
      body = el('div', {}, [
        el('div.card', {}, [
          line('Owner', (store.user(raci.owner) || {}).name), line('Approver', (store.user(raci.approver) || {}).name),
          line('Backup', (store.user(raci.backup) || {}).name), line('Source', (store.source(c.source) || {}).label || '—'),
          line('Campaign', camp ? camp.name : '—'), line('DQ score', c.dqScore + '/100'), line('Center', (store.center(c.centerId) || {}).name)
        ]),
        el('div.card', {}, [el('div.card-h', {}, [el('span', { text: '🔒' }), el('b', { text: 'Recent audit' })]),
          audits.length ? el('div', {}, audits.map(function (a) { return el('div.t-sm', { style: { padding: '5px 0', borderBottom: '1px solid var(--n-100)' } }, [el('b', { text: a.action + ' ' }), el('span.mut3.t-xs', { text: U.ago(a.timestamp) + ' · ' + (store.user(a.actorId) || {}).name })]); })) : el('div.t-sm.mut3', { text: 'No audit events.' })])
      ]);
    }
    function line(k, v) { return el('div.between', { style: { padding: '7px 0', borderBottom: '1px solid var(--n-100)' } }, [el('span.t-sm.mut', { text: k }), el('span.t-sm.bold', { text: v || '—' })]); }
    return el('div', {}, [head, tabs, body]);
  }
  function waSheet(c) {
    var s = store.get();
    var tmpl = s.waTemplates.filter(function (t) { return t.status === 'approved'; });
    var sel = tmpl[0] ? tmpl[0].id : null;
    ui.sheet({ title: 'Send WhatsApp', subtitle: c.name + ' · approved templates only',
      body: el('div', {}, tmpl.map(function (t) {
        return el('label.li', { style: { borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '8px' } }, [
          el('input', { type: 'radio', name: 'wat', checked: t.id === sel ? true : null, onchange: function () { sel = t.id; } }),
          el('div.lm', {}, [el('b', { text: t.name }), el('span', { text: t.body.slice(0, 70) + '…' })])]);
      })),
      actions: [{ label: 'Cancel', variant: 'ghost' }, { label: 'Send', variant: 'pri', onClick: function () { store.actions.sendWhatsApp(c.id, sel); store.actions.meter && store.actions.meter('whatsapp', 1, { refType: 'Message', refId: c.id }); ui.toast({ kind: 'success', title: 'Sent (simulated)', msg: 'Logged to timeline · metered to central billing.' }); } }] });
  }
  return { render: render, title: function (p) { var c = store.contact(p.id); return c ? c.name : 'Contact'; } };
})();
