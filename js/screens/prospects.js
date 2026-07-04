/* Screen: donor propensity — the fundraiser's prioritised ask list */
App.screens['prospects'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  function render() {
    var s = store.get();
    var rows = s.propensity || [];
    return el('div', {}, [
      ui.note('violet', 'AI-ranked contacts most likely to give or register, with a <b>recommended ask & seva</b>. HNI/CSR asks need donor-approver sign-off — the human owns the conversation.', '✨'),
      el('div.card.flat', {}, rows.slice(0, 15).map(function (p, i) {
        return ui.li({ avatarName: p.name, avatarId: p.contactId, title: (i + 1) + '. ' + p.name,
          sub: p.seva + ' · ask ' + p.recommendedAsk, sub2: p.context,
          right: [ui.badge(p.score + '', p.score >= 85 ? 'green' : 'amber'), p.sensitive ? ui.badge('HNI', 'saffron') : null].filter(Boolean),
          onClick: function () { sheet(p); } });
      })),
    ]);
  }
  function sheet(p) {
    ui.sheet({ title: p.name, subtitle: p.tier + ' · lifetime ' + U.inr(p.totalGiven, { compact: true }),
      body: el('div', {}, [
        el('div.kpis', {}, [ui.kpi('Propensity', p.score + '/100', Math.round(p.confidence * 100) + '% confidence', true), ui.kpi('Recommended ask', p.recommendedAsk, p.seva)]),
        el('div.card', {}, [el('div.t-sm', { text: '🧭 ' + p.context })]),
        p.sensitive ? ui.note('amber', 'HNI/CSR — route through the donor approver before the ask.', '🛡️') : null
      ]),
      actions: [
        { label: '👤 Open contact', variant: 'ghost', onClick: function () { App.router.go('/contact/' + p.contactId); } },
        p.sensitive
          ? { label: '🤝 Request handoff', variant: 'pri', onClick: function () { store.actions.audit('Requested HNI handoff', 'approval', p.contactId, p.name); ui.toast({ kind: 'success', title: 'Sent to donor approver', msg: 'Handoff pack routed with full context.' }); } }
          : { label: '🎙️ Plan visit + note', variant: 'pri', onClick: function () { App.router.go('/capture?contact=' + p.contactId); } }
      ] });
  }
  return { render: render, title: 'Hot Prospects' };
})();
