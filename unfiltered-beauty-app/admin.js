/* Owner app: login, appointments, opening days and the special switch. */
(function () {
  "use strict";
  var C = window.APP;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var money = function (n) { return C.currency + n; };
  var pad = function (n) { return ("0" + n).slice(-2); };
  var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var todayStr = function () { return iso(new Date()); };
  var addDays = function (s, n) { var d = new Date(s + "T00:00"); d.setDate(d.getDate() + n); return iso(d); };
  var niceDate = function (s) { return new Date(s + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); };
  var svc = function (id) { return C.services.filter(function (s) { return s.id === id; })[0]; };
  function waNumber(p) { var d = (p || "").replace(/\D/g, ""); if (d.indexOf("00") === 0) d = d.slice(2); else if (d.charAt(0) === "0") d = "264" + d.slice(1); return d; }

  var sb = null;
  try { if (window.supabase && /^https?:\/\//.test(C.supabaseUrl)) sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey); } catch (e) { sb = null; }

  var rows = [], filter = "upcoming", pendingOff = [], timer = null;

  /* ---------- login ---------- */
  function show(loggedIn) { $("loginView").hidden = loggedIn; $("appView").hidden = !loggedIn; }

  async function start() {
    document.title = C.name + " Studio";
    if (!sb) { $("loginMsg").textContent = "The database is not connected yet. Fill in supabaseUrl and supabaseKey in config.js."; $("loginMsg").className = "err"; return; }
    var r = await sb.auth.getSession();
    if (r.data && r.data.session) openApp(); else show(false);
    sb.auth.onAuthStateChange(function (ev, session) { if (ev === "SIGNED_OUT") { show(false); clearInterval(timer); } });
  }

  $("loginForm").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var msg = $("loginMsg"); msg.className = "muted"; msg.textContent = "Signing in…";
    if (!sb) { msg.className = "err"; msg.textContent = "The database is not connected yet."; return; }
    var r = await sb.auth.signInWithPassword({ email: $("lEmail").value.trim(), password: $("lPass").value });
    if (r.error) { msg.className = "err"; msg.textContent = "Wrong email or password."; return; }
    msg.textContent = ""; $("lPass").value = ""; openApp();
  });
  $("logoutBtn").addEventListener("click", async function () { await sb.auth.signOut(); show(false); clearInterval(timer); });

  function openApp() {
    show(true);
    fillServiceSelect(); initSettingsForm(); loadSettings(); load();
    clearInterval(timer); timer = setInterval(function () { if (!document.hidden) load(); }, 60000);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !$("appView").hidden) load(); });
  $("refreshBtn").addEventListener("click", load);

  /* ---------- appointments ---------- */
  async function load() {
    var r = await sb.from("bookings").select("*").order("date", { ascending: true }).order("slot", { ascending: true });
    if (r.error) { $("apptList").replaceChildren(el("div", "empty", "Could not load appointments. Check your connection and tap Refresh.")); return; }
    rows = r.data || []; render();
  }

  function render() {
    var t = todayStr(), wk = addDays(t, 7);
    var live = rows.filter(function (i) { return i.status !== "cancelled"; });
    $("stToday").textContent = live.filter(function (i) { return i.date === t; }).length;
    $("stWeek").textContent = live.filter(function (i) { return i.date >= t && i.date <= wk; }).length;
    $("stFees").textContent = live.filter(function (i) { return i.date >= t && !i.fee_paid && i.status !== "done"; }).length;

    document.querySelectorAll(".tab").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.f === filter ? "true" : "false"); });
    var list = $("apptList"); list.replaceChildren();
    var isUp = function (i) { return i.date >= t && i.status !== "cancelled" && i.status !== "done"; };
    var shown = rows.filter(function (i) {
      if (filter === "upcoming") return isUp(i);
      if (filter === "fees") return isUp(i) && !i.fee_paid;
      if (filter === "special") return !!i.is_special;
      return !isUp(i);
    });
    if (filter === "past") shown = shown.slice().reverse();
    if (!shown.length) { list.append(el("div", "empty", rows.length ? "Nothing here." : "No appointments yet. Bookings from the website show up here.")); return; }
    shown.forEach(function (i) { list.append(card(i)); });
  }

  async function update(id, patch) {
    var r = await sb.from("bookings").update(patch).eq("id", id);
    if (r.error) { $("apptMsg").textContent = "Could not save that change. Try again."; $("apptMsg").className = "err"; return; }
    $("apptMsg").textContent = ""; load();
  }
  async function remove(id) { var r = await sb.from("bookings").delete().eq("id", id); if (r.error) { $("apptMsg").textContent = "Could not delete that."; $("apptMsg").className = "err"; return; } load(); }

  function card(i) {
    var s = svc(i.service) || { name: i.service, price: 0 };
    var c = el("div", "appt"), left = el("div");
    left.append(el("div", "when", niceDate(i.date) + " · " + i.slot));
    left.append(el("div", "who", i.customer_name + " · " + s.name + (i.people > 1 ? " · " + i.people + " people" : "") + (i.cateye ? " · cat eye" : "")));
    left.append(el("div", "meta", i.phone + (i.total != null ? " · " + money(i.total) : "") + (i.notes ? " · " + i.notes : "")));
    var pills = el("div", "pills");
    if (i.is_special) pills.append(el("span", "pill special", "Special"));
    pills.append(el("span", "pill " + (i.fee_paid ? "ok" : "warn"), i.fee_paid ? "Fee paid" : "Fee due " + money(C.bookingFee)));
    pills.append(el("span", "pill " + ({ pending: "neutral", confirmed: "ok", done: "neutral", cancelled: "bad" }[i.status] || "neutral"), { pending: "Pending", confirmed: "Confirmed", done: "Done", cancelled: "Cancelled" }[i.status] || i.status));
    left.append(pills);
    var btns = el("div", "btns");
    function mk(label, cls, fn) { var b = el("button", "btn small " + cls, label); b.type = "button"; b.addEventListener("click", fn); btns.append(b); }
    mk(i.fee_paid ? "Mark fee unpaid" : "Mark fee paid", "ghost", function () { update(i.id, { fee_paid: !i.fee_paid, status: (!i.fee_paid && i.status === "pending") ? "confirmed" : i.status }); });
    if (i.status === "pending") mk("Confirm", "ghost", function () { update(i.id, { status: "confirmed" }); });
    if (i.status === "confirmed") mk("Done", "ghost", function () { update(i.id, { status: "done" }); });
    if (i.status !== "cancelled") mk("Cancel", "danger", function () { update(i.id, { status: "cancelled" }); });
    else mk("Delete", "danger", function () { remove(i.id); });
    if ((i.status === "pending" || i.status === "confirmed") && i.date >= todayStr()) {
      var num = waNumber(i.phone);
      if (num.length >= 9) {
        var msg = "Hi " + i.customer_name + ", a reminder of your " + s.name + " appointment at " + C.name + " on " + niceDate(i.date) + " at " + i.slot + ". Please reply to confirm you are coming. " + C.address;
        var a = el("a", "btn small ghost", "Remind on WhatsApp"); a.href = "https://wa.me/" + num + "?text=" + encodeURIComponent(msg); a.target = "_blank"; a.rel = "noopener"; btns.append(a);
      }
    }
    c.append(left, btns); return c;
  }

  document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { filter = b.dataset.f; render(); }); });

  /* ---------- add a booking by hand ---------- */
  function fillServiceSelect() {
    var sel = $("aService"); if (sel.options.length) return;
    var groups = {};
    C.services.forEach(function (s) {
      if (!groups[s.group]) { groups[s.group] = el("optgroup"); groups[s.group].label = s.group; sel.append(groups[s.group]); }
      var o = el("option", "", s.name + " (" + money(s.price) + ")"); o.value = s.id; groups[s.group].append(o);
    });
    $("aDate").value = todayStr();
  }
  $("addForm").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var err = $("addErr"); err.textContent = "";
    var s = svc($("aService").value), name = $("aName").value.trim(), date = $("aDate").value, slot = $("aTime").value.trim();
    if (!name) { err.textContent = "Enter the client's name."; return; }
    if (!date) { err.textContent = "Choose a date."; return; }
    if (!/^[0-2]?\d:[0-5]\d$/.test(slot)) { err.textContent = "Time must look like 09:00 or 13:30."; return; }
    var paid = $("aPaid").checked;
    var r = await sb.from("bookings").insert({
      customer_name: name, phone: $("aPhone").value.trim() || "0000000", service: s.id, people: s.people || 1, is_special: !!(s.special || s.people),
      total: s.price, date: date, slot: ("0" + slot).slice(-5), status: paid ? "confirmed" : "pending", fee_paid: paid
    });
    if (r.error) { err.textContent = r.error.code === "23505" ? "That date and time is already booked." : "Could not save that booking. Try again."; return; }
    $("addForm").reset(); $("aDate").value = todayStr(); load();
  });

  /* ---------- opening days, hours, closed dates, special ---------- */
  function renderOff() {
    var box = $("sOffList"); box.replaceChildren();
    if (!pendingOff.length) { box.append(el("span", "muted", "No closed dates.")); return; }
    pendingOff.forEach(function (d) {
      var b = el("button", "btn small ghost", niceDate(d) + " · remove"); b.type = "button";
      b.addEventListener("click", function () { pendingOff = pendingOff.filter(function (x) { return x !== d; }); renderOff(); });
      box.append(b);
    });
  }
  var settingsWired = false;
  function initSettingsForm() {
    if (settingsWired) return; settingsWired = true;
    $("sOffAdd").addEventListener("click", function () {
      var v = $("sOffDate").value;
      if (v && pendingOff.indexOf(v) === -1) { pendingOff.push(v); pendingOff.sort(); renderOff(); }
      $("sOffDate").value = "";
    });
    $("sSave").addEventListener("click", saveSettings);
  }
  async function loadSettings() {
    var r = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
    var d = (r && r.data) || { open_days: C.openDays, hours_text: C.hours, slots: C.slots, days_off: [], special_on: false };
    document.querySelectorAll(".sDay").forEach(function (c) { c.checked = d.open_days.indexOf(Number(c.value)) !== -1; });
    $("sHours").value = d.hours_text; $("sSlots").value = d.slots.join(", "); $("sSpecial").checked = !!d.special_on;
    pendingOff = (d.days_off || []).slice().sort(); renderOff();
  }
  function say(t, bad) { var m = $("sMsg"); m.textContent = t; m.className = bad ? "err" : "muted"; }
  async function saveSettings() {
    var days = Array.prototype.slice.call(document.querySelectorAll(".sDay")).filter(function (c) { return c.checked; }).map(function (c) { return Number(c.value); });
    if (!days.length) { say("Pick at least one day you are open.", true); return; }
    var slots = [], parts = $("sSlots").value.split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    for (var k = 0; k < parts.length; k++) {
      var m = /^(\d{1,2}):(\d{2})$/.exec(parts[k]);
      if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) { say("Times must look like 09:00 or 13:30. Check \"" + parts[k] + "\".", true); return; }
      slots.push(pad(Number(m[1])) + ":" + m[2]);
    }
    if (!slots.length) { say("Add at least one appointment time.", true); return; }
    var hours = $("sHours").value.trim(); if (!hours) { say("Write the opening hours customers should see.", true); return; }
    say("Saving…", false);
    var r = await sb.from("settings").upsert({ id: 1, open_days: days, hours_text: hours, slots: slots, days_off: pendingOff.slice().sort(), special_on: $("sSpecial").checked });
    if (r.error) say("Could not save. Check your connection and try again.", true); else say("Saved. The website now shows your changes.", false);
  }

  start();
  if ("serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
})();
