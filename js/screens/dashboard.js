/* Screen: mini command center — the platform at a glance */
App.screens['dashboard'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  function render() {
    var m = store.metrics(); var s = store.get();
    var caps = s.captures || [];
    var fieldPledges = U.sum(caps.filter(function (c) { return c.status === 'ingested' && c.fields && c.fields.pledgeInr; }), function (c) { return c.fields.pledgeInr; });
    return el('div', {}, [
      el('div.kpis', {}, [
        ui.kpi('Attributed revenue', U.inr(m.revenue, { compact: true }), 'ROAS ' + m.roas + '×', true),
        ui.kpi('Leads → conv.', U.num(m.leads) + ' → ' + U.num(m.conversions), 'CPL ' + U.inr(m.cpl)),
        ui.kpi('Data quality', m.dqScore + '/100', m.consentRate + '% consented'),
        ui.kpi('Field pledges', U.inr(fieldPledges, { compact: true }), caps.length + ' voice captures')
      ]),
      ui.sect('The loop'),
      el('div.card', {}, [
        stage('📣 Campaign demand (WF-003)', U.num(m.leads) + ' leads', 100, 'ind'),
        stage('🗂️ Clean identity (WF-006)', m.sourceCoverage + '% source-tagged', m.sourceCoverage),
        stage('📞 Voice + field (WF-002)', U.num(m.calls) + ' calls · ' + Math.round(m.connectRate) + '% connect', Math.round(m.connectRate), 'grn'),
        stage('🪔 Conversions', U.num(m.conversions) + ' · ' + U.inr(m.revenue, { compact: true }), Math.min(100, m.conversions / (m.leads || 1) * 1000), 'grn')
      ]),
      ui.sect('Needs attention'),
      el('div.card.flat', {}, [
        ui.li({ icon: '🚨', iconBg: 'var(--red-50)', title: m.openEscalations + ' open escalations', sub: 'sensitive/high-value cases', onClick: function () { router.go('/escalations'); } }),
        ui.li({ icon: '📋', iconBg: 'var(--amber-50)', title: m.overdueCallbacks + ' overdue callbacks', sub: 'follow-up leakage risk', onClick: function () { router.go('/tasks'); } }),
        ui.li({ icon: '✅', iconBg: 'var(--accent-soft)', title: m.pendingApprovals + ' pending approvals', sub: 'decisions waiting', onClick: function () { router.go('/approvals'); } })
      ]),
      ui.note('info', 'Full command center, attribution, billing, governance and SLA boards live in the <b>desktop app</b> — this is the field snapshot on the same live data.', '🖥️')
    ]);
  }
  function stage(label, val, pct, cls) {
    return el('div', { style: { marginBottom: '12px' } }, [
      el('div.between.mb8', {}, [el('span.t-sm.bold', { text: label }), el('span.t-xs.mut', { text: val })]),
      App.ui.bar(pct, cls)
    ]);
  }
  return { render: render, title: 'Dashboard' };
})();
