/* Tax invoice for one booking (?id=<booking id>). Visible to the client who booked, and to admins
   (who open it from the admin portal with &admin=1). Company details come from admin Settings. */
(function (CL) {
  'use strict';
  const asAdmin = CL.qs('admin') === '1' && CL.store.get('adminSession', null);
  const me = asAdmin ? null : CL.session.require('client');
  if (!asAdmin && !me) return;
  const el = document.getElementById('inv');
  const b = CL.bookings.get(CL.qs('id') || '');
  document.getElementById('print').addEventListener('click', () => window.print());
  if (asAdmin) document.querySelector('.bar .back').setAttribute('href', CL.url('admin/index.html') + '#payments');

  if (!b || !b.payment || (!asAdmin && b.client.email !== me.email)) {
    document.getElementById('print').hidden = true;
    el.innerHTML = '<h1 style="font-size:28px;margin-bottom:10px">Invoice not found</h1><p class="muted" style="margin-bottom:20px">This invoice does not exist, or it belongs to a different account.</p><a class="btn btn-primary" href="' + CL.url('account.html') + '#invoices">Go to my invoices</a>';
    return;
  }

  const S = CL.settings(), co = S.company;
  const e = CL.expert(b.expertId) || { n: 'Expert', r: 'ca' };
  const taxable = Math.round(b.fee / 1.18 * 100) / 100, gst = Math.round((b.fee - taxable) * 100) / 100;
  const inr = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const paidAt = new Date(b.payment.paidAt);
  const hsn = co.hsn || co.sac || '998311';
  const refunded = b.refund && b.refund.status === 'refunded';
  document.title = 'Invoice ' + b.invoiceNo + ' | Counsellore';

  el.innerHTML =
    '<div class="top"><div><img src="' + CL.url('assets/logo.png') + '" alt="Counsellore. Your Business. Our Expertise.">' +
    '<div class="from"><b style="color:var(--ink)">' + CL.esc(co.name || 'Counsellore LLP') + '</b>' + (co.address ? '<br>' + CL.esc(co.address) : '') + (co.gstin ? '<br>GSTIN: <b style="color:var(--ink)">' + CL.esc(co.gstin) + '</b> · State code: ' + CL.esc(co.gstin.slice(0, 2)) + (co.gstin.slice(0, 2) === '24' ? ' (Gujarat)' : '') : '') + '<br>' + CL.esc(S.supportEmail) + ' · ' + CL.esc(S.supportPhone) + '</div></div>' +
    '<div class="title"><h1>Tax Invoice</h1><div class="no">' + CL.esc(b.invoiceNo) + '</div><div class="paid' + (refunded ? ' refunded' : '') + '">' + (refunded ? 'REFUNDED' : 'PAID') + '</div></div></div>' +
    '<div class="meta"><div><h2>Billed to</h2><p><b>' + CL.esc(b.client.name) + '</b><br>' + CL.esc(b.client.email) + '<br>' + CL.esc(b.client.phone) + '</p></div>' +
    '<div><h2>Invoice date</h2><p><b>' + CL.fmtDate(paidAt, { day: 'numeric', month: 'long', year: 'numeric' }) + '</b></p></div>' +
    '<div><h2>Booking</h2><p><b>' + CL.esc(b.id) + '</b><br>Consultation by phone' + (b.status === 'cancelled' ? '<br>Cancelled' : '') + '</p></div></div>' +
    '<table><thead><tr><th scope="col">Description</th><th scope="col">HSN</th><th scope="col">Amount</th></tr></thead><tbody>' +
    '<tr><td><div class="d">Expert consultation, up to ' + (b.minutes || 30) + ' minutes</div><div class="s">With ' + CL.ROLE[e.r].short + ' ' + CL.esc(e.n) + '<br>' + CL.fmtDate(CL.parseYmd(b.date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + CL.fmtTime(b.time) + ' IST</div><div class="s">Management consultancy services</div></td><td>' + CL.esc(hsn) + '</td><td>' + inr(taxable) + '</td></tr></tbody></table>' +
    '<div class="totals"><div><span>Taxable value</span><span>' + inr(taxable) + '</span></div><div><span>GST @ 18%</span><span>' + inr(gst) + '</span></div><div class="grand"><span>Total paid</span><span>' + inr(b.fee) + '</span></div>' +
    (refunded ? '<div style="color:var(--red)"><span>Refunded on ' + CL.fmtDate(new Date(b.refund.at), { day: 'numeric', month: 'short', year: 'numeric' }) + '</span><span>−' + inr(b.fee) + '</span></div>' : '') + '</div>' +
    '<div class="pay"><div><span>Paid via</span>' + CL.esc(b.payment.method || 'Razorpay') + '</div><div><span>Payment ID</span>' + CL.esc(b.payment.paymentId) + '</div><div><span>Paid on</span>' + CL.fmtDate(paidAt, { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + paidAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + '</div></div>' +
    '<p class="foot">This is a computer-generated invoice and does not need a signature. GST is split into CGST and SGST, or charged as IGST, according to the place of supply. Refunds follow our refund policy.</p>';
})(window.CL);
