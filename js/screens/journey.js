/* Screen: golden journey (mobile) — one devotee end-to-end */
App.screens['journey'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store;
  function render(params) {
    var c = store.contact(params.id);
    if (!c) return ui.empty('🔍', 'Contact not found');
    var s = store.get();
    var donor = store.donorByContact(c.id);
    var camp = c.campaignId ? store.campaign(c.campaignId) : null;
    var evs = [];
    if (camp) evs.push({ t: c.createdDate, wf: 'WF-003', b: 'Lead captured', d: camp.name + ' · ' + ((store.source(c.source) || {}).label || ''), ids: [camp.id] });
    evs.push({ t: c.createdDate, wf: 'WF-006', b: 'Identity resolved & consent-checked', d: 'DQ ' + c.dqScore + '/100', ids: [c.id] });
    store.callsForContact(c.id).forEach(function (x) { evs.push({ t: x.createdAt, wf: 'WF-002', b: 'Call — ' + x.outcome, d: x.intent || '', ids: [x.id] }); });
    store.waForContact(c.id).slice(0, 3).forEach(function (m) { evs.push({ t: m.createdAt, wf: 'WF-002', b: 'WhatsApp — ' + m.status, d: '', ids: [m.id] }); });
    (s.captures || []).filter(function (cp) { return cp.fields && cp.fields.matchedContactId === c.id; }).forEach(function (cp) { evs.push({ t: cp.ts, wf: 'FIELD', b: '🎙️ Field voice note', d: (cp.fields.message || '').slice(0, 60), ids: [cp.id] }); });
    if (donor && donor.gifts[0]) evs.push({ t: donor.gifts[0].date, wf: 'WF-002', b: 'Donation ' + U.inr(donor.gifts[0].amount), d: donor.gifts[0].seva + ' · ' + donor.gifts[0].status, ids: [donor.gifts[0].id] });
    evs = U.sortBy(evs, function (e2) { return new Date(e2.t).getTime(); });
    return el('div', {}, [
      el('div.card', {}, [el('div.row.gap10', {}, [ui.avatar(c.name, c.id, 44), el('div', {}, [el('b', { text: c.name }), el('div.t-xs.mut3', { text: 'Same Contact_ID at every step · source preserved end-to-end' })])])]),
      el('div.card', {}, [el('div.tl', {}, evs.map(function (e2) {
        return el('div.tli' + (e2.wf === 'WF-002' ? '.grn' : e2.wf === 'FIELD' ? '.red' : e2.wf === 'WF-003' ? '.ind' : ''), {}, [
          el('div.tt', {}, [ui.badge(e2.wf, e2.wf === 'WF-003' ? 'indigo' : e2.wf === 'FIELD' ? 'saffron' : e2.wf === 'WF-002' ? 'green' : 'teal'), ' ' + U.fmtDateTime(e2.t)]),
          el('div.tb', { text: e2.b }), e2.d ? el('div.td', { text: e2.d }) : null,
          el('div.row.gap6.mt8', {}, e2.ids.map(function (id) { return ui.idc(id); }))
        ]);
      }))])
    ]);
  }
  return { render: render, title: 'Golden Journey' };
})();
