/* Specialisation picker: major heads, each opening the minor heads under it.
   Used by the Join form (for-professionals.html) and the professional dashboard. Requires core.js, data.js.

   const picker = CL.specPicker(host, 'ca', { majors: [...], subs: { major: [minor] } }, onChange);
   picker.value()   -> { majors: [...], subs: {...} }
   picker.problem() -> error text, or '' when every chosen major has at least one minor head */
(function (CL) {
  'use strict';
  let uid = 0;

  CL.specPicker = (host, role, initial, onChange) => {
    const list = CL.SPECS[role] || [];
    const sel = { majors: new Set((initial && initial.majors) || []), subs: {} };
    Object.keys((initial && initial.subs) || {}).forEach(m => { sel.subs[m] = new Set(initial.subs[m]); });
    const id = 'sp' + (++uid);

    function count(m, minors) { const n = (sel.subs[m] || new Set()).size; return n ? n + ' of ' + minors.length : 'Choose what you handle'; }
    function render() {
      host.innerHTML = '<div class="sp">' + list.map(([m, minors], i) => {
        const on = sel.majors.has(m);
        return '<div class="sp-group' + (on ? ' on' : '') + '" data-i="' + i + '">' +
          '<label class="sp-major"><input type="checkbox" data-major="' + i + '"' + (on ? ' checked' : '') + ' aria-controls="' + id + '-m' + i + '" aria-expanded="' + on + '">' +
          '<span class="sp-box" aria-hidden="true"></span><span class="sp-name">' + CL.esc(m) + '</span>' +
          '<span class="sp-count">' + (on ? count(m, minors) : minors.length + ' areas') + '</span></label>' +
          '<div class="sp-minors" id="' + id + '-m' + i + '"' + (on ? '' : ' hidden') + '>' +
          '<div class="sp-chips" role="group" aria-label="' + CL.esc(m) + ': what you handle">' +
          minors.map((x, j) => '<label><input type="checkbox" data-minor="' + i + '.' + j + '"' + ((sel.subs[m] || new Set()).has(x) ? ' checked' : '') + '><span>' + CL.esc(x) + '</span></label>').join('') + '</div>' +
          '<button type="button" class="sp-all" data-all="' + i + '">' + ((sel.subs[m] || new Set()).size === minors.length ? 'Clear all' : 'Select all') + '</button>' +
          '</div></div>';
      }).join('') + '</div>';
    }
    function refreshGroup(i) {
      const [m, minors] = list[i], g = host.querySelector('.sp-group[data-i="' + i + '"]');
      g.querySelector('.sp-count').textContent = sel.majors.has(m) ? count(m, minors) : minors.length + ' areas';
      g.querySelector('.sp-all').textContent = (sel.subs[m] || new Set()).size === minors.length ? 'Clear all' : 'Select all';
      g.classList.remove('sp-missing');
    }
    host.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.major !== undefined) {
        const i = Number(t.dataset.major), [m] = list[i], g = t.closest('.sp-group');
        if (t.checked) sel.majors.add(m); else { sel.majors.delete(m); delete sel.subs[m]; g.querySelectorAll('[data-minor]').forEach(c => { c.checked = false; }); }
        g.classList.toggle('on', t.checked);
        g.querySelector('.sp-minors').hidden = !t.checked;
        t.setAttribute('aria-expanded', String(t.checked));
        refreshGroup(i);
        if (t.checked) { const first = g.querySelector('[data-minor]'); if (first) first.focus({ preventScroll: true }); }
      } else if (t.dataset.minor !== undefined) {
        const [i, j] = t.dataset.minor.split('.').map(Number), [m, minors] = list[i];
        const s = sel.subs[m] || (sel.subs[m] = new Set());
        if (t.checked) s.add(minors[j]); else s.delete(minors[j]);
        refreshGroup(i);
      }
      if (onChange) onChange(api.value());
    });
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-all]'); if (!b) return;
      const i = Number(b.dataset.all), [m, minors] = list[i], all = (sel.subs[m] || new Set()).size === minors.length;
      sel.subs[m] = new Set(all ? [] : minors);
      b.closest('.sp-group').querySelectorAll('[data-minor]').forEach(c => { c.checked = !all; });
      refreshGroup(i);
      if (onChange) onChange(api.value());
    });

    const api = {
      value() {
        const majors = list.map(x => x[0]).filter(m => sel.majors.has(m)), subs = {};
        majors.forEach(m => { const minors = list.find(x => x[0] === m)[1]; subs[m] = minors.filter(x => (sel.subs[m] || new Set()).has(x)); });
        return { majors, subs };
      },
      problem() {
        const v = api.value();
        if (!v.majors.length) return 'Choose at least one specialisation';
        const missing = v.majors.find(m => !v.subs[m].length);
        if (missing) {
          const g = host.querySelector('.sp-group[data-i="' + list.findIndex(x => x[0] === missing) + '"]');
          g.classList.add('sp-missing'); g.scrollIntoView({ block: 'center', behavior: 'smooth' });
          return 'Choose what you handle under ' + missing;
        }
        return '';
      }
    };
    render();
    return api;
  };

  /** Listing helper: a quiet "Handles ..." line that opens to the full grouped list. '' when none chosen. */
  CL.handlesHtml = e => {
    const all = CL.subsList(e);
    if (!all.length) return '';
    const short = s => s.replace(/\s*\(.*?\)\s*/g, '').replace(/ under Companies Act, 2013$/, '');
    const head = all.slice(0, 2).map(short), more = all.length - head.length;
    return '<details class="handles"><summary><span class="h-k">Handles</span> ' + CL.esc(head.join(', ')) + (more > 0 ? ' <span class="h-more">+' + more + ' more</span>' : '') + '</summary>' +
      '<dl>' + Object.keys(e.subs).map(m => '<dt>' + CL.esc(m) + '</dt><dd>' + e.subs[m].map(x => CL.esc(x)).join(' · ') + '</dd>').join('') + '</dl></details>';
  };
})(window.CL);
