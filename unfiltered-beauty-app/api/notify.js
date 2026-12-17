/* Sends her an email when a customer makes a new booking.
   Supabase calls this address whenever a row is added to the bookings table (a database webhook).
   Settings (Vercel > Project > Settings > Environment Variables):
     RESEND_API_KEY  the key from resend.com
     NOTIFY_SECRET   a long random password, also typed into the Supabase webhook header
     OWNER_EMAIL     where the alert goes (must be the email the Resend account was made with)
*/
const crypto = require("crypto");

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function same(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const secret = process.env.NOTIFY_SECRET, key = process.env.RESEND_API_KEY, to = process.env.OWNER_EMAIL;
  if (!secret || !key || !to) { res.status(500).json({ error: "Missing settings on Vercel" }); return; }
  if (!same(req.headers["x-notify-secret"], secret)) { res.status(401).json({ error: "Not allowed" }); return; }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const b = body.record;
  /* Only new customer requests. Bookings she adds herself are confirmed already, so no email. */
  if (body.type !== "INSERT" || !b || b.status !== "pending") { res.status(200).json({ ok: true, skipped: true }); return; }

  const lines = [
    ["Name", b.customer_name],
    ["Phone", b.phone],
    ["Service", b.service + (b.people > 1 ? " (" + b.people + " people)" : "") + (b.is_special ? " [special]" : "") + (b.cateye ? " + cat eye style" : "")],
    ["Date", b.date],
    ["Time", b.slot],
    ["Total", b.total == null ? "" : "N$" + b.total],
    ["Notes", b.notes || ""]
  ].filter(function (l) { return l[1] !== ""; });

  const text = "New booking request\n\n" + lines.map(function (l) { return l[0] + ": " + l[1]; }).join("\n") +
    "\n\nThe booking fee is not paid yet. Wait for the proof of payment on WhatsApp, then mark the fee as paid in your app.";
  const html = "<h2 style=\"margin:0 0 12px\">New booking request</h2><table cellpadding=\"6\" style=\"border-collapse:collapse\">" +
    lines.map(function (l) { return "<tr><td style=\"color:#666\">" + esc(l[0]) + "</td><td><b>" + esc(l[1]) + "</b></td></tr>"; }).join("") +
    "</table><p>The booking fee is not paid yet. Wait for the proof of payment on WhatsApp, then mark the fee as paid in your app.</p>";

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Unfiltered Beauty <onboarding@resend.dev>",
      to: [to],
      subject: "New booking: " + b.customer_name + ", " + b.date + " at " + b.slot,
      text: text,
      html: html
    })
  });
  if (!r.ok) { res.status(502).json({ error: "Email service refused", status: r.status }); return; }
  res.status(200).json({ ok: true });
};
