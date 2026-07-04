/* Screen: login / persona picker (mock auth) */
App.screens = App.screens || {};
App.screens['login'] = (function () {
  var U = App.util, el = U.el, ui = App.ui, store = App.store;
  function render() {
    var s = store.get();
    var field = s.users.filter(function (u) { return u.role === 'fundraiser'; });
    var others = s.users.filter(function (u) { return u.role !== 'fundraiser'; });
    function card(u, hi) {
      return el('button.li', { style: { width: '100%', border: 'none', textAlign: 'left', borderRadius: hi ? '16px' : 0, background: hi ? 'var(--saffron-50)' : 'var(--surface)', marginBottom: hi ? '8px' : 0 }, onclick: function () { store.actions.login(u.id); App.router.go('/'); } }, [
        ui.avatar(u.name, u.id),
        el('div.lm', {}, [el('b', { text: u.name }), el('span', { text: store.roleLabel(u.role) + ' · ' + ((store.center(u.center) || {}).short || '') })]),
        el('span.chev', { text: '›' })
      ]);
    }
    return el('div.m-body.no-nav', { style: { background: 'linear-gradient(180deg,var(--indigo-900) 0%,#161335 42%,var(--bg) 42.1%)' } }, [
      el('div', { style: { textAlign: 'center', padding: '34px 0 22px', color: '#fff' } }, [
        el('div', { text: 'ॐ', style: { fontSize: '46px', color: 'var(--saffron-400)' } }),
        el('h1', { text: 'Seva Sathi', style: { fontSize: '26px', fontWeight: 800 } }),
        el('div', { text: 'HKHT field companion · fundraisers on the move', style: { fontSize: '12px', color: '#a9aede', marginTop: '4px' } }),
        el('div.mt8', {}, ui.badge('Prototype · mock data · voice simulated', 'saffron'))
      ]),
      el('div.card', {}, [
        el('div.card-h', {}, [el('span', { text: '🚶' }), el('b', { text: 'Field fundraisers' })]),
        el('div', {}, field.map(function (u) { return card(u, true); }))
      ]),
      el('div.card.flat', {}, [
        el('div.card-h', { style: { padding: '12px 14px 0' } }, [el('span', { text: '🎭' }), el('b', { text: 'Other personas (same platform)' })]),
        el('div', {}, others.map(function (u) { return card(u); }))
      ])
    ]);
  }
  return { render: render, title: 'Sign in' };
})();
