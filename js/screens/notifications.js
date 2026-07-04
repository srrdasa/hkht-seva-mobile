/* Screen: notifications + alerts */
App.screens['notifications'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store;
  function render() {
    var s = store.get();
    var notifs = store.notifsFor();
    var alerts = (s.alerts || []).filter(function (a) { return store.inScope({ centerId: a.centerId }); });
    return el('div', {}, [
      el('div.between.mb8', {}, [ui.sect('For you'), el('button.btn.sm.ghost', { onclick: function () { store.actions.markAllNotifsRead(); store.actions.ackAllAlerts(); ui.toast({ msg: 'All marked read.' }); } }, 'Mark all read')]),
      el('div.card.flat', {}, notifs.length ? notifs.map(function (n) {
        return ui.li({ icon: { approval: '✅', task: '📋', escalation: '🚨', mention: '💬', rework: '🔁' }[n.kind] || '🔔',
          iconBg: n.read ? 'var(--n-100)' : 'var(--saffron-50)', title: n.title, sub: U.ago(n.ts),
          badge: n.read ? null : ui.badge('new', 'saffron'), onClick: function () { store.actions.markNotifRead(n.id); }, chev: false });
      }) : [ui.empty('🔔', 'No notifications')]),
      ui.sect('Platform alerts'),
      el('div.card.flat', {}, alerts.length ? alerts.map(function (a) {
        return ui.li({ icon: a.sev === 'high' ? '🔴' : a.sev === 'med' ? '🟡' : '⚪', iconBg: 'var(--n-100)',
          title: a.title, sub: U.ago(a.ts) + (a.centerId ? ' · ' + ((store.center(a.centerId) || {}).short || '') : ''),
          onClick: function () { store.actions.ackAlert(a.id); }, chev: false });
      }) : [ui.empty('✓', 'No alerts')])
    ]);
  }
  return { render: render, title: 'Notifications' };
})();
