/* Admin portal: Payments and Settings. Requires admin.js. */
(function (CL) {
  'use strict';
  const A = CL.Admin;
  const $ = id => document.getElementById(id);
  const isRefunded = b => !!(b.refund && b.refund.status === 'refunded');
  const split = total => { const taxable = Math.round(total / 1.18 * 100) / 100; return { taxable, gst: Math.round((total - taxable) * 100) / 100 }; };

  /* ================= Payments ================= */
  let month = '';
  A.view('payments', el => {
    const paid = CL.bookings.all().filter(b => b.payment).sort((a, b) => b.payment.paidAt.localeCompare(a.payment.paidAt));
    const months = Array.from(new Set(paid.map(b => b.payment.paidAt.slice(0, 7))));
    if (month && !months.includes(month)) month = '';
    const mLabel = m => new Date(m + '-01T00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    el.innerHTML = A.head('payments', 'Payments', 'Consultation fees collected through Razorpay, refunds, and what each professional brought in.',
      paid.length ? '<button type="button" class="btn btn-ghost" id="pay-csv">Export for accounts (CSV)</button>' : '') +
      (paid.length ? '<div class="toolbar">' + A.select('pay-m', 'Month', [['', 'All time']].concat(months.map(m => [m, mLabel(m)])), month) + '</div>' : '') +
      '<div id="pay-body"></div>';
    const body = $('pay-body');
    if (!paid.length) { body.innerHTML = A.empty('No payments yet', 'Fees paid when clients book a consultation show here, with refunds and invoices.'); return; }

    const draw = () => {
      const rows = paid.filter(b => !month || b.payment.paidAt.slice(0, 7) === month);
      const gross = rows.reduce((s, b) => s + b.fee, 0), refunds = rows.filter(isRefunded).reduce((s, b) => s + b.fee, 0), net = gross - refunds;
      const byExpert = {};
      rows.forEach(b => {
        const x = byExpert[b.expertId] || (byExpert[b.expertId] = { calls: 0, done: 0, net: 0 });
        x.calls++; if (A.state(b) === 'completed') x.done++; if (!isRefunded(b)) x.net += b.fee;
      });
      body.innerHTML = '<div class="kpis"><div class="kpi"><b>' + A.money(gross) + '</b><span>Collected</span><small>' + rows.length + ' paid ' + (rows.length === 1 ? 'booking' : 'bookings') + '</small></div>' +
        '<div class="kpi"><b>' + A.money(refunds) + '</b><span>Refunded</span><small>' + rows.filter(isRefunded).length + ' refunds</small></div>' +
        '<div class="kpi"><b>' + A.money(net) + '</b><span>Net of refunds</span><small>Including GST</small></div>' +
        '<div class="kpi"><b>' + A.money(split(net).gst) + '</b><span>GST in net revenue</span><small>18%, included in the fee</small></div></div>' +
        '<div class="cols"><div><h2 style="font-size:19px;margin-bottom:12px">Transactions</h2><div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Paid</th><th scope="col">Invoice</th><th scope="col">Client</th><th scope="col" class="num">Amount</th><th scope="col">Status</th></tr></thead><tbody>' +
        rows.map(b => '<tr class="clickable" data-bk="' + b.id + '"><td data-label="Paid" class="nowrap">' + A.d(b.payment.paidAt) + '</td>' +
          '<td data-label="Invoice"><a href="../invoice.html?id=' + encodeURIComponent(b.id) + '&admin=1" target="_blank" rel="noopener">' + CL.esc(b.invoiceNo) + '</a><span class="sub">' + CL.esc(b.payment.paymentId) + '</span></td>' +
          '<td data-label="Client"><b>' + CL.esc(b.client.name) + '</b><span class="sub">with ' + CL.esc(A.expertName(b.expertId)) + '</span></td>' +
          '<td data-label="Amount" class="num">' + A.money(b.fee) + '</td>' +
          '<td data-label="Status">' + (isRefunded(b) ? '<span class="tag tag--red">Refunded</span>' : '<span class="tag tag--teal">Paid</span>') + '</td></tr>').join('') +
        '</tbody></table></div></div>' +
        '<div><div class="box"><h2>By professional</h2><ul class="mini">' +
        Object.keys(byExpert).sort((a, b) => byExpert[b].net - byExpert[a].net).map(id => {
          const e = CL.expert(id) || { n: 'Removed expert', r: 'ca' }, x = byExpert[id];
          return '<li>' + CL.avatar(e) + '<div class="grow"><b>' + CL.esc(e.n) + '</b><span>' + x.calls + ' booked, ' + x.done + ' completed</span></div><span class="when" style="color:var(--ink);font-weight:600">' + A.money(x.net) + '</span></li>';
        }).join('') + '</ul><p class="hint" style="margin-top:12px">Fees collected, net of refunds. Payouts follow the professional terms.</p></div></div></div>';
    };
    const m = $('pay-m'); if (m) m.addEventListener('change', e => { month = e.target.value; draw(); });
    body.addEventListener('click', e => { if (e.target.closest('a')) return; const t = e.target.closest('[data-bk]'); if (t) A.openBooking(t.dataset.bk); });
    $('pay-csv').addEventListener('click', () => {
      const rows = paid.filter(b => !month || b.payment.paidAt.slice(0, 7) === month);
      A.csv('counsellore-payments' + (month ? '-' + month : '') + '.csv',
        ['Invoice', 'Invoice date', 'Booking ID', 'Client', 'Client email', 'Expert', 'HSN', 'Taxable value', 'GST 18%', 'Total', 'Payment ID', 'Refunded on'],
        rows.map(b => { const s = split(b.fee), co = CL.settings().company; return [b.invoiceNo, b.payment.paidAt.slice(0, 10), b.id, b.client.name, b.client.email, A.expertName(b.expertId), co.hsn || co.sac || '998311', s.taxable, s.gst, b.fee, b.payment.paymentId, isRefunded(b) ? b.refund.at.slice(0, 10) : '']; }));
      A.log('Exported payments', month ? mLabel(month) : 'All time');
    });
    draw();
  });

  /* ================= Settings ================= */
  A.view('settings', el => {
    const S = CL.settings();
    el.innerHTML = A.head('settings', 'Settings', 'These apply to the whole website as soon as you save.') +
      '<form method="post" id="st-form" novalidate>' +
      '<div class="panel"><h3>Consultations</h3><p class="muted">The fee is charged when a client books and is shown everywhere on the site.</p>' +
      '<div class="form-grid"><div class="f"><label for="st-fee">Fee per call, including GST (₹)</label><input class="input" id="st-fee" name="fee" type="number" min="1" max="100000" step="1" inputmode="numeric" value="' + S.fee + '" data-rules="required" data-msg-required="Enter the fee"></div>' +
      '<div class="f"><label for="st-min">Call length</label><select class="input" id="st-min" name="callMinutes">' + [15, 20, 30, 45, 60].map(m => '<option value="' + m + '"' + (m === Number(S.callMinutes) ? ' selected' : '') + '>Up to ' + m + ' minutes</option>').join('') + '</select></div></div>' +
      '<div class="set-row"><div><b>Take new bookings</b><span>Turn off to pause all bookings, for example during a holiday. Existing calls are not affected.</span></div><label class="switch"><input type="checkbox" name="bookingsOpen"' + (S.bookingsOpen ? ' checked' : '') + ' aria-label="Take new bookings"><span></span></label></div></div>' +
      '<div class="panel"><h3>Announcement</h3><p class="muted">A short line shown at the top of every page. Leave empty to hide it.</p>' +
      '<div class="f"><label for="st-ann">Announcement text</label><input class="input" id="st-ann" name="announcement" maxlength="140" value="' + CL.esc(S.announcement || '') + '" placeholder="For example: Bookings are closed on 26 January for Republic Day."></div></div>' +
      '<div class="panel"><h3>Contact details</h3><p class="muted">Used in the header, footer, WhatsApp buttons and emails.</p><div class="form-grid">' +
      '<div class="f"><label for="st-wa">WhatsApp number, with country code</label><input class="input" id="st-wa" name="waNumber" inputmode="numeric" value="' + CL.esc(S.waNumber) + '" data-rules="required" data-msg-required="Enter the WhatsApp number"><div class="hint">Digits only, for example 916354829011.</div></div>' +
      '<div class="f"><label for="st-wad">WhatsApp number as shown</label><input class="input" id="st-wad" name="waDisplay" value="' + CL.esc(S.waDisplay) + '" data-rules="required" data-msg-required="Enter how the number is shown"></div>' +
      '<div class="f"><label for="st-se">Support email</label><input class="input" id="st-se" name="supportEmail" type="email" value="' + CL.esc(S.supportEmail) + '" data-rules="required email" data-msg-required="Enter the support email"></div>' +
      '<div class="f"><label for="st-sp">Support phone</label><input class="input" id="st-sp" name="supportPhone" value="' + CL.esc(S.supportPhone) + '" data-rules="required" data-msg-required="Enter the support phone"></div></div></div>' +
      '<div class="panel"><h3>Invoice details</h3><p class="muted">Printed on every tax invoice. Invoices are issued to the individual client, by name.</p><div class="form-grid">' +
      '<div class="f"><label for="st-cn">Name on invoices</label><input class="input" id="st-cn" name="coName" placeholder="Counsellore LLP" value="' + CL.esc(S.company.name) + '"><div class="hint">The legal name on the GST registration.</div></div>' +
      '<div class="f"><label for="st-gst">GSTIN</label><input class="input" id="st-gst" name="coGstin" maxlength="15" value="' + CL.esc(S.company.gstin) + '" data-rules="gstin"></div>' +
      '<div class="f full"><label for="st-ca">Registered address</label><textarea class="input" id="st-ca" name="coAddress" rows="2">' + CL.esc(S.company.address) + '</textarea></div>' +
      '<div class="f"><label for="st-hsn">HSN code</label><input class="input" id="st-hsn" name="coHsn" maxlength="8" inputmode="numeric" value="' + CL.esc(S.company.hsn || S.company.sac || '998311') + '"><div class="hint">998311: management consultancy services.</div></div></div></div>' +
      '<div class="save-bar"><button type="submit" class="btn btn-primary btn-lg">Save settings</button></div></form>' +

      '<div class="panel" style="margin-top:28px"><h3>Admin team</h3><p class="muted">People who can sign in to this portal.</p><ul class="mini" id="st-admins"></ul>' +
      '<form method="post" id="st-add" class="form-grid" style="margin-top:16px"><div class="f"><label for="st-an">Name</label><input class="input" id="st-an" name="name" data-rules="required" data-msg-required="Enter their name"></div>' +
      '<div class="f"><label for="st-ae">Email</label><input class="input" id="st-ae" name="email" type="email" data-rules="required email" data-msg-required="Enter their email"></div>' +
      '<div class="full"><button type="submit" class="btn btn-ghost">Add admin</button></div></form></div>' +

      '<div class="panel"><h3>Data</h3><p class="muted">This build keeps its data in this browser. Download a backup before clearing the browser or moving to another computer.</p>' +
      '<div class="set-row"><div><b>Download a backup</b><span>Bookings, professionals, clients, posts, messages and settings, as one JSON file.</span></div><button type="button" class="btn btn-ghost" id="st-export">Download backup</button></div>' +
      '<div class="set-row"><div><b>Restore a backup</b><span>Replaces everything here with the contents of a backup file.</span></div><label class="btn btn-ghost" for="st-import">Choose file</label><input type="file" id="st-import" accept="application/json,.json" class="sr-only"></div>' +
      '<div class="set-row"><div><b>Erase all data</b><span>Deletes every booking, account, application, post and setting in this browser.</span></div><button type="button" class="btn btn-ghost" id="st-wipe" style="color:var(--red)">Erase all data</button></div></div>';

    CL.form($('st-form'), v => {
      const wa = String(v.waNumber).replace(/\D/g, '');
      if (wa.length < 11 || wa.length > 15) { CL.toast('Enter the WhatsApp number with its country code, for example 916354829011', 'error'); $('st-wa').focus(); return; }
      const fee = Math.round(Number(v.fee));
      if (!(fee >= 1 && fee <= 100000)) { CL.toast('Enter a fee between ₹1 and ₹1,00,000', 'error'); $('st-fee').focus(); return; }
      const before = CL.settings();
      const next = Object.assign({}, CL.store.get('settings', {}), {
        fee, callMinutes: Number(v.callMinutes), bookingsOpen: !!v.bookingsOpen, announcement: v.announcement.trim(),
        waNumber: wa, waDisplay: v.waDisplay.trim(), supportEmail: v.supportEmail.trim().toLowerCase(), supportPhone: v.supportPhone.trim(),
        company: { name: v.coName.trim(), address: v.coAddress.trim(), gstin: v.coGstin.trim().toUpperCase(), hsn: v.coHsn.trim() || '998311' }
      });
      CL.store.set('settings', next);
      const changed = [];
      if (before.fee !== fee) changed.push('fee ' + A.money(before.fee) + ' to ' + A.money(fee));
      if (before.bookingsOpen !== next.bookingsOpen) changed.push(next.bookingsOpen ? 'bookings opened' : 'bookings paused');
      if ((before.announcement || '') !== next.announcement) changed.push(next.announcement ? 'announcement set' : 'announcement removed');
      if (before.waNumber !== wa || before.supportEmail !== next.supportEmail || before.supportPhone !== next.supportPhone || before.waDisplay !== next.waDisplay) changed.push('contact details');
      if (JSON.stringify(before.company) !== JSON.stringify(next.company)) changed.push('invoice details');
      if (before.callMinutes !== next.callMinutes) changed.push('call length ' + next.callMinutes + ' min');
      A.log('Changed settings', changed.join(', ') || 'no changes');
      CL.toast('Settings saved'); A.refresh();
    });

    /* Admin team */
    const drawAdmins = () => {
      const admins = CL.settings().admins;
      $('st-admins').innerHTML = admins.map(a => '<li><span class="av" aria-hidden="true">' + CL.initials(a.name) + '</span><div class="grow"><b>' + CL.esc(a.name) + (a.email === A.me.email ? ' (you)' : '') + '</b><span>' + CL.esc(a.email) + '</span></div>' +
        (a.email !== A.me.email && admins.length > 1 ? '<button type="button" class="btn btn-link btn-sm" data-rm="' + CL.esc(a.email) + '">Remove</button>' : '') + '</li>').join('');
    };
    const saveAdmins = list => { const s = CL.store.get('settings', {}); s.admins = list; CL.store.set('settings', s); };
    CL.form($('st-add'), v => {
      const email = v.email.trim().toLowerCase(), admins = CL.settings().admins;
      if (admins.some(a => a.email === email)) { CL.toast('That email is already an admin', 'error'); return; }
      saveAdmins(admins.concat({ email, name: v.name.trim() }));
      A.log('Added admin', email); $('st-add').reset(); CL.toast(v.name.trim() + ' can now sign in'); drawAdmins();
    });
    $('st-admins').addEventListener('click', e => {
      const t = e.target.closest('[data-rm]'); if (!t) return;
      A.confirm({ title: 'Remove ' + CL.esc(t.dataset.rm) + '?', message: 'They can no longer sign in to the admin portal.', yes: 'Remove admin', danger: true,
        onYes: () => { saveAdmins(CL.settings().admins.filter(a => a.email !== t.dataset.rm)); A.log('Removed admin', t.dataset.rm); drawAdmins(); } });
    });
    drawAdmins();

    /* Backup, restore, erase */
    const KEY = 'counsellore:';
    const dump = () => { const out = {}; CL.store.keys().filter(k => k !== 'session' && k !== 'adminSession').forEach(k => { out[k] = CL.store.get(k, null); }); return out; };
    $('st-export').addEventListener('click', () => {
      CL.download('counsellore-backup-' + CL.ymd(new Date()) + '.json', JSON.stringify({ app: 'counsellore', version: 1, exportedAt: new Date().toISOString(), data: dump() }, null, 2), 'application/json');
      A.log('Downloaded a backup');
    });
    $('st-import').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then(txt => {
        let json;
        try { json = JSON.parse(txt); } catch (err) { throw new Error('That file is not a Counsellore backup'); }
        if (!json || json.app !== 'counsellore' || typeof json.data !== 'object') throw new Error('That file is not a Counsellore backup');
        A.confirm({ title: 'Restore this backup?', message: 'Everything in this browser is replaced with the backup from ' + A.dt(json.exportedAt) + '. Download a backup of the current data first if you might need it.', yes: 'Restore backup', danger: true,
          onYes: () => {
            CL.store.keys().filter(k => k !== 'adminSession').forEach(k => CL.store.remove(k));
            Object.keys(json.data).forEach(k => { if (/^[\w:@.+-]+$/.test(k)) CL.store.set(k, json.data[k]); });
            CL.adminLog('Restored a backup', file.name); location.reload();
          } });
      }).catch(err => CL.toast(err.message, 'error')).finally(() => { e.target.value = ''; });
    });
    $('st-wipe').addEventListener('click', () => A.confirm({
      title: 'Erase all data?', message: 'Every booking, account, application, post, message and setting in this browser is deleted, and you are signed out. This cannot be undone. Download a backup first if you need one.',
      yes: 'Erase everything', danger: true,
      onYes: () => { CL.store.clearAll(); location.replace('login.html'); }
    }));
  });
})(window.CL);
