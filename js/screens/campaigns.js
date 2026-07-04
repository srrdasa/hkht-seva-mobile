/* Screen: campaigns — what's live, what to talk about in the field */
App.screens['campaigns'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store;
  function render() {
    var s = store.get();
    var camps = U.sortBy(store.scoped(s.campaigns).filter(function (c) { return c.status !== 'draft'; }), function (c) { return c.revenue; }, 'desc');
    return el('div', {}, [
      ui.note('info', 'The live campaigns behind your field asks — talk track, seva pricing and performance. Leads you capture carry the <b>Campaign_ID + source</b> automatically.', '📣'),
      el('div', {}, camps.map(function (c) {
        return el('div.card', {}, [
          el('div.between', {}, [el('b', { text: c.name, style: { fontSize: '14.5px' } }), ui.statusBadge(c.status)]),
          el('div.t-xs.mut3.mt8', { text: c.objective }),
          el('div.row.gap8.mt8', {}, [ui.idc(c.id), ui.badge(c.type, 'saffron'), c.roas ? ui.badge('ROAS ' + c.roas + '×', c.roas >= 2 ? 'green' : 'amber') : null].filter(Boolean)),
          el('div.grid2.mt12', {}, [
            el('div', {}, [el('div.t-xs.mut3', { text: 'Leads' }), el('b', { text: U.num(c.leads) })]),
            el('div', {}, [el('div.t-xs.mut3', { text: 'Revenue' }), el('b', { text: U.inr(c.revenue, { compact: true }) })])
          ]),
          el('div.mt8', {}, ui.bar(c.budget ? c.spend / c.budget * 100 : 0, 'ind')),
          el('div.t-xs.mut3.mt8', { text: 'Spend ' + U.inr(c.spend, { compact: true }) + ' of ' + U.inr(c.budget, { compact: true }) + ' budget' })
        ]);
      }))
    ]);
  }
  return { render: render, title: 'Campaigns' };
})();
