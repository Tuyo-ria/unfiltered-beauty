/* Customer website: shows prices and takes bookings. */
(function () {
  "use strict";
  var C = window.APP;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var money = function (n) { return C.currency + n; };
  var pad = function (n) { return ("0" + n).slice(-2); };
  var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var todayStr = function () { return iso(new Date()); };
  var niceDate = function (s) { return new Date(s + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); };
  var svc = function (id) { return C.services.filter(function (s) { return s.id === id; })[0]; };
  var isSpecial = function (s) { return !!(s.special || s.people); };

  var sb = null;
  try { if (window.supabase && /^https?:\/\//.test(C.supabaseUrl)) sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey); } catch (e) { sb = null; }

  var SET = { open_days: C.openDays.slice(), hours_text: C.hours, slots: C.slots.slice(), days_off: [], special_on: false };
  var taken = [], takenToken = 0;

  function visibleServices() { return C.services.filter(function (s) { return SET.special_on || !isSpecial(s); }); }

  /* ---------- fixed content ---------- */
  function drawStatic() {
    $("brandName").textContent = C.name;
    $("heroTitle").textContent = "Lashes, done properly.";
    $("tagline").textContent = C.tagline;
    $("factFee").textContent = money(C.bookingFee);
    $("factWhere").textContent = C.address;
    $("addr").textContent = C.address;
    $("addrNote").textContent = C.addressNote;
    $("phoneLine").textContent = "WhatsApp or call: " + C.phoneDisplay;
    $("mapLink").href = C.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(C.mapQuery);
    $("dirLink").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(C.mapQuery);
    $("chatLink").href = "https://wa.me/" + C.whatsapp;
    $("foot").textContent = C.name + " · " + C.phoneDisplay;
    $("payBox").textContent = "Deposit the booking fee and send your proof of payment on WhatsApp.";
    $("priceSub").textContent = "Extra " + money(C.extraFee) + " for cat eye, doll eye and similar styles.";
    document.title = C.name;

    var soc = $("socialLine"); soc.append(document.createTextNode("Follow us: "));
    C.social.forEach(function (s, i) {
      if (i) soc.append(document.createTextNode(" · "));
      if (s.url) { var a = el("a", "", s.name + " " + s.label); a.href = s.url; a.target = "_blank"; a.rel = "noopener"; soc.append(a); }
      else soc.append(document.createTextNode(s.name + " " + s.label));
    });

    var pl = $("priceList");
    ["Lash sets", "Brows", "Refills", "Removals"].forEach(function (g) {
      var wrap = el("div"); wrap.style.cssText = "display:grid;gap:8px";
      wrap.append(el("span", "label", g));
      var ul = el("ul", "prices");
      C.services.filter(function (s) { return s.group === g; }).forEach(function (s) {
        var li = el("li"); li.append(el("h3", "", s.name), el("div", "p", money(s.price))); ul.append(li);
      });
      wrap.append(ul); pl.append(wrap);
    });

    C.feeSteps.forEach(function (t) { $("feeSteps").append(el("li", "", t)); });
    C.rules.forEach(function (t) { $("rulesList").append(el("li", "", t)); });
    C.care.forEach(function (t) { $("careList").append(el("li", "", t)); });
    [
      ["When should I come for a refill?", "Earlier costs less. A refill after 1 to 2 weeks is " + money(svc("refill12").price) + ". After 2 to 3 weeks it is " + money(svc("refill23").price) + "."],
      ["Can you remove or refill lashes done by someone else?", "Yes. Removal of another artist's work is " + money(svc("removeother").price) + " and a refill on it is " + money(svc("refillother").price) + "."],
      ["Can I ask for a different look?", "Yes. Cat eye, doll eye and similar styles cost " + money(C.extraFee) + " extra."],
      ["Can I book with a friend?", "Yes. The group booking is cluster lashes for 2 people at " + money(160) + " while the special runs."],
      ["What if I have sensitive eyes or allergies?", "Tell us before your appointment so we can plan around it. If your eyes sting or burn at any point, tell us straight away."],
      ["How do I book?", "Fill in the form below, deposit the booking fee and send your proof of payment on WhatsApp. We confirm your slot once we see the payment."],
      ["What if I can't make my appointment?", "Message us as early as you can. The rules under Booking fee explain what happens to your fee."]
    ].forEach(function (qa) { var d = el("details"); d.append(el("summary", "", qa[0]), el("p", "", qa[1])); $("faqList").append(d); });
  }

  /* ---------- parts that depend on the owner's settings ---------- */
  function drawSettings() {
    $("factHours").textContent = SET.hours_text;
    var sp = $("specials"); sp.hidden = !SET.special_on; $("navSpecials").hidden = !SET.special_on;

    var list = $("specialList"); list.replaceChildren();
    C.services.filter(isSpecial).forEach(function (s) {
      var row = el("div", "sp-row");
      var left = el("div"); left.append(el("h3", "", s.people ? s.name : s.name + " (special)"));
      if (s.people) left.append(el("div", "muted", "Bring a friend. " + money(s.price) + " for both."));
      var right = el("div", "sp-right"); right.append(el("div", "p", money(s.price)));
      var b = el("button", "btn small", s.people ? "Book for two" : "Book this"); b.type = "button";
      b.addEventListener("click", function () { chooseService(s.id); });
      right.append(b); row.append(left, right); list.append(row);
    });
    list.append(el("p", "muted", "Extra " + money(C.extraFee) + " for cat eye."));

    var sel = $("bService"), keep = sel.value; sel.replaceChildren();
    var groups = {};
    visibleServices().forEach(function (s) {
      if (!groups[s.group]) { groups[s.group] = el("optgroup"); groups[s.group].label = s.group; sel.append(groups[s.group]); }
      var o = el("option", "", s.name + " (" + money(s.price) + ")"); o.value = s.id; groups[s.group].append(o);
    });
    if (keep && svc(keep) && (SET.special_on || !isSpecial(svc(keep)))) sel.value = keep;
    updateTotal(); drawSlots();

    var off = $("offNote");
    if (SET.days_off.length) { off.hidden = false; off.textContent = "Closed or fully booked: " + SET.days_off.map(niceDate).join(", ") + "."; } else off.hidden = true;
  }

  function isClosed(dateStr) {
    if (!dateStr) return false;
    return SET.open_days.indexOf(new Date(dateStr + "T00:00").getDay()) === -1 || SET.days_off.indexOf(dateStr) !== -1;
  }

  function drawSlots() {
    var sel = $("bTime"), keep = sel.value; sel.replaceChildren();
    SET.slots.forEach(function (t) {
      var o = el("option", "", taken.indexOf(t) !== -1 ? t + " (booked)" : t); o.value = t; if (taken.indexOf(t) !== -1) o.disabled = true; sel.append(o);
    });
    if (keep && taken.indexOf(keep) === -1 && SET.slots.indexOf(keep) !== -1) sel.value = keep;
    else { var free = SET.slots.filter(function (t) { return taken.indexOf(t) === -1; })[0]; if (free) sel.value = free; }
  }

  function loadTaken() {
    var d = $("bDate").value, token = ++takenToken; taken = [];
    if (!sb || !d) { drawSlots(); return; }
    sb.rpc("taken_slots", { d: d }).then(function (r) {
      if (token !== takenToken) return;
      if (!r.error && Array.isArray(r.data)) taken = r.data;
      drawSlots();
    }, function () { drawSlots(); });
  }

  function updateTotal() {
    var s = svc($("bService").value); if (!s) return;
    var row = $("catRow");
    row.hidden = !s.extraOk; if (!s.extraOk) $("bCat").checked = false;
    $("catLabel").textContent = C.extraLabel + " (+" + money(C.extraFee) + ")";
    var total = s.price + ($("bCat").checked ? C.extraFee : 0);
    $("bTotal").textContent = "Total: " + money(total) + (s.people ? " for " + s.people + " people" : "") + " · Booking fee: " + money(C.bookingFee);
  }

  function chooseService(id) {
    $("bService").value = id; updateTotal();
    $("book").scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(function () { $("bName").focus({ preventScroll: true }); }, 400);
  }

  /* ---------- booking ---------- */
  function waLink(b) {
    var s = svc(b.service);
    var text = "Hi " + C.name + ", I'd like to book " + s.name + (isSpecial(s) ? " (special)" : "") + (b.people > 1 ? " for " + b.people + " people" : "") + (b.cateye ? " with the cat eye style" : "") +
      " on " + niceDate(b.date) + " at " + b.slot + ". Name: " + b.customer_name + ". Phone: " + b.phone + "." + (b.notes ? " Note: " + b.notes : "") +
      " Total " + money(b.total) + ". I will pay the " + money(C.bookingFee) + " booking fee.";
    return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(text);
  }

  function showDone(b, saved) {
    var s = svc(b.service), p = $("donePanel"); p.replaceChildren();
    p.append(el("h3", "", saved ? "Request received" : "Send your request on WhatsApp"));
    p.append(el("p", "", s.name + (b.people > 1 ? " for " + b.people + " people" : "") + " · " + niceDate(b.date) + " at " + b.slot + " · " + money(b.total)));
    p.append(el("p", "", saved
      ? "Your request is saved. Deposit the " + money(C.bookingFee) + " booking fee and send your proof of payment on WhatsApp. Your slot is confirmed once we see the payment."
      : "We could not save your request online, so tap the button to send it on WhatsApp. Deposit the " + money(C.bookingFee) + " booking fee and attach your proof of payment."));
    var link = waLink(b), msg = decodeURIComponent(link.split("?text=")[1]);
    var box = el("p", "muted", msg); box.style.cssText = "overflow-wrap:anywhere;font-size:0.9rem"; p.append(box);
    var a = el("a", "btn", "Send on WhatsApp"); a.href = link;
    var copy = el("button", "btn ghost", "Copy message"); copy.type = "button";
    copy.addEventListener("click", function () {
      try { navigator.clipboard.writeText(msg).then(function () { copy.textContent = "Copied"; }, function () { copy.textContent = "Select and copy the text above"; }); } catch (e) { copy.textContent = "Select and copy the text above"; }
    });
    var again = el("button", "btn ghost", "Make another booking"); again.type = "button";
    again.addEventListener("click", function () { p.hidden = true; $("formPanel").hidden = false; $("bookForm").reset(); updateTotal(); loadTaken(); });
    var row = el("div"); row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap"; row.append(a, copy, again); p.append(row);
    $("formPanel").hidden = true; p.hidden = false; p.scrollIntoView({ block: "nearest" });
  }

  function resetBtn() { var b = $("submitBtn"); b.disabled = false; b.textContent = "Request this slot"; }

  async function submitBooking(ev) {
    ev.preventDefault();
    var err = $("formErr"); err.textContent = "";
    try {
      var s = svc($("bService").value);
      var b = {
        customer_name: $("bName").value.trim(), phone: $("bPhone").value.trim(), service: s.id,
        people: s.people || 1, cateye: !!($("bCat").checked && s.extraOk), is_special: isSpecial(s),
        date: $("bDate").value, slot: $("bTime").value, notes: $("bNotes").value.trim().slice(0, 300)
      };
      b.total = s.price + (b.cateye ? C.extraFee : 0);
      if (!b.customer_name) { err.textContent = "Enter your name."; $("bName").focus(); return; }
      if (b.phone.replace(/\D/g, "").length < 7) { err.textContent = "Enter a phone number we can reach you on."; $("bPhone").focus(); return; }
      if (!b.date) { err.textContent = "Choose a date."; $("bDate").focus(); return; }
      if (b.date < todayStr()) { err.textContent = "Choose a date from today onward."; $("bDate").focus(); return; }
      if (isClosed(b.date)) { err.textContent = "We are closed or fully booked on that day. Pick another date."; $("bDate").focus(); return; }
      if (!b.slot || taken.indexOf(b.slot) !== -1) { err.textContent = "That time is taken. Pick another time."; return; }
      var btn = $("submitBtn"); btn.disabled = true; btn.textContent = "Sending…";
      var saved = false;
      if (sb) {
        var r = await sb.from("bookings").insert(b);
        if (!r.error) saved = true;
        else if (r.error.code === "23505") { resetBtn(); err.textContent = "Someone just booked that time. Pick another time."; loadTaken(); return; }
      }
      resetBtn(); showDone(b, saved);
    } catch (e) {
      resetBtn(); err.textContent = "Something went wrong. Message us on WhatsApp: " + C.phoneDisplay;
    }
  }

  /* ---------- start ---------- */
  drawStatic();
  $("bDate").min = todayStr();
  drawSettings();
  $("bService").addEventListener("change", updateTotal);
  $("bCat").addEventListener("change", updateTotal);
  $("bDate").addEventListener("change", function () {
    $("formErr").textContent = isClosed($("bDate").value) ? "We are closed or fully booked on that day. Pick another date." : "";
    loadTaken();
  });
  $("bookForm").addEventListener("submit", submitBooking);

  if (sb) {
    sb.from("settings").select("*").eq("id", 1).maybeSingle().then(function (r) {
      if (r.error || !r.data) return;
      var d = r.data;
      if (Array.isArray(d.open_days)) SET.open_days = d.open_days;
      if (d.hours_text) SET.hours_text = d.hours_text;
      if (Array.isArray(d.slots) && d.slots.length) SET.slots = d.slots;
      if (Array.isArray(d.days_off)) SET.days_off = d.days_off;
      if (typeof d.special_on === "boolean") SET.special_on = d.special_on;
      drawSettings();
    }, function () {});
  }

  if ("serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
})();
