// EverAttent support chat: a guided conversation that opens a support ticket.
// Plain JavaScript, no dependencies, no cookies or storage. Visitor text is only
// ever inserted with textContent. The API address comes from the script tag's
// data-api attribute (see README).
(function () {
  "use strict";
  var script = document.currentScript;
  var API = (script && script.getAttribute("data-api")) || "https://app.everattent.com";
  var FALLBACK = "hello@everattent.com";
  var TOPICS = [["setup", "Getting set up"], ["technical", "Something isn't working"], ["billing", "Billing"],
    ["sales", "Sales question"], ["other", "Something else"]];
  var EMAIL = /^[^@\s]{1,64}@[^@\s]{1,189}\.[^@\s]{2,}$/;
  var PHONE = /^\+?[0-9 ()-]{7,31}$/;
  var data, step, panel, log, form, launcher, sending = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function say(text, who) {
    var m = el("p", "sc-msg " + (who === "you" ? "sc-you" : "sc-bot"), text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
  }

  function clearForm() { while (form.firstChild) form.removeChild(form.firstChild); }

  function textStep(label, opts) {
    clearForm();
    var input = el(opts.multiline ? "textarea" : "input", "sc-input");
    input.setAttribute("aria-label", label);
    if (!opts.multiline) input.type = opts.type || "text";
    if (opts.autocomplete) input.setAttribute("autocomplete", opts.autocomplete);
    input.maxLength = opts.max;
    if (opts.multiline) input.rows = 4;
    var row = el("div", "sc-row");
    row.appendChild(input);
    var send = el("button", "sc-send", opts.multiline ? "Next" : "Send");
    send.type = "submit";
    row.appendChild(send);
    form.appendChild(row);
    if (opts.optional) {
      var skip = el("button", "sc-link", "Skip");
      skip.type = "button";
      skip.addEventListener("click", function () { say("Skip", "you"); opts.done(null); });
      form.appendChild(skip);
    }
    var hint = el("p", "sc-hint", opts.hint || "");
    if (opts.hint) form.appendChild(hint);
    form.onsubmit = function (e) {
      e.preventDefault();
      var value = input.value.trim();
      var problem = opts.check ? opts.check(value) : (value ? "" : "Please type an answer.");
      if (problem) { hint.textContent = problem; if (!hint.parentNode) form.appendChild(hint); input.focus(); return; }
      say(value, "you");
      opts.done(value);
    };
    input.focus();
  }

  function choiceStep(choices, done) {
    clearForm();
    form.onsubmit = function (e) { e.preventDefault(); };
    var group = el("div", "sc-choices");
    group.setAttribute("role", "group");
    choices.forEach(function (c) {
      var b = el("button", "sc-choice", c[1]);
      b.type = "button";
      b.addEventListener("click", function () { say(c[1], "you"); done(c[0], c[1]); });
      group.appendChild(b);
    });
    form.appendChild(group);
    group.firstChild.focus();
  }

  function start() {
    data = {};
    log.textContent = "";
    say("Hi! I can open a support ticket so someone from the EverAttent team can help you. What's your name?");
    textStep("Your name", { max: 120, autocomplete: "name", done: function (v) {
      data.name = v;
      say("Thanks, " + v + ". What email should we reply to?");
      askEmail();
    } });
  }

  function askEmail() {
    textStep("Email address", { type: "email", max: 254, autocomplete: "email",
      check: function (v) { return EMAIL.test(v) ? "" : "That doesn't look like an email address."; },
      done: function (v) {
        data.email = v;
        say("What's the name of your business? (optional)");
        textStep("Business name", { max: 160, autocomplete: "organization", optional: true, done: function (b) {
          data.business_name = b;
          say("A phone number in case it's quicker to call? (optional)");
          textStep("Phone number", { type: "tel", max: 32, autocomplete: "tel", optional: true,
            check: function (p) { return PHONE.test(p) ? "" : "Use digits, spaces, + ( ) or -."; },
            done: function (p) { data.phone = p; askTopic(); } });
        } });
      } });
  }

  function askTopic() {
    say("What is this about?");
    choiceStep(TOPICS, function (topic, label) {
      data.topic = topic; data.topicLabel = label;
      say("Please describe what's happening, in a sentence or two.");
      textStep("Describe the problem", { multiline: true, max: 4000,
        hint: "Please don't include passwords, card numbers or health details.",
        check: function (v) { return v.length >= 10 ? "" : "A little more detail helps us help you."; },
        done: function (m) { data.message = m; review(); } });
    });
  }

  function review() {
    say("Here's your ticket: " + data.topicLabel + ", for " + data.name + " (" + data.email + ")" +
      (data.business_name ? ", " + data.business_name : "") + ". Shall I send it to the team?");
    choiceStep([["send", "Send ticket"], ["restart", "Start over"]], function (choice) {
      if (choice === "restart") { start(); return; }
      submit();
    });
  }

  function fallback(text) {
    clearForm();
    say(text);
    var a = el("a", "sc-send sc-mail", "Email " + FALLBACK);
    a.href = "mailto:" + FALLBACK + "?subject=" + encodeURIComponent("Support: " + data.topicLabel) +
      "&body=" + encodeURIComponent(data.message + "\n\n" + data.name + "\n" + data.email +
        (data.business_name ? "\n" + data.business_name : "") + (data.phone ? "\n" + data.phone : ""));
    form.appendChild(a);
    restartButton();
  }

  function restartButton() {
    var again = el("button", "sc-link", "Start a new ticket");
    again.type = "button";
    again.addEventListener("click", start);
    form.appendChild(again);
  }

  function submit() {
    if (sending) return;
    sending = true;
    clearForm();
    say("Sending…");
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 15000);
    fetch(API.replace(/\/$/, "") + "/support/tickets", {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ name: data.name, email: data.email, business_name: data.business_name || null,
        phone: data.phone || null, topic: data.topic, message: data.message, website: "" }),
      credentials: "omit", cache: "no-store", redirect: "error", signal: controller ? controller.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) { return { status: r.status, body: body }; });
    }).then(function (res) {
      if (res.status === 201 && res.body && typeof res.body.reference === "string" && /^EA-[0-9A-F]{8}$/.test(res.body.reference)) {
        clearForm();
        say("Done! Your ticket number is " + res.body.reference + ". Someone from the team will reply to " +
          data.email + ".");
        restartButton();
      } else if (res.status === 429) {
        fallback("You've opened several tickets recently, and we'll answer those first. For anything urgent, email us:");
      } else if (res.status === 422) {
        say("Something in the details didn't look right. Let's try again.");
        start();
      } else {
        fallback("Sorry, I couldn't send the ticket just now. You can email the team instead:");
      }
    }).catch(function () {
      fallback("Sorry, I couldn't reach the support system. You can email the team instead:");
    }).then(function () { clearTimeout(timer); sending = false; });
  }

  function open() {
    if (!panel) build();
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!data) start(); else { var f = form.querySelector("input,textarea,button"); if (f) f.focus(); }
  }

  function close() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  function build() {
    panel = el("section", "sc-panel");
    panel.id = "support-chat";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "EverAttent support chat");
    var head = el("div", "sc-head");
    head.appendChild(el("strong", "", "EverAttent support"));
    var x = el("button", "sc-close", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Close support chat");
    x.addEventListener("click", close);
    head.appendChild(x);
    log = el("div", "sc-log");
    log.setAttribute("aria-live", "polite");
    form = el("form", "sc-form");
    form.setAttribute("novalidate", "");
    panel.appendChild(head);
    panel.appendChild(log);
    panel.appendChild(form);
    panel.appendChild(el("p", "sc-foot", "Not for emergencies. Tickets go to the EverAttent team. See our website privacy notice."));
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    document.body.appendChild(panel);
  }

  function init() {
    launcher = el("button", "sc-launcher", "Need help? Chat with us");
    launcher.type = "button";
    launcher.setAttribute("aria-controls", "support-chat");
    launcher.setAttribute("aria-expanded", "false");
    launcher.addEventListener("click", function () { if (panel && !panel.hidden) close(); else open(); });
    document.body.appendChild(launcher);
    document.querySelectorAll("[data-open-support]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); open(); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
