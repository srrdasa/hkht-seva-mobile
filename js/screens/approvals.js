/* Screen: approvals on the go (HITL queue, role-aware) */
App.screens['approvals'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store;
  function render() {
    var s = store.get(); var role = store.getSession().role;
    var pending = s.approvals.filter(function (a) { return a.status === 'pending'; });
    var mine = pending.filter(function (a) { return a.approverRole === role; });
    return el('div', {}, [
      el('div.kpis', {}, [ui.kpi('For my role', String(mine.length), store.roleLabel(role), true), ui.kpi('All pending', String(pending.length), 'platform-wide')]),
      ui.note('info', 'AI prepares the context; <b>a human decides</b>. Items outside your role are read-only. Every decision is audited with your name, role & time.', '✅'),
      el('div.card.flat', {}, pending.length ? pending.map(function (a) {
        var isMine = a.approverRole === role;
        return ui.li({ icon: isMine ? '✅' : '🔒', iconBg: isMine ? 'var(--green-50)' : 'var(--n-100)',
          title: a.title, sub: a.type + ' · by ' + ((store.user(a.requestedBy) || {}).name || '') + ' · ' + U.ago(a.createdAt),
          right: [ui.slaBadge('approval', a)], onClick: function () { sheet(a, isMine); } });
      }) : [ui.empty('✅', 'Queue clear', 'No pending approvals.')])
    ]);
  }
  function sheet(a, isMine) {
    ui.sheet({ title: a.type, subtitle: a.title,
      body: el('div', {}, [
        el('div.row.gap6.mb8', {}, [ui.badge(a.priority, a.priority === 'High' ? 'red' : 'amber'), ui.idc(a.entityId), ui.slaBadge('approval', a)].filter(Boolean)),
        el('div.card', {}, [el('div.t-sm', { html: '<b>Context (AI-prepared):</b> ' + a.context })]),
        isMine ? null : ui.note('amber', 'This item needs <b>' + store.roleLabel(a.approverRole) + '</b> — switch persona to decide it (read-only for you).', '🔒')
      ]),
      actions: isMine ? [
        { label: '✕ Reject', variant: 'dng', onClick: function () { store.actions.decideApproval(a.id, 'rejected', 'via mobile'); ui.toast({ kind: 'warn', title: 'Rejected', msg: 'Requester notified.' }); } },
        { label: '✓ Approve', variant: 'grn', onClick: function () { store.actions.decideApproval(a.id, 'approved', 'via mobile'); ui.toast({ kind: 'success', title: 'Approved', msg: 'Logged & side-effects applied.' }); } }
      ] : [] });
  }
  return { render: render, title: 'Approvals' };
})();
