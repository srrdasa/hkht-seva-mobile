/* Screen: contacts — search the identity spine */
App.screens['contacts'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;
  var q = '', seg = 'all';
  function render() {
    var s = store.get();
    var all = store.scoped(s.contacts);
    var rows = all.filter(function (c) {
      if (seg === 'donors' && !c.donorId) return false;
      if (seg === 'yatris' && !c.yatriId) return false;
      if (seg === 'new' && (U.now() - new Date(c.createdDate)) / 864e5 > 30) return false;
      if (seg === 'suppressed' && !(c.consent.dnd || c.consent.optOut)) return false;
      if (q && (c.name + c.mobile + c.id + c.city).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    rows = U.sortBy(rows, function (c) { return c.name; });
    var inp = el('input.inp', { type: 'search', placeholder: 'Search name, mobile, ID, city…', value: q });
    inp.addEventListener('input', U.debounce(function (e) { q = e.target.value.toLowerCase(); store.emit(); }, 220));
    return el('div', {}, [
      el('div.srch', {}, [el('span.ic', { text: '🔍' }), inp]),
      ui.chips([{ id: 'all', label: 'All (' + all.length + ')' }, { id: 'donors', label: '🪔 Donors' }, { id: 'yatris', label: '🛕 Yatris' }, { id: 'new', label: '✨ New (30d)' }, { id: 'suppressed', label: '🚫 Suppressed' }], seg, function (v) { seg = v; store.emit(); }),
      el('div.card.flat', {}, rows.slice(0, 40).map(function (c) {
        return ui.li({ avatarName: c.name, avatarId: c.id, title: c.name,
          sub: c.mobile + ' · ' + c.city, sub2: c.segment + (c.donorId ? ' · ' + c.donorId : ''),
          right: [ui.consent(c.consent)], onClick: function () { router.go('/contact/' + c.id); } });
      }).concat(rows.length ? [] : [ui.empty('🔍', 'No matches', 'Try a different search or capture a new contact by voice.')])),
      rows.length > 40 ? el('div.t-sm.mut3', { style: { textAlign: 'center', padding: '8px' }, text: 'Showing 40 of ' + rows.length + ' — refine the search' } ) : null,
      el('button.btn.acc.blk.mt8', { onclick: function () { router.go('/capture'); } }, '🎙️ New contact by voice')
    ]);
  }
  return { render: render, title: 'Contacts' };
})();
