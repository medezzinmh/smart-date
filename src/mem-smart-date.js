/*
 * MEM Smart Date for Oracle APEX.
 *
 * Type a date in plain language, in English or French, in a Date Picker or text item:
 *   today, tomorrow, demain, après-demain, hier
 *   +3d, -2w, +1m, +1y (also j / s / a for jours / semaines / années)
 *   in 2 weeks, dans 3 jours, 3 days ago, il y a 2 mois
 *   next week, la semaine prochaine, next month, l'année prochaine
 *   friday, next friday, vendredi prochain, last monday, lundi dernier
 *   end of month, fin du mois, start of next month, début du mois prochain, end of year
 *   15 march, march 15, 15 mars 2027, 1er mai, 15/03
 * The text becomes a date in the item's format mask when the user presses Enter or
 * leaves the field; a preview shows the understood date while typing.
 * Everything runs in the browser: no AI, no server call.
 *
 * JavaScript API: memSmartDate.parse( text, { now, dayFirst } ) returns a Date or null.
 */
(function (root) {
  "use strict";

  // ---- vocabulary (accents removed, lower case) ------------------------------
  var WEEKDAYS = {
    sunday: 0, sun: 0, dimanche: 0, dim: 0,
    monday: 1, mon: 1, lundi: 1, lun: 1,
    tuesday: 2, tue: 2, tues: 2, mardi: 2, mar: 2,
    wednesday: 3, wed: 3, mercredi: 3, mer: 3,
    thursday: 4, thu: 4, thur: 4, thurs: 4, jeudi: 4, jeu: 4,
    friday: 5, fri: 5, vendredi: 5, ven: 5,
    saturday: 6, sat: 6, samedi: 6, sam: 6
  };
  var MONTHS = {
    january: 0, jan: 0, janvier: 0, janv: 0,
    february: 1, feb: 1, fevrier: 1, fev: 1, fevr: 1,
    march: 2, mars: 2,
    april: 3, apr: 3, avril: 3, avr: 3,
    may: 4, mai: 4,
    june: 5, jun: 5, juin: 5,
    july: 6, jul: 6, juillet: 6, juil: 6,
    august: 7, aug: 7, aout: 7,
    september: 8, sep: 8, sept: 8, septembre: 8,
    october: 9, oct: 9, octobre: 9,
    november: 10, nov: 10, novembre: 10,
    december: 11, dec: 11, decembre: 11
  };
  var UNITS = {
    d: "d", day: "d", days: "d", j: "d", jour: "d", jours: "d",
    w: "w", wk: "w", week: "w", weeks: "w", s: "w", sem: "w", semaine: "w", semaines: "w",
    m: "m", mo: "m", month: "m", months: "m", mois: "m",
    y: "y", yr: "y", year: "y", years: "y", a: "y", an: "y", ans: "y", annee: "y", annees: "y"
  };
  var NUMBERS = {
    a: 1, an: 1, one: 1, un: 1, une: 1, two: 2, deux: 2, three: 3, trois: 3, four: 4, quatre: 4,
    five: 5, cinq: 5, six: 6, seven: 7, sept: 7, eight: 8, huit: 8, nine: 9, neuf: 9, ten: 10, dix: 10
  };
  var NEXT = "(?:next|prochain|prochaine)";
  var LAST = "(?:last|previous|dernier|derniere|passe|passee)";

  // ---- date helpers ------------------------------------------------------------
  function day(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function addMonths(d, n) {
    var target = new Date(d.getFullYear(), d.getMonth() + n, 1);
    var last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
  }
  function add(d, n, unit) {
    switch (unit) {
      case "d": return addDays(d, n);
      case "w": return addDays(d, 7 * n);
      case "m": return addMonths(d, n);
      case "y": return addMonths(d, 12 * n);
    }
    return null;
  }
  function valid(y, m, dd) {
    var d = new Date(y, m, dd);
    return d.getFullYear() === y && d.getMonth() === m && d.getDate() === dd ? d : null;
  }
  function count(word) {
    if (/^\d+$/.test(word)) { return parseInt(word, 10); }
    return NUMBERS[word] || null;
  }
  function fullYear(y) {
    if (y === undefined) { return null; }
    var n = parseInt(y, 10);
    return y.length <= 2 ? 2000 + n : n;
  }

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[’`]/g, "'")
      .replace(/\b(l|d)'/g, "$1 ")
      .replace(/[,]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // ---- the parser --------------------------------------------------------------
  function parse(text, options) {
    options = options || {};
    var today = day(options.now || new Date());
    var dayFirst = options.dayFirst !== false;
    var s = normalize(text);
    var m;
    if (!s) { return null; }

    // keywords
    if (/^(today|now|tod|aujourd'? ?hui|auj|maintenant)$/.test(s)) { return today; }
    if (/^(tomorrow|tmr|tom|demain|dem)$/.test(s)) { return addDays(today, 1); }
    if (/^(yesterday|hier)$/.test(s)) { return addDays(today, -1); }
    if (/^(day after tomorrow|apres-demain|apres demain|apresdemain)$/.test(s)) { return addDays(today, 2); }
    if (/^(day before yesterday|avant-hier|avant hier|avanthier)$/.test(s)) { return addDays(today, -2); }

    // +3d  -2w  +1m  3j  (sign optional when a unit is given)
    if ((m = s.match(/^([+-])\s*(\d+)\s*([a-z]*)$/)) || (m = s.match(/^()(\d+)\s*([a-z]+)$/))) {
      var unit = m[3] ? UNITS[m[3]] : "d";
      if (unit) { return add(today, (m[1] === "-" ? -1 : 1) * parseInt(m[2], 10), unit); }
    }

    // in 2 weeks / dans 3 jours / 3 days ago / il y a 2 mois
    if ((m = s.match(/^(?:in|dans) (\w+) ([a-z]+)$/))) {
      if (count(m[1]) && UNITS[m[2]]) { return add(today, count(m[1]), UNITS[m[2]]); }
    }
    if ((m = s.match(/^(\w+) ([a-z]+) ago$/)) || (m = s.match(/^il y a (\w+) ([a-z]+)$/))) {
      if (count(m[1]) && UNITS[m[2]]) { return add(today, -count(m[1]), UNITS[m[2]]); }
    }

    // next week / la semaine prochaine / last month / le mois dernier / next year
    if ((m = s.match(new RegExp("^" + NEXT + " (week|month|year)$"))) ||
        (m = s.match(new RegExp("^(?:la |le |l )?(semaine|mois|annee) " + NEXT + "$")))) {
      return add(today, 1, UNITS[m[1]]);
    }
    if ((m = s.match(new RegExp("^" + LAST + " (week|month|year)$"))) ||
        (m = s.match(new RegExp("^(?:la |le |l )?(semaine|mois|annee) " + LAST + "$")))) {
      return add(today, -1, UNITS[m[1]]);
    }

    // start / end of week, month, year (this or next)
    m = s.match(/^(end|start|beginning) of (?:the )?(next |this )?(week|month|year)$/) ||
        s.match(/^(fin|debut) (?:du |de |de la |d |de l )?(semaine|mois|annee)( prochain| prochaine)?$/);
    if (m) {
      var isEnd = m[1] === "end" || m[1] === "fin";
      var period, isNext;
      if (m[1] === "fin" || m[1] === "debut") { period = UNITS[m[2]]; isNext = !!m[3]; }
      else { period = UNITS[m[3]]; isNext = /next/.test(m[2] || ""); }
      var base = isNext ? add(today, 1, period) : today;
      if (period === "w") {
        var monday = addDays(base, -((base.getDay() + 6) % 7));
        return isEnd ? addDays(monday, 4) : monday;   // working week: Monday to Friday
      }
      if (period === "m") {
        return isEnd ? new Date(base.getFullYear(), base.getMonth() + 1, 0)
                     : new Date(base.getFullYear(), base.getMonth(), 1);
      }
      return isEnd ? new Date(base.getFullYear(), 11, 31) : new Date(base.getFullYear(), 0, 1);
    }

    // weekdays: friday / this friday / next friday / vendredi prochain / last monday / lundi dernier
    if ((m = s.match(/^(?:this |ce |on )?([a-z]+)$/)) && WEEKDAYS[m[1]] !== undefined) {
      return addDays(today, (WEEKDAYS[m[1]] - today.getDay() + 7) % 7);
    }
    if (((m = s.match(new RegExp("^" + NEXT + " ([a-z]+)$"))) || (m = s.match(new RegExp("^([a-z]+) " + NEXT + "$")))) &&
        WEEKDAYS[m[1]] !== undefined) {
      return addDays(today, ((WEEKDAYS[m[1]] - today.getDay() + 6) % 7) + 1);
    }
    if (((m = s.match(new RegExp("^" + LAST + " ([a-z]+)$"))) || (m = s.match(new RegExp("^([a-z]+) " + LAST + "$")))) &&
        WEEKDAYS[m[1]] !== undefined) {
      return addDays(today, -(((today.getDay() - WEEKDAYS[m[1]] + 6) % 7) + 1));
    }

    // 15 march [2027] / 1er mai / le 3 juin / march 15[th] [2027]
    if ((m = s.match(/^(?:le )?(\d{1,2})(?:er|st|nd|rd|th)? ([a-z]+)\.?(?: (\d{2,4}))?$/)) && MONTHS[m[2]] !== undefined) {
      return valid(fullYear(m[3]) || today.getFullYear(), MONTHS[m[2]], parseInt(m[1], 10));
    }
    if ((m = s.match(/^([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?(?: (\d{2,4}))?$/)) && MONTHS[m[1]] !== undefined) {
      return valid(fullYear(m[3]) || today.getFullYear(), MONTHS[m[1]], parseInt(m[2], 10));
    }

    // 15/03 or 15-03 or 15.03 without year: current year (order follows the format mask)
    if ((m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})$/))) {
      var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
      return dayFirst ? valid(today.getFullYear(), b - 1, a) : valid(today.getFullYear(), a - 1, b);
    }
    return null;
  }

  // ---- plug-in (browser only) -----------------------------------------------------
  var COPY = {
    en: {
      hint: "Not understood. Try: tomorrow, +3d, next friday, end of month, 15 march",
      today: "today", tomorrow: "tomorrow", yesterday: "yesterday",
      inDays: function (n) { return n > 0 ? "in " + n + " days" : -n + " days ago"; }
    },
    fr: {
      hint: "Pas compris. Essayez : demain, +3j, vendredi prochain, fin du mois, 15 mars",
      today: "aujourd'hui", tomorrow: "demain", yesterday: "hier",
      inDays: function (n) { return n > 0 ? "dans " + n + " jours" : "il y a " + -n + " jours"; }
    }
  };

  function format(d, mask) {
    if (window.apex && apex.date && apex.date.format) {
      try { return apex.date.format(d, mask); } catch (e) { /* fall back below */ }
    }
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function parseNative(text, mask) {
    if (!(window.apex && apex.date && apex.date.parse) || !/\d/.test(text)) { return null; }
    try {
      var d = apex.date.parse(text, mask);
      return d && !isNaN(d.getTime()) ? d : null;
    } catch (e) { return null; }
  }

  function log(msg, data) {
    if (root.apex && apex.debug) { apex.debug.info("MEM Smart Date: " + msg, data || ""); }
  }

  // One set of document-level listeners for every smart date field of the page.
  // Capture phase: they run before the Date Picker's own handlers, whatever the
  // moment the Date Picker builds its input.
  var fields = {};   // item name -> { lang, preview }
  var listening = false;

  function fieldOf(target) {
    if (!target || target.tagName !== "INPUT") { return null; }
    var id = target.id || "";
    var name = fields[id] ? id : (/_input$/.test(id) && fields[id.slice(0, -6)] ? id.slice(0, -6) : null);
    if (!name) {
      var host = target.closest("a-date-picker[id], [data-mem-smart-date]");
      if (host && fields[host.id]) { name = host.id; }
    }
    return name ? { name: name, input: target, node: document.getElementById(name) || target, cfg: fields[name] } : null;
  }

  function maskOf(f) {
    var n = f.node;
    var mask = (n && n.getAttribute && (n.getAttribute("format-mask") || n.getAttribute("data-format-mask"))) ||
               (n && n.formatMask) || "";
    if (!mask && root.apex && apex.item) {
      try { var it = apex.item(f.name); mask = (it.getFormat && it.getFormat()) || (it.node && it.node.formatMask) || ""; } catch (e) { /* ignore */ }
    }
    if (!mask && root.apex && apex.locale && apex.locale.getDateFormat) { mask = apex.locale.getDateFormat(); }
    return mask || "DD/MM/YYYY";
  }

  function understood(f) {
    var text = f.input.value.trim();
    if (!text) { return { empty: true }; }
    var mask = maskOf(f);
    var d = parse(text, { dayFirst: !/^\s*(MM|MON|MONTH)/i.test(mask) });
    if (d) { return { date: d, natural: true, mask: mask }; }
    d = parseNative(text, mask);
    return d ? { date: d, mask: mask } : { invalid: /[a-z+]/i.test(text) };
  }

  function previewOf(f) {
    if (!f.cfg.preview) { return null; }
    var id = f.name + "_smart_date";
    var p = document.getElementById(id);
    if (!p) {
      p = document.createElement("div");
      p.id = id;
      p.className = "mem-smart-date__preview";
      p.setAttribute("aria-live", "polite");
      var host = f.input.closest(".t-Form-inputContainer") || f.input.parentNode;
      host.appendChild(p);
      f.input.setAttribute("aria-describedby", ((f.input.getAttribute("aria-describedby") || "") + " " + id).trim());
    }
    return p;
  }

  function showPreview(f) {
    var p = previewOf(f);
    if (!p) { return; }
    var t = COPY[f.cfg.lang];
    var r = understood(f);
    p.className = "mem-smart-date__preview";
    if (r.date) {
      var n = Math.round((day(r.date) - day(new Date())) / 86400000);
      var rel = n === 0 ? t.today : n === 1 ? t.tomorrow : n === -1 ? t.yesterday : t.inDays(n);
      p.textContent = "\u2192 " + r.date.toLocaleDateString(f.cfg.lang === "fr" ? "fr-FR" : "en-GB",
                        { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + " \u00b7 " + rel;
      p.classList.add("is-ok");
    } else if (r.invalid) {
      p.textContent = t.hint;
      p.classList.add("is-hint");
    } else {
      p.textContent = "";
    }
  }

  // Replace the natural-language text by the date in the item's format mask.
  function convert(f) {
    var r = understood(f);
    if (!r.natural) { return; }
    var value = format(r.date, r.mask);
    f.input.value = value;
    try { if (root.apex && apex.item) { apex.item(f.name).setValue(value); } } catch (e) { /* the input value is enough */ }
    log("converted", value);
    showPreview(f);
  }

  function listen() {
    if (listening) { return; }
    listening = true;
    document.addEventListener("input", function (e) { var f = fieldOf(e.target); if (f) { showPreview(f); } }, true);
    document.addEventListener("focus", function (e) { var f = fieldOf(e.target); if (f) { showPreview(f); } }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") { return; }
      var f = fieldOf(e.target);
      if (f && understood(f).natural) { convert(f); e.preventDefault(); }
    }, true);
    document.addEventListener("change", function (e) { var f = fieldOf(e.target); if (f) { convert(f); } }, true);
    document.addEventListener("blur", function (e) {
      var f = fieldOf(e.target);
      if (!f) { return; }
      convert(f);
      var p = document.getElementById(f.name + "_smart_date");
      if (p && !p.classList.contains("is-hint")) { p.textContent = ""; }
    }, true);
  }

  root.memSmartDateInit = function (settings) {
    settings = settings || {};
    var cfg = { lang: settings.language === "fr" ? "fr" : "en", preview: settings.preview !== false };
    var names = String(settings.items || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    // also accept the DA context (this.affectedElements) and a jQuery selector
    if (this && this.affectedElements && this.affectedElements.each) {
      this.affectedElements.each(function () { if (this.id) { names.push(this.id.replace(/_input$/, "")); } });
    }
    if (settings.selector) {
      try { document.querySelectorAll(settings.selector).forEach(function (n) { if (n.id) { names.push(n.id); n.setAttribute("data-mem-smart-date", "1"); } }); } catch (e) { /* ignore */ }
    }
    names.forEach(function (n) { fields[n] = cfg; });
    log("enabled for", names.join(", ") || "(no item)");
    listen();
  };

  root.memSmartDate = { parse: parse };
  if (typeof module !== "undefined" && module.exports) { module.exports = { parse: parse }; }
})(typeof window !== "undefined" ? window : globalThis);
