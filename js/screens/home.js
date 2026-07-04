/* Screen: home — the fundraiser's day at a glance */
App.screens['home'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  function render() {
    var s = store.get(); var me = store.getSession().userId;
    var myTasks = s.tasks.filter(function (t) { return t.ownerId === me && t.status !== 'Completed'; });
    var overdue = myTasks.filter(function (t) { return t.status === 'Overdue' || new Date(t.dueDate) < U.now(); });
    var visits = s.visits || [];
    var visitsLeft = visits.filter(function (v) { return v.status !== 'done'; });
    var caps = (s.captures || []).filter(function (c) { return c.by === me || true; });
    var needsReview = caps.filter(function (c) { return c.status === 'needs_review' || c.status === 'draft'; });
    var pledgedToday = U.sum(caps.filter(function (c) { return c.fields && c.fields.pledgeInr; }), function (c) { return c.fields.pledgeInr; });
    var hot = (s.propensity || []).slice(0, 3);

    return el('div', {}, [
      /* capture CTA */
      el('div.vc-stage', { style: { textAlign: 'left', padding: '16px 16px' } }, [
        el('div.between', {}, [
          el('div', {}, [
            el('b', { text: 'Capture on the go', style: { fontFamily: 'var(--font-display)', fontSize: '16px' } }),
            el('div', { text: 'Speak a note after every meeting — AI files it into the CRM.', style: { fontSize: '12px', color: '#a9aede', maxWidth: '210px', marginTop: '3px' } })
          ]),
          el('button.mic-fab', { style: { position: 'static', transform: 'none', width: '54px', height: '54px', fontSize: '22px', border: 'none' }, onclick: function () { router.go('/capture'); } }, '🎙️')
        ])
      ]),
      /* KPIs */
      el('div.kpis', {}, [
        ui.kpi('Visits today', visits.length ? (visits.length - visitsLeft.length) + '/' + visits.length : '0', visitsLeft.length ? 'next ' + (visitsLeft[0] || {}).time : 'route done', true),
        ui.kpi('Tasks due', String(myTasks.length), overdue.length ? overdue.length + ' overdue' : 'on track'),
        ui.kpi('Pledges captured', U.inr(pledgedToday, { compact: true }), 'via voice notes'),
        ui.kpi('Needs my review', String(needsReview.length), 'capture queue')
      ]),
      /* today's route */
      ui.sect("Today's route", 'All visits →', function () { router.go('/visits'); }),
      el('div.card.flat', {}, visitsLeft.slice(0, 2).map(function (v) {
        return ui.li({ avatarName: v.name, avatarId: v.contactId, title: v.name, sub: v.time + ' · ' + v.area + ' · ' + v.purpose,
          badge: ui.statusBadge(v.status), onClick: function () { router.go('/visits'); } });
      }).concat(visitsLeft.length ? [] : [ui.empty('🎉', 'Route complete', 'All visits done for today')])),
      /* tasks */
      ui.sect('My follow-ups', 'All tasks →', function () { router.go('/tasks'); }),
      el('div.card.flat', {}, (myTasks.length ? U.sortBy(myTasks, function (t) { return new Date(t.dueDate).getTime(); }).slice(0, 3).map(function (t) {
        return ui.li({ icon: t.kind === 'Callback' ? '📞' : '📋', title: t.contactName || t.kind, sub: t.note || t.kind,
          right: [ui.slaBadge('task', t)], onClick: function () { router.go('/tasks'); } });
      }) : [ui.empty('✓', 'No open tasks')])),
      /* pending captures */
      needsReview.length ? ui.sect('Capture queue', 'Open →', function () { router.go('/queue'); }) : null,
      needsReview.length ? el('div.card.flat', {}, needsReview.slice(0, 2).map(function (c) {
        return ui.li({ icon: '🎙️', iconBg: 'var(--violet-50)', title: (c.fields && c.fields.name) || 'Voice note', sub: U.ago(c.ts) + ' · ' + (c.fields && c.fields.message || '').slice(0, 48),
          badge: ui.statusBadge(c.status), onClick: function () { router.go('/queue'); } });
      })) : null,
      /* hot prospects */
      ui.sect('Hot prospects near you', 'Propensity →', function () { router.go('/prospects'); }),
      el('div.card.flat', {}, hot.map(function (p) {
        return ui.li({ avatarName: p.name, avatarId: p.contactId, title: p.name, sub: p.seva + ' · ask ' + p.recommendedAsk,
          right: [ui.badge(p.score + '', p.score >= 85 ? 'green' : 'amber')], onClick: function () { router.go('/contact/' + p.contactId); } });
      }))
    ]);
  }
  return { render: render, title: 'Home' };
})();
