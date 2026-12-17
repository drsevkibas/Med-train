/* KFF-Gesamtsimulation: alle Untertests in der Reihenfolge des Testtags,
   mit Aufgabenanzahl und Zeiten wie im MedAT-H (75 Aufgaben, 88 Minuten). */
(function () {
  "use strict";
  const MT = (window.MT = window.MT || {});

  const PARTS = [
    { key: "figuren", title: "Figuren zusammensetzen", count: 15, minutes: 20 },
    { key: "lernen", title: "Gedächtnis: Ausweise einprägen", count: 0, minutes: 8, note: "8 Allergieausweise" },
    { key: "zahlen", title: "Zahlenfolgen", count: 10, minutes: 15 },
    { key: "wort", title: "Wortflüssigkeit", count: 15, minutes: 20 },
    { key: "abruf", title: "Gedächtnis: Fragen zu den Ausweisen", count: 25, minutes: 15 },
    { key: "impl", title: "Implikationen erkennen", count: 10, minutes: 10 },
  ];
  const TOTAL_TASKS = PARTS.reduce((n, p) => n + p.count, 0);
  const TOTAL_MIN = PARTS.reduce((n, p) => n + p.minutes, 0);

  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function topbar(eyebrow, title) {
    return '<header class="topbar"><button class="icon-btn" type="button" data-act="home" aria-label="Zurück">' + BACK + "</button>" +
      '<div class="topbar-title"><span class="eyebrow">' + eyebrow + "</span><h1>" + title + "</h1></div><div></div></header>";
  }

  function partMeta(p) {
    return p.count ? p.count + " Aufgaben · " + p.minutes + " Min." : p.note + " · " + p.minutes + " Min.";
  }

  function hm(min) {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return h ? h + " h " + m + " min" : m + " min";
  }

  function kffSim(root, app) {
    const results = {}; // key -> { r, api }
    let cards = null;
    let current = null;
    let finished = false;
    let learnStart = 0, learnSeconds = 0;

    function stopCurrent() {
      if (current && current.destroy) current.destroy();
      current = null;
    }

    function box() {
      stopCurrent();
      const el = document.createElement("div");
      root.replaceChildren(el);
      window.scrollTo(0, 0);
      return el;
    }

    /* ---------- Einstieg ---------- */
    function intro() {
      root.innerHTML =
        topbar("Prüfungssimulation", "KFF komplett") +
        '<main class="screen">' +
        '<section class="detail-head">' +
        '<h2 class="detail-title">Wie am Testtag</h2>' +
        '<p class="detail-text">Alle Untertests der KFF hintereinander, mit Aufgabenanzahl und Zeiten wie im MedAT: ' +
        "<strong>" + TOTAL_TASKS + " Aufgaben in " + hm(TOTAL_MIN) + "</strong>. Plane genug Zeit ein und such dir einen ruhigen Ort.</p>" +
        "</section>" +
        '<ol class="part-list">' +
        PARTS.map((p) => '<li><span class="part-title">' + p.title + '</span><span class="part-meta">' + partMeta(p) + "</span></li>").join("") +
        "</ol>" +
        '<p class="muted small">Die Fragen zu den Ausweisen kommen erst nach Zahlenfolgen und Wortflüssigkeit, wie im echten Test. ' +
        "Zwischen den Teilen startet der nächste erst, wenn du auf „Weiter“ tippst.</p>" +
        '<button class="btn primary wide" type="button" data-act="start">Simulation starten</button>' +
        "</main>";
      root.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.getAttribute("data-act") === "start") run(0);
        else if (b.getAttribute("data-act") === "home") app.go("home");
      };
    }

    /* ---------- Teile ---------- */
    function run(i) {
      root.onclick = null;
      const p = PARTS[i];
      const eyebrow = "KFF · Teil " + (i + 1) + " von " + PARTS.length;
      const el = box();
      const done = (r, api) => {
        results[p.key] = { r, api };
        current = null;
        if (i + 1 < PARTS.length) gate(i + 1);
        else summary();
      };
      switch (p.key) {
        case "figuren":
          current = MT.figurenViews.simulation(el, app, { eyebrow, onDone: done });
          break;
        case "lernen":
          cards = MT.gedaechtnis.makeCards(8);
          learnStart = Date.now();
          current = MT.gedaechtnis.learn(el, app, cards, p.minutes, p.count, {
            inPlace: true,
            eyebrow,
            onLearned: () => { learnSeconds = Math.min(p.minutes * 60, (Date.now() - learnStart) / 1000); done(null, null); },
          });
          break;
        case "zahlen":
          current = MT.quiz.simulation(el, app, MT.zahlenfolgen, { eyebrow, onDone: done });
          break;
        case "wort":
          current = MT.quiz.simulation(el, app, MT.wortfluessigkeit, { eyebrow, onDone: done });
          break;
        case "abruf":
          current = MT.gedaechtnis.quiz(el, app, cards, p.count, { inPlace: true, eyebrow, onDone: done });
          break;
        case "impl":
          current = MT.quiz.simulation(el, app, MT.implikationen, { eyebrow, onDone: done });
          break;
      }
    }

    function gate(i) {
      const prev = PARTS[i - 1], next = PARTS[i];
      const pr = results[prev.key] && results[prev.key].r;
      const el = box();
      el.innerHTML =
        topbar("KFF · Teil " + i + " von " + PARTS.length + " geschafft", prev.title) +
        '<main class="screen">' +
        '<section class="gate">' +
        '<span class="gate-check" aria-hidden="true">✓</span>' +
        "<h2>" + prev.title + " abgeschlossen</h2>" +
        (pr ? '<p class="muted">Ergebnis siehst du am Ende der Simulation.</p>' : '<p class="muted">Die Ausweise sind jetzt verdeckt. Die Fragen dazu kommen später.</p>') +
        "</section>" +
        '<section class="next-part"><span class="eyebrow">Als Nächstes</span><strong>' + next.title + "</strong>" +
        '<span class="muted">' + partMeta(next) + "</span></section>" +
        '<div class="progress-steps" aria-label="Fortschritt">' +
        PARTS.map((p, k) => '<span class="' + (k < i ? "is-done" : k === i ? "is-next" : "") + '"></span>').join("") +
        "</div>" +
        '<button class="btn primary wide" type="button" data-act="go">Weiter mit ' + next.title.replace(/^Gedächtnis: /, "") + "</button>" +
        "</main>";
      el.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.getAttribute("data-act") === "go") run(i);
        else if (b.getAttribute("data-act") === "home") {
          app.confirm("Simulation abbrechen?", "Deine bisherigen Ergebnisse dieser Simulation gehen verloren.", "Abbrechen", "Weitermachen")
            .then((ok) => { if (ok) app.go("home"); });
        }
      };
    }

    /* ---------- Gesamtauswertung ---------- */
    function summary() {
      const first = !finished;
      finished = true;
      const scored = PARTS.filter((p) => p.count);
      const score = scored.reduce((n, p) => n + results[p.key].r.score, 0);
      const used = (scored.reduce((n, p) => n + results[p.key].r.used, 0) + learnSeconds) / 60;
      const best = MT.store.get("kff.best", null);
      if (first) {
        if (best == null || score > best) MT.store.set("kff.best", score);
        MT.store.set("kff.runs", (MT.store.get("kff.runs", 0) || 0) + 1);
      }
      const pct = Math.round((score / TOTAL_TASKS) * 100);
      const fs = MT.quiz.fmtShort;

      const el = box();
      el.innerHTML =
        topbar("KFF komplett · Auswertung", "Gesamtergebnis") +
        '<main class="screen">' +
        '<section class="result-head">' +
        '<div class="result-score"><span class="big">' + score + "</span><span>von " + TOTAL_TASKS + "</span></div>" +
        '<div><p class="result-line">' + pct + " % richtig</p>" +
        '<p class="muted">Bearbeitungszeit: ' + hm(used) + (best != null && first ? " · bisher bestes: " + best : "") + "</p></div>" +
        "</section>" +
        '<h2 class="section-title">Untertests</h2>' +
        '<nav class="list" aria-label="Ergebnisse der Untertests">' +
        scored.map((p) => {
          const r = results[p.key].r;
          const worked = r.times.filter((t) => t > 0);
          const avg = worked.length ? worked.reduce((a, b) => a + b, 0) / worked.length : 0;
          const rate = r.score / r.total;
          return '<button type="button" class="cell" data-part="' + p.key + '">' +
            '<span class="cell-score">' + r.score + "<small>/" + r.total + "</small></span>" +
            '<span class="cell-body"><span class="cell-title">' + p.title + "</span>" +
            '<span class="cell-meta">Ø ' + fs(avg) + " pro Aufgabe · Richtwert " + fs((p.minutes * 60) / p.count) + "</span>" +
            '<span class="progress" aria-hidden="true"><span style="width:' + Math.round(rate * 100) + '%"></span></span></span>' +
            '<span class="cell-side"><span class="cell-rate">' + Math.round(rate * 100) + " %</span></span>" +
            '<span class="cell-chevron">' + CHEVRON + "</span></button>";
        }).join("") +
        "</nav>" +
        '<p class="muted small">Tippe einen Untertest an, um die einzelnen Aufgaben mit Lösung anzusehen.</p>' +
        '<div class="sim-nav"><button class="btn" type="button" data-act="home">Zur Übersicht</button>' +
        '<button class="btn primary" type="button" data-act="again">Neue Simulation</button></div>' +
        "</main>";
      el.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const part = b.getAttribute("data-part");
        const act = b.getAttribute("data-act");
        if (part) {
          const sub = box();
          results[part].api.showResults(sub, summary);
        } else if (act === "home") app.go("home");
        else if (act === "again") app.go("kff-sim");
      };
    }

    intro();
    return {
      destroy() {
        stopCurrent();
        root.onclick = null;
      },
    };
  }

  MT.kffSim = { view: kffSim, PARTS, TOTAL_TASKS, TOTAL_MIN };
})();
