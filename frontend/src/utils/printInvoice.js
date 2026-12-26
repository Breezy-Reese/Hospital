import { kes } from "./money";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const day = (d) => (d ? new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "");

// Opens a clean printable copy of one invoice in a new window.
export function printInvoice(inv, hospital = {}) {
  const rows = inv.items
    .map(
      (i) => `<tr><td>${esc(i.description)}</td><td class="r">${i.quantity}</td><td class="r">${kes(i.unitPrice)}</td><td class="r">${kes(i.quantity * i.unitPrice)}</td></tr>`
    )
    .join("");
  const pays = inv.payments
    .map((p) => `<tr><td>${day(p.date)}</td><td>${esc(p.method)}${p.reference ? " · " + esc(p.reference) : ""}</td><td class="r">${kes(p.amount)}</td></tr>`)
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(inv.invoiceNumber)}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:32px;font-size:14px}
  h1{margin:0;font-size:22px} .muted{color:#555} table{width:100%;border-collapse:collapse;margin-top:16px}
  th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left} th{font-size:12px;text-transform:uppercase;color:#555}
  .r{text-align:right} .tot td{border:none;padding:4px 8px} .big{font-size:16px;font-weight:bold}
  .head{display:flex;justify-content:space-between;align-items:flex-start}
</style></head><body>
<div class="head"><div><h1>${esc(hospital.name || "Hospital")}</h1>
<div class="muted">${esc(hospital.address || "")}<br>${esc(hospital.phone || "")}</div></div>
<div style="text-align:right"><h1>INVOICE</h1><div>${esc(inv.invoiceNumber)}</div>
<div class="muted">Date: ${day(inv.createdAt)}${inv.dueDate ? "<br>Due: " + day(inv.dueDate) : ""}</div></div></div>
<p><b>Patient:</b> ${esc(inv.patient?.name)}</p>
<table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<table class="tot" style="width:50%;margin-left:auto">
<tr><td>Subtotal</td><td class="r">${kes(inv.subtotal)}</td></tr>
${inv.discount ? `<tr><td>Discount</td><td class="r">- ${kes(inv.discount)}</td></tr>` : ""}
<tr class="big"><td>Total</td><td class="r">${kes(inv.total)}</td></tr>
<tr><td>Paid</td><td class="r">${kes(inv.paid)}</td></tr>
<tr class="big"><td>Balance due</td><td class="r">${kes(inv.balance)}</td></tr></table>
${pays ? `<h3>Payments</h3><table><thead><tr><th>Date</th><th>Method</th><th class="r">Amount</th></tr></thead><tbody>${pays}</tbody></table>` : ""}
${inv.notes ? `<p class="muted">Notes: ${esc(inv.notes)}</p>` : ""}
</body></html>`;

  const w = window.open("", "_blank", "width=820,height=900");
  if (!w) {
    alert("Your browser blocked the print window. Allow pop-ups for this site and try again.");
    return;
  }
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
}
