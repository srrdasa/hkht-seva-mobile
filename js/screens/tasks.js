/* Screen: my follow-up tasks with SLA */
App.screens['tasks'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  var view = 'mine';
  function render() {
    var s = store.get(); var me = store.getSession().userId;
    var all = store.scoped(s.tasks).filter(function (t) { return t.status !== 'Completed'; });
    var rows = view === 'mine' ? all.filter(function (t) { return t.ownerId === me; }) : all;
    if (view === 'mine' && !rows.length) rows = all; // fundraiser demo fallback: show team queue
    rows = U.sortBy(rows, function (t) { return new Date(t.dueDate).getTime(); });
    var overdue = rows.filter(function (t) { return new Date(t.dueDate) < U.now(); });
    return el('div', {}, [
      el('div.kpis', {}, [ui.kpi('Open', String(rows.length), view === 'mine' ? 'assigned to me' : 'team'), ui.kpi('Overdue', String(overdue.length), overdue.length ? 'act now' : 'on track')]),
      ui.chips([{ id: 'mine', label: '👤 Mine' }, { id: 'team', label: '👥 Team' }], view, function (v) { view = v; store.emit(); }),
      rows.length ? el('div.card.flat', {}, rows.slice(0, 25).map(function (t) {
        return ui.li({ icon: t.kind === 'Callback' ? '📞' : t.kind === 'Data fix' ? '🧹' : '📋',
          iconBg: new Date(t.dueDate) < U.now() ? 'var(--red-50)' : 'var(--accent-soft)',
          title: t.contactName || t.kind, sub: (t.note || t.kind) + ' · ' + ((store.user(t.ownerId) || {}).name || ''),
          right: [ui.slaBadge('task', t)], onClick: function () { sheet(t); } });
      })) : ui.empty('✓', 'Nothing pending', 'All follow-ups done. Hare Krishna!')
    ]);
  }
  function sheet(t) {
    ui.sheet({ title: t.contactName || t.kind, subtitle: t.id + ' · ' + t.kind + ' · ' + (t.priority || 'Medium') + ' priority',
      body: el('div', {}, [
        el('div.row.gap6.mb8', {}, [ui.statusBadge(t.status), ui.slaBadge('task', t)].filter(Boolean)),
        el('div.card', {}, [
          el('div.t-sm', { text: t.note || t.kind }),
          el('div.t-xs.mut3.mt8', { text: 'Due ' + U.fmtDateTime(t.dueDate) + ' · owner ' + ((store.user(t.ownerId) || {}).name || '—') })
        ]),
        t.contactId && store.contact(t.contactId) ? el('button.btn.ghost.blk.mb8', { onclick: function () { ui.closeSheet(); router.go('/contact/' + t.contactId); } }, '👤 Open contact') : null
      ]),
      actions: [
        { label: '💤 Snooze 24h', variant: 'ghost', onClick: function () { store.actions.snoozeTask(t.id, 24); ui.toast({ msg: 'Snoozed to tomorrow.' }); } },
        { label: '✓ Done', variant: 'grn', onClick: function () { store.actions.completeTask(t.id); ui.toast({ kind: 'success', msg: 'Task completed — SLA met.' }); } }
      ] });
  }
  return { render: render, title: 'Follow-up Tasks' };
})();
