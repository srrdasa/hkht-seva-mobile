/* Screen: Capture queue — drafts, pending AI, ingested, flagged */
App.screens['queue'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  var view = 'all';
  function render() {
    var s = store.get();
    var caps = U.sortBy(s.captures || [], function (c) { return new Date(c.ts).getTime(); }, 'desc');
    var shown = view === 'all' ? caps : caps.filter(function (c) { return c.status === view; });
    var counts = { draft: 0, pending_ai: 0, ingested: 0, needs_review: 0 };
    caps.forEach(function (c) { counts[c.status] = (counts[c.status] || 0) + 1; });
    return el('div', {}, [
      el('div.kpis.four', {}, [
        ui.kpi('Drafts', String(counts.draft || 0)),
        ui.kpi('AI review', String(counts.pending_ai || 0)),
        ui.kpi('Ingested', String(counts.ingested || 0)),
        ui.kpi('Flagged', String(counts.needs_review || 0))
      ]),
      ui.chips([{ id: 'all', label: 'All' }, { id: 'draft', label: 'Drafts' }, { id: 'needs_review', label: 'Needs review' }, { id: 'ingested', label: 'Ingested' }], view, function (v) { view = v; store.emit(); }),
      shown.length ? el('div.card.flat', {}, shown.map(function (c) {
        return ui.li({ icon: '🎙️', iconBg: c.status === 'ingested' ? 'var(--green-50)' : c.status === 'needs_review' ? 'var(--red-50)' : 'var(--violet-50)',
          title: (c.fields || {}).name || 'Voice note', sub: U.ago(c.ts) + ' · ' + ((c.fields || {}).seva || '') + ((c.fields || {}).pledgeInr ? ' · ₹' + U.num(c.fields.pledgeInr) : ''),
          sub2: ((c.fields || {}).message || '').slice(0, 60), badge: ui.statusBadge(c.status), onClick: function () { detail(c); } });
      })) : ui.empty('🎙️', 'No captures here', 'Tap the mic to capture your first field note.'),
      ui.note('violet', 'Drafts are yours until you post. Posted notes are reviewed by the <b>backend AI</b> before ingestion; low-confidence ones are held for a data steward (WF-006 identity rules).', '🤖')
    ]);
  }
  function detail(c) {
    var f = c.fields || {};
    var rows = [
      ['👤 Name', f.name], ['📱 Mobile', f.mobile || '—'],
      ['🆔 Matched', f.matchedContactId ? f.matchedContactId + (f.matchedDonorId ? ' · ' + f.matchedDonorId : '') : 'No match / new'],
      ['🪔 Seva', f.seva || '—'], ['₹ Pledge', f.pledgeInr ? '₹' + U.num(f.pledgeInr) : '—'],
      ['💬 Message', f.message || '—'], ['📋 Action', f.action ? f.action.type + ' · ' + (f.action.due || '') : '—'], ['📍 Location', f.location || '—']
    ];
    ui.sheet({ title: f.name || 'Voice capture', subtitle: c.id + ' · ' + U.fmtDateTime(c.ts) + ' · ' + c.audioSec + 's audio',
      body: el('div', {}, [
        el('div.row.gap6.mb8', {}, [ui.statusBadge(c.status), c.aiReview ? ui.badge('AI ' + c.aiReview.score + '%', c.aiReview.score >= 70 ? 'green' : 'amber') : null]),
        el('div.vc-transcript', {}, [el('div.tt', {}, [el('span', { text: '🗣️' }), 'Transcript']), el('div', { text: c.transcript })]),
        el('div.card', {}, rows.map(function (r) { return el('div.between', { style: { padding: '7px 0', borderBottom: '1px solid var(--n-100)' } }, [el('span.t-sm.mut', { text: r[0] }), el('span.t-sm.bold', { text: String(r[1]), style: { textAlign: 'right', maxWidth: '60%' } })]); })),
        c.aiReview ? ui.note(c.status === 'ingested' ? 'green' : 'amber', '<b>AI review:</b> ' + c.aiReview.notes, '🤖') : null
      ]),
      actions: c.status === 'draft' ? [
        { label: 'Delete', variant: 'ghost', onClick: function () { var s = store.get(); s.captures = s.captures.filter(function (x) { return x.id !== c.id; }); store.commit(); ui.toast({ msg: 'Draft deleted.' }); } },
        { label: '📤 Post to CRM', variant: 'pri', onClick: function () { c.status = 'pending_ai'; store.commit(); setTimeout(function () { App.screens['capture'].__ingest ? App.screens['capture'].__ingest(c) : fallbackIngest(c); }, 1400); ui.toast({ kind: 'success', title: 'Posted', msg: 'Backend AI is reviewing…' }); } }
      ] : c.status === 'needs_review' ? [
        { label: 'Discard', variant: 'ghost', onClick: function () { var s = store.get(); s.captures = s.captures.filter(function (x) { return x.id !== c.id; }); store.commit(); ui.toast({ msg: 'Discarded.' }); } },
        { label: '✓ Confirm & ingest', variant: 'grn', onClick: function () { fallbackIngest(c, true); ui.toast({ kind: 'success', title: 'Ingested', msg: 'Human confirmation recorded; CRM updated.' }); } }
      ] : (f.matchedContactId ? [{ label: 'Open contact →', variant: 'acc', onClick: function () { router.go('/contact/' + f.matchedContactId); } }] : [])
    });
  }
  // ingest used when posting a draft / confirming a flagged item from the queue
  function fallbackIngest(cap, force) {
    var s = store.get(); var f = cap.fields || {};
    var contactId = f.matchedContactId;
    if (!contactId && f.mobile && f.name) {
      contactId = 'CON-' + (100900 + s.contacts.length);
      s.contacts.unshift({ type: 'contact', id: contactId, name: f.name.replace(/\s*\(\?\)/, ''), mobile: f.mobile || '', email: '', city: f.location || 'Hyderabad', language: 'Telugu', source: 'field_capture', lastSource: 'field_capture', campaignId: f.campaignId, segment: 'New Lead', ownerId: cap.by, centerId: (store.currentUser() || {}).center || 'HYD', orgId: 'ORG-HKHT', consent: { dnd: false, optOut: false, channels: { call: true, whatsapp: true, sms: true, email: true } }, createdDate: U.now().toISOString(), lastTouch: U.now().toISOString(), dqScore: 70, dupRisk: 15, donorId: null, yatriId: null, tags: ['field'], comments: [], history: [] });
      f.matchedContactId = contactId;
    }
    if (!contactId && !force) { cap.status = 'needs_review'; cap.aiReview = { score: 40, notes: 'Still no resolvable identity — needs steward confirmation.' }; store.commit(); return; }
    var c = contactId ? store.contact(contactId) : null;
    if (c) { c.comments = c.comments || []; c.comments.push({ by: cap.by, ts: U.now().toISOString(), text: '🎙️ Field note: ' + (f.message || '') }); }
    if (f.action && f.action.type) s.tasks.unshift({ type: 'task', id: U.uid('TASK'), kind: 'Follow-up', contactId: contactId, contactName: f.name, campaignId: f.campaignId, ownerId: cap.by, priority: (f.action.priority || 'Medium'), dueDate: U.hoursFromNow(48).toISOString(), status: 'Open', slaStatus: 'On track', createdAt: U.now().toISOString(), note: f.action.type, centerId: (store.currentUser() || {}).center || 'HYD', deptId: 'DON' });
    cap.status = 'ingested'; cap.aiReview = { score: force ? 99 : Math.round((f.matchConfidence || 0.8) * 100), notes: (force ? 'Human-confirmed. ' : '') + 'Filed to relationship timeline' + (f.action && f.action.type ? ' + task created' : '') + '.' };
    store.actions.audit(force ? 'Human confirmed & ingested capture' : 'AI ingested voice capture', 'data', cap.id, contactId || '');
  }
  return { render: render, title: 'Capture Queue' };
})();
