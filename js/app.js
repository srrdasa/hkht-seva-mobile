/* ============================================================
   Seva Sathi — mobile app shell
   Shares the desktop data model (js/store.js + /data JSON) and
   adds fundraiser-specific state: voice captures + visit plan.
   ============================================================ */
(function () {
  if (App.__booted) return; // guard: never boot twice (double listeners = double renders)
  App.__booted = true;
  var U = App.util, el = U.el, ui = App.ui, store = App.store, router = App.router;

  /* ---------- mobile state patch (runs after hydrate) ---------- */
  function patchState() {
    var s = store.get();
    if (!s) return;
    // fundraiser role + field personas (mobile-first users)
    if (!s.roles.fundraiser) s.roles.fundraiser = { label: 'Field Fundraiser', scope: 'field', icon: '🚶' };
    if (!s.users.some(function (u) { return u.id === 'U-FIELD'; })) {
      s.users.push({ id: 'U-FIELD', name: 'Madhava Das', role: 'fundraiser', dept: 'DON', center: 'HYD', email: 'madhava@hkmhyderabad.org', teamId: 'TM-DON' });
      s.users.push({ id: 'U-FIELD2', name: 'Gauri Devi', role: 'fundraiser', dept: 'DON', center: 'SEC', email: 'gauri@hkmhyderabad.org', teamId: 'TM-DON' });
    }
    if (s.rolePermissions && !s.rolePermissions.fundraiser) s.rolePermissions.fundraiser = ['contacts.view', 'contacts.edit', 'tasks.manage', 'calls.run'];
    // voice captures table
    if (!s.captures) {
      var hero = s.contacts.find(function (c) { return c.hero; }) || s.contacts[0];
      s.captures = [
        { id: 'CAP-1001', by: 'U-FIELD', ts: U.daysAgo(1).toISOString(), audioSec: 42, status: 'ingested',
          transcript: 'Met ' + hero.name + ' after mangala arati, he confirmed the Janmashtami Abhishekam seva of eleven thousand and asked for the 80G receipt on email. Send the receipt and thank him.',
          fields: { name: hero.name, mobile: hero.mobile, matchedContactId: hero.id, matchedDonorId: hero.donorId, matchConfidence: 0.96, seva: 'Festival Seva', pledgeInr: 11000, campaignId: 'CMP-J26', message: 'Confirmed Abhishekam seva ₹11,000; wants 80G receipt on email.', action: { type: 'Send 80G receipt + thank-you', due: 'Today 6 PM', priority: 'High' }, location: 'HKM Hyderabad temple' },
          aiReview: { score: 96, notes: 'High-confidence donor match; ingested to CRM + tasks created.' } },
        { id: 'CAP-1002', by: 'U-FIELD', ts: U.hoursFromNow(-5).toISOString(), audioSec: 31, status: 'needs_review',
          transcript: 'Someone at the Kondapur satsang, I think Ramesh or Rajesh, wants to know about Vrindavan Yatra for his parents, no number taken, follow up through the community coordinator.',
          fields: { name: 'Ramesh / Rajesh (?)', mobile: null, matchedContactId: null, matchedDonorId: null, matchConfidence: 0.38, seva: 'Yatra', pledgeInr: null, campaignId: 'CMP-VRJ', message: 'Yatra interest for parents; identity unclear, no mobile.', action: { type: 'Trace via community coordinator', due: 'This week', priority: 'Medium' }, location: 'Kondapur satsang' },
          aiReview: { score: 38, notes: 'Low-confidence identity + missing mobile — flagged for human review before ingestion.' } }
      ];
    }
    // today's visit plan (route for the field fundraiser)
    if (!s.visits) {
      var donors = s.contacts.filter(function (c) { return c.donorId && !c.consent.dnd; }).slice(0, 5);
      var slots = ['9:30 AM', '11:00 AM', '12:30 PM', '4:00 PM', '5:30 PM'];
      var purpose = ['Janmashtami seva ask', 'Yatra follow-up', 'Receipt hand-over + cultivation', 'Monthly Annadaan renewal', 'New family introduction'];
      s.visits = donors.map(function (c, i) {
        return { id: 'VIS-' + (2200 + i), contactId: c.id, name: c.name, area: c.city, time: slots[i], purpose: purpose[i],
          status: i === 0 ? 'done' : i === 1 ? 'checked-in' : 'planned', km: (2 + i * 1.7).toFixed(1) };
      });
    }
    store.commit ? null : null; // state mutated in place; persisted on next commit
  }
  App.patchState = patchState;

  /* ---------- routes ---------- */
  var ROUTES = [
    ['/', 'home'], ['/capture', 'capture'], ['/queue', 'queue'], ['/contacts', 'contacts'],
    ['/contact/:id', 'contact-detail'], ['/tasks', 'tasks'], ['/visits', 'visits'], ['/prospects', 'prospects'],
    ['/approvals', 'approvals'], ['/escalations', 'escalations'], ['/campaigns', 'campaigns'],
    ['/dashboard', 'dashboard'], ['/notifications', 'notifications'], ['/journey/:id', 'journey'], ['/more', 'more']
  ];
  ROUTES.forEach(function (r) { router.define(r[0], r[1]); });

  /* ---------- header ---------- */
  function header(screen, params) {
    var sess = store.getSession(); var u = store.currentUser() || {};
    var s = store.get();
    var unread = store.notifsFor().filter(function (n) { return !n.read; }).length +
      (s.alerts || []).filter(function (a) { return !a.read; }).length;
    var isHome = screen === 'home';
    var titles = App.screens[screen] && App.screens[screen].title;
    var t = typeof titles === 'function' ? titles(params) : (titles || 'Seva Sathi');
    return el('header.m-head', {}, [
      isHome
        ? el('button.m-avatar', { style: { background: U.colorFor(u.id) }, onclick: function () { router.go('/more'); }, text: U.initials(u.name || 'S') })
        : el('button.back', { onclick: function () { history.length > 1 ? history.back() : router.go('/'); }, 'aria-label': 'Back' }, '‹'),
      el('div.ttl', {}, isHome
        ? [el('b', { text: 'Hare Krishna, ' + (u.name || '').split(' ')[0] + ' 🙏' }), el('span', { text: store.roleLabel(u.role) + ' · ' + ((store.center(u.center) || {}).short || '') })]
        : [el('b', { text: t }), el('span', { text: (store.center(sess.centerId === 'ALL' ? u.center : sess.centerId) || {}).name || '' })]),
      el('span.offline-pill', { title: 'Working copy syncs to the central CRM' }, [el('span', { text: '●', style: { color: '#34d399', fontSize: '8px' } }), 'synced']),
      el('button.hbtn', { onclick: function () { router.go('/notifications'); }, 'aria-label': 'Notifications' }, [
        el('span', { text: '🔔' }), unread ? el('span.dot', { text: unread > 9 ? '9+' : unread }) : null
      ])
    ]);
  }

  /* ---------- bottom nav ---------- */
  var NAV = [
    { path: '/', screen: 'home', icon: '🏠', label: 'Home' },
    { path: '/contacts', screen: 'contacts', icon: '👥', label: 'Contacts' },
    null, // mic slot
    { path: '/tasks', screen: 'tasks', icon: '📋', label: 'Tasks', badge: function (s) { return s.tasks.filter(function (t) { return t.ownerId === store.getSession().userId && t.status !== 'Completed'; }).length || s.tasks.filter(function (t) { return t.status === 'Overdue'; }).length; } },
    { path: '/more', screen: 'more', icon: '☰', label: 'More' }
  ];
  function bottomNav(active) {
    var s = store.get();
    return el('nav.m-nav', {}, NAV.map(function (n) {
      if (!n) return el('div.ni.mic-hole', {}, [
        el('button.mic-fab', { onclick: function () { router.go('/capture'); }, 'aria-label': 'Voice capture' }, '🎙️'),
        el('span.mic-lbl', { text: 'Capture' })
      ]);
      var b = n.badge ? n.badge(s) : 0;
      var related = { home: ['home', 'dashboard', 'notifications'], contacts: ['contacts', 'contact-detail', 'journey'], tasks: ['tasks'], more: ['more', 'approvals', 'escalations', 'campaigns', 'prospects', 'visits', 'queue'] };
      var on = active === n.screen || (related[n.screen] || []).indexOf(active) > -1;
      return el('button.ni' + (on ? '.on' : ''), { onclick: function () { router.go(n.path); } }, [
        el('span.ic', { text: n.icon }), n.label, b ? el('span.bdg', { text: b > 9 ? '9+' : b }) : null
      ]);
    }));
  }

  /* ---------- render (atomic: build one shell, swap it in) ---------- */
  var rendering = false, renderQueued = false;
  function render() {
    if (rendering) { renderQueued = true; return; } // reentrancy guard — no interleaved appends
    rendering = true;
    try {
      var sess = store.getSession();
      var root = U.$('#app-root');
      var shell;

      if (!sess.authed) {
        shell = el('div.app-shell', {}, App.screens['login'].render());
      } else {
        var cur = router.getCurrent() || { screen: 'home', params: {}, query: {} };
        var screen = App.screens[cur.screen] || App.screens['home'];
        var content;
        try { content = screen.render(cur.params, cur.query); }
        catch (e) { console.error(e); content = el('div.card', {}, [el('b', { text: 'Screen error' }), el('div.t-sm.mut', { text: String(e.message) })]); }
        var body = el('main.m-body.anim-in', {}, content);
        shell = el('div.app-shell', {}, [header(cur.screen, cur.params), body, bottomNav(cur.screen)]);
      }

      // atomic swap — exactly one screen can ever exist, even under reentrant renders
      if (root.replaceChildren) root.replaceChildren(shell);
      else { U.clear(root); root.appendChild(shell); }
    } finally {
      rendering = false;
      if (renderQueued) { renderQueued = false; requestAnimationFrame(render); }
    }
  }

  /* ---------- boot ---------- */
  var hasCache = store.load();
  store.subscribe(function () { render(); });
  function start() { patchState(); router.start(function () { render(); }); }
  if (hasCache) start();
  else App.api.loadState().then(function (state) { store.hydrate(state); start(); })
    .catch(function () { store.hydrate(App.seed.build()); start(); });
})();
