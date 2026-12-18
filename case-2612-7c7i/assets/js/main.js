(function () {
  "use strict";

  /* ---------- スマホメニュー ---------- */
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("gnav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { nav.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---------- 共通 ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }

  // CSV（ダブルクォート対応）を行オブジェクトの配列にする
  function parseCSV(text) {
    var rows = [], row = [], cell = "", q = false;
    text = text.replace(/^﻿/, "");
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else { q = false; } }
        else { cell += c; }
      } else if (c === '"') { q = true; }
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else { cell += c; }
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    var head = rows.shift() || [];
    return rows.filter(function (r) { return r.join("").trim() !== ""; }).map(function (r) {
      var o = {}; head.forEach(function (h, k) { o[h.trim()] = (r[k] || "").trim(); }); return o;
    });
  }

  function loadSheet(key) {
    var url = (window.SITE_SHEETS || {})[key];
    if (!url) return Promise.resolve(null);
    return fetch(url, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(parseCSV)
      .catch(function () { return null; }); // 失敗したら書き出し済みの内容のまま
  }

  /* ---------- お知らせ ---------- */
  function newsHTML(rows, limit) {
    rows = rows.filter(function (r) { return r["タイトル"]; })
      .sort(function (a, b) { return (b["日付"] || "").localeCompare(a["日付"] || ""); });
    if (limit) rows = rows.slice(0, limit);
    return rows.map(function (r) {
      var d = (r["日付"] || "").replace(/\//g, "-");
      var img = safeUrl(r["画像URL"]) ? '<img src="' + esc(r["画像URL"]) + '" alt="" loading="lazy">' : "";
      return '<li class="news-item"><div class="news-meta"><time datetime="' + esc(d) + '">' + esc(d.replace(/-/g, ".")) +
        '</time><span class="tag tag--' + esc(r["種類"]) + '">' + esc(r["種類"]) + "</span></div><h3>" + esc(r["タイトル"]) +
        "</h3><p>" + esc(r["本文"]) + "</p>" + img + "</li>";
    }).join("");
  }
  var newsLists = document.querySelectorAll('[data-sheet="news"]');
  if (newsLists.length) {
    loadSheet("news").then(function (rows) {
      if (!rows || !rows.length) return;
      newsLists.forEach(function (el) { el.innerHTML = newsHTML(rows, parseInt(el.dataset.limit || "0", 10)); });
    });
  }

  /* ---------- 料金表 ---------- */
  var priceList = document.getElementById("price-list");
  if (priceList) {
    var input = document.getElementById("price-q");
    var empty = document.getElementById("price-empty");
    var tabs = document.querySelector(".price-tabs");
    var currentCat = "";

    function pricesHTML(rows) {
      var cats = [];
      rows.forEach(function (r) { if (r["品目"] && cats.indexOf(r["カテゴリ"]) < 0) cats.push(r["カテゴリ"]); });
      tabs.innerHTML = '<button type="button" class="is-active" data-cat="">すべて</button>' +
        cats.map(function (c) { return '<button type="button" data-cat="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
      return cats.map(function (c, i) {
        return '<section class="price-group" data-cat="' + esc(c) + '" id="cat-' + i + '"><h2>' + esc(c) +
          '</h2><table class="price-table"><tbody>' +
          rows.filter(function (r) { return r["カテゴリ"] === c && r["品目"]; }).map(function (r) {
            return '<tr data-name="' + esc(r["品目"]) + '"><th scope="row">' + esc(r["品目"]) +
              (r["備考"] ? "<small>" + esc(r["備考"]) + "</small>" : "") + '</th><td class="price">' + esc(r["料金"]) + "</td></tr>";
          }).join("") + "</tbody></table></section>";
      }).join("");
    }

    // ひらがな・カタカナを区別せずに検索
    function norm(s) {
      return String(s).toLowerCase().replace(/[ぁ-ゖ]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) + 0x60);
      }).replace(/\s/g, "");
    }

    function apply() {
      var q = norm(input.value || "");
      var shown = 0;
      priceList.querySelectorAll(".price-group").forEach(function (g) {
        var catOk = !currentCat || g.dataset.cat === currentCat;
        var any = 0;
        g.querySelectorAll("tr").forEach(function (tr) {
          var name = tr.dataset.name;
          var ok = catOk && (!q || norm(name).indexOf(q) >= 0 || norm(g.dataset.cat).indexOf(q) >= 0);
          tr.hidden = !ok;
          if (ok) { any++; shown++; }
        });
        g.hidden = !any;
      });
      empty.style.display = shown ? "none" : "block";
    }

    input.addEventListener("input", apply);
    tabs.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      currentCat = b.dataset.cat || "";
      tabs.querySelectorAll("button").forEach(function (x) { x.classList.toggle("is-active", x === b); });
      apply();
    });
    var q0 = new URLSearchParams(location.search).get("q");
    if (q0) { input.value = q0; }
    apply();

    loadSheet("prices").then(function (rows) {
      if (!rows || !rows.length) return;
      priceList.innerHTML = pricesHTML(rows);
      currentCat = "";
      apply();
    });
  }

  /* ---------- 店舗の絞り込み ---------- */
  var filter = document.querySelector(".shop-filter");
  if (filter) {
    function setFilter(f) {
      filter.querySelectorAll("button").forEach(function (b) { b.classList.toggle("is-active", b.dataset.filter === f); });
      document.querySelectorAll(".shop").forEach(function (s) {
        var ok = !f || (f.indexOf("area:") === 0 ? s.dataset.area === f.slice(5) : s.dataset.kind === f);
        s.hidden = !ok;
      });
    }
    filter.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (b) setFilter(b.dataset.filter);
    });
    var h = location.hash.replace("#", "");
    if (["direct", "agency", "laundry"].indexOf(h) >= 0) setFilter(h);
  }
})();
