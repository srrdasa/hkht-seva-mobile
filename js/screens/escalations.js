/* Screen: escalations — sensitive handoffs with context packs */
App.screens['escalations'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  function render() {
    var s = store.get();
    var rows = U.sortBy(store.scoped(s.escalations), function (e) { return e.status === 'Resolved' ? 1 : 0; });
    return el('div', {}, [
      ui.note('amber', 'Warm, sensitive or high-value cases routed to a human with a full context pack. <b>The final response stays with you.</b>', '🚨'),
      el('div.card.flat', {}, rows.length ? rows.map(function (e2) {
        return ui.li({ avatarName: e2.contactName, avatarId: e2.contactId, title: e2.contactName, sub: e2.reason,
          right: [e2.status === 'Resolved' ? ui.statusBadge('Resolved') : ui.slaBadge('escalation', e2)].filter(Boolean),
          onClick: function () { sheet(e2); } });
      }) : [ui.empty('✓', 'No escalations')])
    ]);
  }
  function sheet(e2) {
    ui.sheet({ title: e2.contactName, subtitle: e2.reason + ' · ' + e2.priority + ' priority',
      body: el('div', {}, [
        el('div.row.gap6.mb8', {}, [ui.statusBadge(e2.status === 'Resolved' ? 'Resolved' : 'Open'), e2.status !== 'Resolved' ? ui.slaBadge('escalation', e2) : null].filter(Boolean)),
        el('div.card', {}, [el('div.t-sm', { html: '<b>Context pack:</b> ' + e2.context })]),
        el('div.card', {}, [el('b.t-sm', { text: '💡 Talking points' })].concat((e2.talkingPoints || []).map(function (p) { return el('div.t-sm.mut', { style: { padding: '3px 0' }, text: '• ' + p }); }))),
        el('button.btn.ghost.blk', { onclick: function () { ui.closeSheet(); router.go('/contact/' + e2.contactId); } }, '👤 Open contact')
      ]),
      actions: e2.status !== 'Resolved' ? [{ label: '✓ Resolve', variant: 'grn', onClick: function () { store.actions.resolveEscalation(e2.id, 'Resolved in the field via mobile'); ui.toast({ kind: 'success', msg: 'Resolved & logged.' }); } }] : [] });
  }
  return { render: render, title: 'Escalations' };
})();
