/* Screen: more — everything else + persona + platform parity map */
App.screens['more'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  function render() {
    var s = store.get(); var u = store.currentUser() || {};
    var pend = s.approvals.filter(function (a) { return a.status === 'pending'; }).length;
    function tile(icon, label, sub, go, badge) {
      return ui.li({ icon: icon, title: label, sub: sub, badge: badge || null, onClick: go });
    }
    return el('div', {}, [
      el('div.card', {}, [el('div.row.gap10', {}, [
        ui.avatar(u.name, u.id, 46),
        el('div.grow', {}, [el('b', { text: u.name }), el('div.t-sm.mut', { text: store.roleLabel(u.role) + ' · ' + ((store.center(u.center) || {}).name || '') })]),
        el('button.btn.sm.ghost', { onclick: personas }, 'Switch')
      ])]),
      ui.sect('Work'),
      el('div.card.flat', {}, [
        tile('🎙️', 'Capture queue', 'Voice notes: drafts, AI review, ingested', function () { router.go('/queue'); }),
        tile('🗺️', "Today's route", 'Visit plan, check-ins, capture-after-visit', function () { router.go('/visits'); }),
        tile('🎯', 'Hot prospects', 'AI propensity + recommended asks', function () { router.go('/prospects'); }),
        tile('✅', 'Approvals', 'Human-in-the-loop queue', function () { router.go('/approvals'); }, pend ? ui.badge(String(pend), 'amber') : null),
        tile('🚨', 'Escalations', 'Sensitive handoffs with context packs', function () { router.go('/escalations'); })
      ]),
      ui.sect('Platform'),
      el('div.card.flat', {}, [
        tile('📊', 'Dashboard', 'Revenue, loop, data quality snapshot', function () { router.go('/dashboard'); }),
        tile('📣', 'Campaigns', 'Live campaigns behind your asks', function () { router.go('/campaigns'); }),
        tile('🔔', 'Notifications & alerts', 'Assignments, approvals, breaches', function () { router.go('/notifications'); })
      ]),
      ui.sect('About'),
      el('div.card', {}, [
        el('div.t-sm', { html: '<b>Seva Sathi</b> is the mobile field companion to the <b>AI for Seva</b> desktop platform. Same CRM, same shared IDs (Contact/Donor/Campaign/Task), same governance — consent gates, approvals, audit and central API billing all apply to what you do here.' }),
        el('div.t-xs.mut3.mt8', { html: 'Desktop-only surfaces (full command center, dedupe console, segment studio, billing statements, governance admin) read the <b>same data</b> you update from the field.' })
      ]),
      el('div.btnrow', {}, [
        el('button.btn.ghost', { onclick: function () { store.reset().then(function () { App.patchState(); store.commit(); ui.toast({ kind: 'success', msg: 'Demo data reset from JSON backend.' }); }); } }, '↺ Reset data'),
        el('button.btn.ghost', { onclick: function () { store.actions.logout(); } }, '⎋ Sign out')
      ])
    ]);
  }
  function personas() {
    var s = store.get();
    ui.sheet({ title: 'Switch persona', subtitle: 'Role, scope & approvals re-apply instantly',
      body: el('div', {}, s.users.map(function (u2) {
        return ui.li({ avatarName: u2.name, avatarId: u2.id, title: u2.name, sub: store.roleLabel(u2.role) + ' · ' + ((store.center(u2.center) || {}).short || ''),
          onClick: function () { ui.closeSheet(); store.actions.login(u2.id); App.patchState(); router.go('/'); ui.toast({ kind: 'success', title: 'Hare Krishna, ' + u2.name.split(' ')[0], msg: store.roleLabel(u2.role) }); } });
      })) });
  }
  return { render: render, title: 'More' };
})();
