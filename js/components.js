/* ============================================================
   Seva Sathi — mobile UI kit (App.ui)
   Same store/data as desktop; mobile-native presentation.
   ============================================================ */
window.App = window.App || {};

App.ui = (function () {
  var U = App.util, el = U.el;

  /* ---------- toast ---------- */
  function toast(opts) {
    if (typeof opts === 'string') opts = { msg: opts };
    var kind = opts.kind === 'success' ? 'ok' : opts.kind === 'error' ? 'err' : opts.kind === 'warn' ? 'warn' : '';
    var icons = { ok: '✓', err: '✕', warn: '⚠', '': 'ℹ' };
    var node = el('div.toast' + (kind ? '.' + kind : ''), {}, [
      el('span', { text: icons[kind], style: { fontSize: '15px' } }),
      el('div', {}, [opts.title ? el('b', { text: opts.title }) : null, el('span', { text: opts.msg || '' })])
    ]);
    var region = U.$('#toast-region');
    region.appendChild(node);
    setTimeout(function () { node.style.transition = 'opacity .3s'; node.style.opacity = '0'; setTimeout(function () { node.remove(); }, 320); }, opts.duration || 2800);
  }

  /* ---------- bottom sheet ---------- */
  function sheet(opts) {
    var region = U.$('#sheet-region');
    U.clear(region);
    var body = typeof opts.body === 'function' ? opts.body() : opts.body;
    var node = el('div.sheet', {}, [
      el('div.grab'),
      el('div.sh-h', {}, [
        el('div', { style: { minWidth: 0, flex: 1 } }, [el('b', { text: opts.title }), opts.subtitle ? el('span', { text: opts.subtitle }) : null]),
        el('button.sh-x', { onclick: close, 'aria-label': 'Close' }, '✕')
      ]),
      el('div.sh-b', {}, body),
      opts.actions && opts.actions.length ? el('div.sh-f', {}, opts.actions.map(function (a) {
        return el('button.btn' + (a.variant ? '.' + a.variant : ''), { onclick: function () { if (a.onClick) { var r = a.onClick(); if (r !== false) close(); } else close(); } }, a.label);
      })) : null
    ]);
    region.appendChild(el('div.scrim', { onclick: function () { if (opts.dismissable !== false) close(); } }));
    region.appendChild(node);
    region.classList.add('show'); region.setAttribute('aria-hidden', 'false');
    function close() { region.classList.remove('show'); region.setAttribute('aria-hidden', 'true'); U.clear(region); if (opts.onClose) opts.onClose(); }
    return { close: close, node: node };
  }
  function closeSheet() { var r = U.$('#sheet-region'); r.classList.remove('show'); U.clear(r); }
  function confirm(opts) {
    return sheet({ title: opts.title || 'Confirm', subtitle: opts.subtitle,
      body: el('div', { html: opts.message || '', style: { fontSize: '13.5px', color: 'var(--text-2)', padding: '4px 0 8px' } }),
      actions: [{ label: opts.cancelLabel || 'Cancel', variant: 'ghost' }, { label: opts.confirmLabel || 'Confirm', variant: opts.variant || 'pri', onClick: opts.onConfirm }] });
  }

  /* ---------- badges ---------- */
  var STATUS = {
    approved: 'green', pending: 'amber', pending_approval: 'amber', pending_ai: 'violet', rejected: 'red', draft: 'blue',
    review: 'amber', production: 'green', active: 'green', paused: 'amber', live: 'green', ingested: 'green', needs_review: 'red',
    Connected: 'green', Donated: 'green', Interested: 'blue', Callback: 'amber', 'Not interested': 'blue',
    Open: 'blue', Overdue: 'red', Completed: 'green', 'In progress': 'amber', Resolved: 'green', Escalate: 'red',
    sent: 'blue', delivered: 'teal', read: 'indigo', replied: 'green', failed: 'red', 'No answer': 'blue',
    planned: 'blue', 'checked-in': 'amber', done: 'green', armed: 'green', needs_approval: 'amber', ready: 'green', imported: 'green'
  };
  function badge(text, variant, dot) {
    return el('span.bdge' + (variant ? '.bg-' + variant : ''), {}, [dot ? el('span.d') : null, String(text)]);
  }
  function statusBadge(status, dot) { return badge(String(status || '').replace(/_/g, ' '), STATUS[status] || null, dot); }
  function slaBadge(kind, item) {
    var st = App.store.slaState(kind, item);
    if (st.state === 'none') return null;
    return badge(st.label, st.state === 'breached' ? 'red' : st.state === 'at_risk' ? 'amber' : 'green', true);
  }
  function conf(v) { // confidence pill
    var p = Math.round(v * 100);
    return badge(p + '%', p >= 85 ? 'green' : p >= 65 ? 'amber' : 'red');
  }
  function avatar(name, id, size) {
    return el('span.lv', { style: { background: U.colorFor(id || name), width: (size || 38) + 'px', height: (size || 38) + 'px', borderRadius: '13px' }, text: U.initials(name) });
  }
  function idc(id) { return el('span.idc', { text: id }); }

  /* ---------- list item ---------- */
  function li(o) {
    return el('div.li', { onclick: o.onClick || null, style: o.onClick ? { cursor: 'pointer' } : null }, [
      o.avatarName ? avatar(o.avatarName, o.avatarId) : (o.icon ? el('span.lv', { style: { background: o.iconBg || 'var(--accent-soft)', color: 'var(--text)', fontSize: '17px' }, text: o.icon }) : null),
      el('div.lm', {}, [
        el('div.row.gap6', {}, [el('b', { text: o.title }), o.badge || null]),
        o.sub ? el('span', { text: o.sub }) : null,
        o.sub2 ? el('span', { text: o.sub2 }) : null
      ]),
      o.right ? el('div.lr', {}, o.right) : null,
      o.onClick && o.chev !== false ? el('span.chev', { text: '›' }) : null
    ]);
  }

  /* ---------- section / kpi / bar ---------- */
  function sect(title, rightLabel, onRight) {
    return el('div.sect', {}, [el('b', { text: title }), rightLabel ? el('span.rt', { onclick: onRight, text: rightLabel, style: { cursor: 'pointer' } }) : null]);
  }
  function kpi(label, value, sub, hi) {
    return el('div.kpi' + (hi ? '.hi' : ''), {}, [el('div.kl', { text: label }), el('div.kv', { text: value }), sub ? el('div.ks', { text: sub }) : null]);
  }
  function bar(pct, variant) { return el('div.bar' + (variant ? '.' + variant : ''), {}, el('i', { style: { width: Math.max(0, Math.min(100, pct)) + '%' } })); }
  function note(kind, html, icon) { return el('div.note.' + kind, {}, [el('span', { text: icon || 'ℹ' }), el('div', { html: html })]); }
  function empty(icon, title, sub) { return el('div.empty', {}, [el('div.ei', { text: icon }), el('b', { text: title }), sub ? el('div.t-sm', { text: sub }) : null]); }
  function chips(items, active, onPick) {
    return el('div.chips', {}, items.map(function (it) {
      var id = typeof it === 'string' ? it : it.id, lbl = typeof it === 'string' ? it : it.label;
      return el('button.chip' + (id === active ? '.on' : ''), { onclick: function () { onPick(id); } }, lbl);
    }));
  }
  function fld(label, input) { return el('div.fld', {}, [el('label', { text: label }), input]); }

  /* consent badges */
  function consent(c) {
    if (c.dnd) return badge('DND', 'red', true);
    if (c.optOut) return badge('Opt-out', 'amber', true);
    return badge('Consented', 'green', true);
  }

  return { toast: toast, sheet: sheet, closeSheet: closeSheet, confirm: confirm, badge: badge, statusBadge: statusBadge,
    slaBadge: slaBadge, conf: conf, avatar: avatar, idc: idc, li: li, sect: sect, kpi: kpi, bar: bar, note: note,
    empty: empty, chips: chips, fld: fld, consent: consent };
})();
