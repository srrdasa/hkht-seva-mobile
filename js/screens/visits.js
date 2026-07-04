/* Screen: today's visit route — the location-to-location day plan */
App.screens['visits'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  function render() {
    var s = store.get();
    var visits = s.visits || [];
    var done = visits.filter(function (v) { return v.status === 'done'; }).length;
    return el('div', {}, [
      el('div.kpis', {}, [
        ui.kpi('Route progress', done + '/' + visits.length, 'visits completed', true),
        ui.kpi('Distance', visits.reduce(function (a, v) { return a + parseFloat(v.km); }, 0).toFixed(1) + ' km', 'planned today')
      ]),
      ui.note('info', 'Your day plan, ordered by time & area. <b>Check in</b> on arrival, then <b>capture a voice note</b> right after the meeting — it files itself.', '🗺️'),
      el('div', {}, visits.map(function (v, i) {
        var c = store.contact(v.contactId);
        return el('div.card', {}, [
          el('div.row.gap10', {}, [
            el('span.lv', { style: { background: v.status === 'done' ? 'var(--green-500)' : v.status === 'checked-in' ? 'var(--amber-500)' : 'var(--indigo-500)' }, text: String(i + 1) }),
            el('div.grow', { style: { minWidth: 0 } }, [
              el('div.row.gap6', {}, [el('b', { text: v.name }), ui.statusBadge(v.status)]),
              el('div.t-sm.mut', { text: v.time + ' · ' + v.area + ' · ' + v.km + ' km' }),
              el('div.t-xs.mut3', { text: '🎯 ' + v.purpose + (c && c.donorId ? ' · ' + c.donorId : '') })
            ])
          ]),
          el('div.btnrow.mt12', {}, v.status === 'planned' ? [
            el('button.btn.sm.acc', { onclick: function () { v.status = 'checked-in'; store.actions.audit('Checked in at visit', 'data', v.id, v.name + ' · ' + v.area); store.commit(); ui.toast({ kind: 'success', title: 'Checked in', msg: v.area + ' · ' + v.time + ' (geo-tag simulated)' }); } }, '📍 Check in'),
            el('button.btn.sm.ghost', { onclick: function () { router.go('/contact/' + v.contactId); } }, '👤 Contact')
          ] : v.status === 'checked-in' ? [
            el('button.btn.sm.pri', { onclick: function () { router.go('/capture?contact=' + v.contactId); } }, '🎙️ Capture note'),
            el('button.btn.sm.grn', { onclick: function () { v.status = 'done'; store.actions.audit('Visit completed', 'data', v.id, v.name); store.commit(); ui.toast({ kind: 'success', msg: 'Visit done — capture the note while it is fresh!' }); } }, '✓ Done')
          ] : [
            el('button.btn.sm.ghost', { onclick: function () { router.go('/contact/' + v.contactId); } }, '👤 Contact'),
            el('button.btn.sm.ghost', { onclick: function () { router.go('/capture?contact=' + v.contactId); } }, '🎙️ Add note')
          ])
        ]);
      }))
    ]);
  }
  return { render: render, title: "Today's Route" };
})();
