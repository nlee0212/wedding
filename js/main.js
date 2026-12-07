(function () {
  "use strict";
  var W = window.WEDDING;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var get = function (path) { return path.split(".").reduce(function (o, k) { return o && o[k]; }, W); };
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  var pad = function (v) { return v < 10 ? "0" + v : String(v); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  // ── 색 테마 (config.theme, 미리보기는 ?theme=paper 등) ──
  var themeQ = /[?&]theme=(\w+)/.exec(location.search);
  var theme = themeQ ? themeQ[1] : W.theme;
  if (theme && theme !== "rose") document.documentElement.setAttribute("data-theme", theme);

  // ── 날짜 문구 만들기 (한국 시간 기준) ──
  var wd = new Date(W.date);
  var kst = new Date(wd.getTime() + 9 * 3600 * 1000);
  var Y = kst.getUTCFullYear(), M = kst.getUTCMonth(), D = kst.getUTCDate(), dow = kst.getUTCDay();
  var h = kst.getUTCHours(), mi = kst.getUTCMinutes();
  var KO_DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var EN_DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var EN_MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var koTime = (h < 12 ? "오전 " : "오후 ") + ((h % 12) || 12) + "시" + (mi ? " " + mi + "분" : "");
  var enTime = (h < 12 ? "AM " : "PM ") + ((h % 12) || 12) + ":" + pad(mi);
  W.dateKo = Y + "년 " + (M + 1) + "월 " + D + "일 (" + KO_DOW[dow] + ") " + koTime;
  W.dateKoFull = Y + "년 " + (M + 1) + "월 " + D + "일 " + KO_DOW[dow] + "요일 | " + koTime;
  W.dateEn = EN_DOW[dow] + ", " + EN_MON[M] + " " + D + ", " + Y + " | " + enTime;
  W.dateDot = Y + "." + (M + 1) + "." + D;
  W.dateDotSpaced = Y + ". " + (M + 1) + ". " + D;

  // ── 텍스트 채우기 ──
  $$("[data-f]").forEach(function (n) { n.textContent = get(n.dataset.f) || ""; });
  // 미리보기용: 주소 뒤에 ?cover=09 를 붙이면 그 사진으로 표지를 바꿔 볼 수 있음
  var coverQ = /[?&]cover=(\d{2})\b/.exec(location.search);
  $("#coverImg").src = coverQ ? "images/gallery/full/" + coverQ[1] + ".jpg" : W.cover;
  $("#closingImg").src = W.closing || W.cover;
  W.greeting.forEach(function (line) { $("#greeting").appendChild(el("p", null, line)); });

  // ── 꽃잎 ──
  var petals = document.querySelector(".petals");
  for (var p = 0; W.petals && p < 16; p++) {
    var pe = el("span", "petal");
    var size = 0.6 + Math.random() * 0.9;
    pe.style.left = Math.random() * 100 + "%";
    pe.style.animationDuration = 7 + Math.random() * 7 + "s";
    pe.style.animationDelay = -Math.random() * 12 + "s";
    pe.style.setProperty("--dx", (Math.random() * 160 - 60) + "px");
    pe.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    pe.style.width = 14 * size + "px";
    pe.style.height = 11 * size + "px";
    petals.appendChild(pe);
  }

  // ── 토스트 / 복사 ──
  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2000);
  }
  function copy(text, msg) {
    var done = function () { toast(msg || "복사되었습니다"); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { if (fallback(text)) done(); });
    } else if (fallback(text)) done();
  }
  function fallback(text) {
    var ta = el("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove();
    if (!ok) toast("복사에 실패했어요. 길게 눌러 복사해 주세요");
    return ok;
  }

  // ── 달력 ──
  var cal = $("#cal");
  var head = cal.insertRow();
  KO_DOW.forEach(function (d) { head.appendChild(el("th", null, d)); });
  var first = new Date(Date.UTC(Y, M, 1)).getUTCDay();
  var days = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate();
  var row;
  for (var i = 0; i < Math.ceil((first + days) / 7) * 7; i++) {
    if (i % 7 === 0) row = cal.insertRow();
    var td = row.insertCell(), n = i - first + 1;
    if (n < 1 || n > days) continue;
    var span = el("span", null, n);
    td.appendChild(span);
    if (n === D) td.className = "day";
    else if (i % 7 === 0) td.className = "sun";
    else if (i % 7 === 6) td.className = "sat";
  }

  // ── 카운트다운 ──
  function tick() {
    var diff = wd.getTime() - Date.now(), txt = $("#ddayText");
    txt.textContent = "";
    if (diff <= 0) {
      ["#cdD", "#cdH", "#cdM", "#cdS"].forEach(function (s) { $(s).textContent = "0"; });
      txt.textContent = W.groom.first + " & " + W.bride.first + "의 결혼식에 함께해 주셔서 감사합니다";
      return;
    }
    var s = Math.floor(diff / 1000);
    $("#cdD").textContent = Math.floor(s / 86400);
    $("#cdH").textContent = Math.floor(s / 3600) % 24;
    $("#cdM").textContent = Math.floor(s / 60) % 60;
    $("#cdS").textContent = s % 60;
    txt.append(W.groom.first + " & " + W.bride.first + "의 결혼식이 ");
    txt.appendChild(el("em", null, Math.ceil(diff / 86400000) + "일"));
    txt.append(" 남았습니다");
  }
  tick();
  setInterval(tick, 1000);

  // ── 갤러리 + 라이트박스 ──
  var g = $("#gallery"), lb = $("#lightbox"), lbImg = lb.querySelector("img"), cur = 0;
  // ?v=10: 사진 파일을 같은 이름으로 바꿔 넣었을 때 휴대폰에 남은 예전 사진 대신 새 사진을 받게 함 (사진을 교체하면 숫자 올리기)
  var full = function (id) { return /\//.test(id) ? id : "images/gallery/full/" + id + ".jpg?v=10"; };
  var thumb = function (id) { return /\//.test(id) ? id : "images/gallery/thumb/" + id + ".jpg?v=10"; };
  // 테마 목록 (예전처럼 번호 배열만 넣어도 동작)
  var themes = (W.gallery || []).length && typeof W.gallery[0] === "string"
    ? [{ emoji: "", name: "전체", photos: W.gallery }]
    : (W.gallery || []);
  // 각 테마 안에서는 파일명 순서로 정렬 (01 … 11, 11a, 12 … 15, 15a, 16, 16a, 16b, b01 …, tw03 …). 숫자는 크기대로(2 < 10)
  // 특정 사진 바로 뒤에 넣고 싶으면 파일명 끝에 a, b 를 붙이면 됨 (예: 15a → 15 바로 다음)
  themes.forEach(function (t) {
    t.photos = t.photos.slice().sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
  });
  // '전체' = 테마 순서대로 이어 붙이기 (섞지 않음)
  var mixed = [];
  themes.forEach(function (t) { mixed = mixed.concat(t.photos); });
  var G = [], curIds = [];
  var moreBtn = $("#galleryMore");
  var FIRST = 9, STEP = 15, shown = FIRST; // 처음 9장, '더 보기' 한 번에 15장씩
  function applyShown() {
    $$("#gallery button").forEach(function (b, i) { b.hidden = i >= shown; });
    var left = curIds.length - shown;
    moreBtn.hidden = curIds.length <= FIRST;
    moreBtn.textContent = left > 0 ? "⌄ " + Math.min(STEP, left) + "장 더 보기" : "⌃ 접기";
  }
  function renderGallery(ids) {
    G = ids.map(full);
    curIds = ids.slice();
    shown = FIRST;
    g.innerHTML = "";
    g.classList.remove("expanded", "single");
    if (ids.length === 1) g.classList.add("single");
    ids.forEach(function (id, idx) {
      var b = el("button");
      b.type = "button";
      var im = el("img");
      im.src = thumb(id); im.loading = "lazy"; im.alt = "사진 " + (idx + 1);
      b.appendChild(im);
      b.dataset.id = id;
      var badge = el("span", "thumb-badge"); badge.hidden = true; b.appendChild(badge); // ♥ 3 · 💬 2 (반응이 있을 때만 보임)
      b.addEventListener("click", function () { openFeed(idx); });
      g.appendChild(b);
    });
    updateBadges();
    applyShown();
  }
  moreBtn.addEventListener("click", function () {
    if (shown >= curIds.length) {           // 다 펼친 상태 → 접기
      shown = FIRST;
      applyShown();
      $("#gallerySec").scrollIntoView({ behavior: "smooth" });
    } else {
      shown = Math.min(curIds.length, shown + STEP);
      applyShown();
    }
  });
  if (!mixed.length) $("#gallerySec").hidden = true;
  else {
    var chips = $("#galleryChips");
    var opts = themes.length > 1 ? [{ label: "ALL", name: "전체", photos: mixed }].concat(themes) : [{ name: "", photos: mixed }];
    if (themes.length > 1) {
      opts.forEach(function (t, i) {
        // 인스타 하이라이트처럼: 동그라미(이모지) + 아래 작은 장소 이름 → 눌러서 장소별로 볼 수 있다는 게 보이게
        var c = el("button", "chip-item");
        c.type = "button";
        c.style.setProperty("--i", i);
        c.setAttribute("aria-pressed", String(i === 0));
        var circle = el("span", "chip");
        circle.appendChild(t.label ? el("span", "chip-all", t.label) : el("span", "chip-emoji", t.emoji));
        c.appendChild(circle);
        c.appendChild(el("span", "chip-name", t.label ? "전체" : (t.short || t.name))); // short: 버튼 아래에 쓸 짧은 이름 (config.js)
        c.setAttribute("aria-label", t.name + " " + t.photos.length + "장");
        c.addEventListener("click", function () {
          store.set("chip-used", "1");
          chips.classList.remove("nudge");
          $$(".chip-item").forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
          renderGallery(t.photos);
        });
        chips.appendChild(c);
      });
      // 장소 버튼을 아직 안 눌러 본 하객에게: 갤러리가 화면에 들어오면 동그라미들이 차례로 한 번 통통
      if (!store.get("chip-used") && "IntersectionObserver" in window) {
        var nio = new IntersectionObserver(function (es) {
          if (!es[0].isIntersecting) return;
          nio.disconnect();
          setTimeout(function () { chips.classList.add("nudge"); }, 400);
        }, { threshold: 0.6 });
        nio.observe(chips);
      }
    } else chips.hidden = true;
    renderGallery(mixed);
  }
  // ── 사진 피드 (인스타처럼: 하트·댓글, 구글 시트 '사진하트'·'사진댓글' 탭) ──
  var feedEl = $("#feed"), feedList = $("#feedList");
  var feedData = { likes: {}, comments: {} }, feedLoaded = false, feedOpen = false;
  var themeOf = {};
  themes.forEach(function (t) { t.photos.forEach(function (id) { themeOf[id] = (t.emoji ? t.emoji + " " : "") + t.name; }); });
  var deviceId = store.get("dev-id") || (function () { var d = "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); store.set("dev-id", d); return d; })();
  var liked = {};
  try { liked = JSON.parse(store.get("liked") || "{}"); } catch (e) {}
  var saveLiked = function () { store.set("liked", JSON.stringify(liked)); };
  var HEART = '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.6-4.6-9.6-9.3C.9 7.8 3 4.2 6.6 4.2c2.1 0 3.5 1.1 5.4 3.1 1.9-2 3.3-3.1 5.4-3.1 3.6 0 5.7 3.6 4.2 7-2 4.7-9.6 9.3-9.6 9.3z"/></svg>';
  var BUBBLE = '<svg viewBox="0 0 24 24"><path d="M20.5 11.6a8.4 8.4 0 01-12.3 7.5L3.5 20.5l1.4-4.5A8.4 8.4 0 1120.5 11.6z"/></svg>';

  function loadFeed() {
    if (!W.appsScriptUrl) return;
    callScript({ type: "feed_get", device: deviceId }).then(function (res) {
      // 구글 시트는 "01" 같은 사진 번호를 숫자 1로 바꿔 저장함 → "1"로 돌아온 키를 원래 ID("01")로 되돌림
      var byNum = {};
      themes.forEach(function (t) { t.photos.forEach(function (id) { if (/^\d+$/.test(id)) byNum[String(Number(id))] = id; }); });
      var fix = function (k) { k = String(k).trim(); return /^\d+(\.0+)?$/.test(k) ? (byNum[String(Number(k))] || k) : k; };
      var likes = {}, comments = {};
      Object.keys(res.likes || {}).forEach(function (k) { var id = fix(k); likes[id] = (likes[id] || 0) + (Number(res.likes[k]) || 0); });
      Object.keys(res.comments || {}).forEach(function (k) { var id = fix(k); comments[id] = (comments[id] || []).concat(res.comments[k] || []); });
      feedData = { likes: likes, comments: comments };
      feedLoaded = true;
      $$(".post").forEach(function (p) { updatePost(p); });
      updateBadges();
    }).catch(function () {});
  }
  function updateBadges() {
    if (!feedData) return;
    $$("#gallery button").forEach(function (b) {
      var badge = b.querySelector(".thumb-badge");
      if (!badge) return;
      var id = b.dataset.id, n = feedData.likes[id] || 0, c = (feedData.comments[id] || []).length;
      badge.textContent = (n ? "🤍 " + n : "") + (n && c ? "  " : "") + (c ? "💬 " + c : "");
      badge.hidden = !(n || c);
    });
  }
  function updatePost(post) {
    var id = post.dataset.id;
    var n = feedData.likes[id] || 0;
    var on = !!liked[id];
    post.querySelector(".like").classList.toggle("on", on);
    post.querySelector(".like").setAttribute("aria-pressed", String(on));
    post.querySelector(".likes").innerHTML = "";
    post.querySelector(".likes").append("좋아요 ");
    post.querySelector(".likes").appendChild(el("b", null, n));
    post.querySelector(".likes").append("개");
    var list = feedData.comments[id] || [];
    var ul = post.querySelector(".cmts");
    ul.innerHTML = "";
    if (list.length > 2) {
      var more = el("li", "cmt-more", "댓글 " + list.length + "개 모두 보기");
      more.addEventListener("click", function () { openSheet(post, false); });
      ul.appendChild(more);
    }
    list.slice(-2).forEach(function (c) {
      var li = el("li", c.pending ? "pending" : null);
      li.appendChild(el("b", null, c.name));
      li.append(" " + c.text);
      ul.appendChild(li);
    });
  }

  // ── 댓글 창 (아래에서 올라오는 창, 인스타 방식) ──
  // 피드 한가운데서 입력하면 키보드가 열리고 닫힐 때마다 휴대폰이 페이지를 제멋대로 옮겨서,
  // 댓글은 따로 올라오는 창에서 씀. 창이 떠 있는 동안 뒤의 피드는 그 자리에 고정 → 닫으면 보던 자리 그대로
  var sheetBg = el("div", "sheet-bg"), sheet = el("div", "sheet");
  sheetBg.hidden = sheet.hidden = true;
  sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "댓글");
  sheet.innerHTML = '<div class="sheet-head"><span class="sheet-grab"></span><b>댓글</b><button type="button" class="sheet-x" aria-label="닫기">&times;</button></div>' +
    '<ul class="sheet-list"></ul>' +
    '<form class="cmt-form sheet-form"><input class="s-nm" placeholder="이름" maxlength="10" autocomplete="off"><input class="s-tx" placeholder="댓글 달기…" maxlength="60" autocomplete="off"><button type="submit">게시</button></form>';
  document.body.appendChild(sheetBg); document.body.appendChild(sheet);
  var sList = sheet.querySelector(".sheet-list"), sForm = sheet.querySelector("form");
  var sNm = sheet.querySelector(".s-nm"), sTx = sheet.querySelector(".s-tx"), sSend = sForm.querySelector("button");
  var sheetPost = null, lockY = 0, vv = window.visualViewport;
  // 창 위치·높이는 '지금 보이는 화면'(키보드 뺀 영역)에 맞춤: 평소엔 화면의 72%, 키보드가 올라오면 보이는 화면 꽉 차게
  function placeSheet() {
    var h = vv ? vv.height : window.innerHeight, top = vv ? vv.offsetTop : 0;
    var kb = window.innerHeight - h > 120;
    var sh = Math.round(kb ? h - 8 : Math.min(h * 0.72, h - 40));
    sheet.style.height = sh + "px";
    sheet.style.top = Math.round(top + h - sh) + "px";
  }
  function renderSheet(toBottom) {
    if (!sheetPost) return;
    var post = sheetPost, list = feedData.comments[post.dataset.id] || [];
    sList.innerHTML = "";
    if (!list.length) sList.appendChild(el("li", "sheet-empty", "첫 댓글을 남겨 주세요 🤍"));
    list.forEach(function (c) {
      var li = el("li", c.pending ? "pending" : null);
      li.appendChild(el("b", null, c.name));
      li.append(" " + c.text);
      // 이 기기에서 쓴 댓글에만 삭제 버튼 (서버가 mine:true 로 알려 줌)
      if (c.mine && c.id && !c.pending) {
        var del = el("button", "cmt-del", "삭제");
        del.type = "button";
        del.setAttribute("aria-label", "내 댓글 삭제");
        del.addEventListener("click", function () {
          if (!confirm("이 댓글을 삭제할까요?")) return;
          del.disabled = true;
          callScript({ type: "feed_comment_delete", id: c.id, device: deviceId })
            .then(function () {
              var i = list.indexOf(c);
              if (i >= 0) list.splice(i, 1);
              renderSheet(); updatePost(post); updateBadges();
              toast("댓글이 삭제되었습니다");
            })
            .catch(function (er) {
              del.disabled = false;
              toast(/not_owner/.test(er && er.message) ? "이 기기에서 쓴 댓글만 지울 수 있어요" : "삭제하지 못했어요");
            });
        });
        li.appendChild(del);
      }
      sList.appendChild(li);
    });
    if (toBottom) sList.scrollTop = sList.scrollHeight;
  }
  function openSheet(post, typing) {
    sheetPost = post;
    if (!sNm.value) sNm.value = store.get("cmt-name") || "";
    renderSheet(true);
    if (sheet.hidden) {
      lockY = window.scrollY;
      document.body.style.top = -lockY + "px";
      document.body.classList.add("sheet-lock"); // 뒤 페이지 고정
      sheetBg.hidden = sheet.hidden = false;
      placeSheet();
      void sheet.offsetWidth;
      sheet.classList.add("open"); sheetBg.classList.add("open");
      if (vv) { vv.addEventListener("resize", placeSheet); vv.addEventListener("scroll", placeSheet); }
      window.addEventListener("resize", placeSheet);
      try { history.pushState({ feed: 1, sheet: 1 }, ""); } catch (e) {}
    }
    // 키보드는 누른 그 순간에 포커스해야 뜸 (아이폰). 페이지는 고정돼 있어서 화면이 끌려가지 않음
    if (typing) (sNm.value ? sTx : sNm).focus({ preventScroll: true });
  }
  function closeSheet(fromPop) {
    if (sheet.hidden) return;
    if (sheet.contains(document.activeElement)) document.activeElement.blur();
    sheet.classList.remove("open"); sheetBg.classList.remove("open");
    sheetBg.hidden = sheet.hidden = true;
    if (vv) { vv.removeEventListener("resize", placeSheet); vv.removeEventListener("scroll", placeSheet); }
    window.removeEventListener("resize", placeSheet);
    document.body.classList.remove("sheet-lock");
    document.body.style.top = "";
    window.scrollTo({ top: lockY, behavior: "instant" }); // 보던 자리 그대로
    if (sheetPost) updatePost(sheetPost);
    if (!fromPop && history.state && history.state.sheet) history.back();
  }
  sheetBg.addEventListener("click", function () { closeSheet(); });
  sheet.querySelector(".sheet-x").addEventListener("click", function () { closeSheet(); });
  // '게시'를 눌러도 입력칸 포커스가 유지되게 (키보드가 닫혔다 열리며 창이 출렁이지 않게)
  sSend.addEventListener("mousedown", function (e) { e.preventDefault(); });
  sSend.addEventListener("touchstart", function (e) { if (document.activeElement === sTx || document.activeElement === sNm) { e.preventDefault(); sForm.requestSubmit ? sForm.requestSubmit() : sSend.click(); } }, { passive: false });
  var sending = false;
  sForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending || !sheetPost) return;
    var post = sheetPost, id = post.dataset.id;
    var name = sNm.value.trim(), text = sTx.value.trim();
    if (!name) { sNm.focus(); return toast("이름을 입력해 주세요"); }
    if (!text) { sTx.focus(); return; }
    if (!W.appsScriptUrl) return toast("아직 서버가 연결되지 않았어요");
    store.set("cmt-name", name);
    sending = true;
    // 바로 보여 주고(흐리게), 서버 저장이 끝나면 진하게
    var mine = { name: name, text: text, pending: true };
    var list = (feedData.comments[id] = feedData.comments[id] || []);
    list.push(mine);
    sTx.value = "";
    renderSheet(true); updatePost(post); updateBadges();
    callScript({ type: "feed_comment", id: id, name: name, text: text, device: deviceId })
      .then(function (res) {
        var i = list.indexOf(mine);
        if (i >= 0) list[i] = res.item || { name: name, text: text };
        if (sheetPost === post) renderSheet(true);
        updatePost(post);
      })
      .catch(function () {
        var i = list.indexOf(mine);
        if (i >= 0) list.splice(i, 1);
        if (!sTx.value) sTx.value = text;
        if (sheetPost === post) renderSheet();
        updatePost(post); updateBadges();
        toast("댓글을 남기지 못했어요");
      })
      .finally(function () { sending = false; });
  });
  function toggleLike(post, forceOn) {
    var id = post.dataset.id, on = !liked[id];
    if (forceOn && liked[id]) return;
    if (on) liked[id] = 1; else delete liked[id];
    saveLiked();
    feedData.likes[id] = Math.max(0, (feedData.likes[id] || 0) + (on ? 1 : -1));
    updateBadges(); // 갤러리 정사각형의 ♥ 숫자도 바로 반영
    updatePost(post);
    if (on) { var h = post.querySelector(".like"); h.classList.remove("pop"); void h.offsetWidth; h.classList.add("pop"); }
    if (W.appsScriptUrl) callScript({ type: "feed_like", id: id, delta: on ? 1 : -1, device: deviceId }).catch(function () {});
  }
  function buildPost(id, i, total) {
    var post = el("article", "post");
    post.dataset.id = id;
    var head = el("header", "post-head"), av = el("img", "avatar"), who = el("div");
    av.src = thumb(W.gallery[0] && W.gallery[0].photos ? W.gallery[0].photos[0] : id); av.alt = "";
    who.appendChild(el("b", null, (W.groom.en + "_" + W.bride.en).toLowerCase()));
    who.appendChild(el("small", null, themeOf[id] || ""));
    head.appendChild(av); head.appendChild(who);
    head.appendChild(el("span", "post-n", (i + 1) + " / " + total));
    var box = el("div", "post-img"), im = el("img"), burst = el("span", "burst");
    im.src = full(id); im.loading = i < 2 ? "eager" : "lazy"; im.alt = "사진 " + (i + 1);
    var ratio = window.PHOTO_RATIO && window.PHOTO_RATIO[id];
    if (ratio) box.style.aspectRatio = String(ratio); // 사진이 오기 전에도 높이가 정해져 있어서 화면이 튀지 않음
    burst.innerHTML = HEART;
    box.appendChild(im); box.appendChild(burst);
    // 사진 두 번 탭 → 하트
    var lastTap = 0;
    box.addEventListener("click", function () {
      var now = Date.now();
      if (now - lastTap < 320) {
        toggleLike(post, true);
        burst.classList.remove("show"); void burst.offsetWidth; burst.classList.add("show");
      }
      lastTap = now;
    });
    var act = el("div", "post-actions"), like = el("button", "like"), cmt = el("button", "cmt-btn");
    like.type = cmt.type = "button";
    like.innerHTML = HEART; like.setAttribute("aria-label", "좋아요");
    cmt.innerHTML = BUBBLE; cmt.setAttribute("aria-label", "댓글 달기");
    like.addEventListener("click", function () { toggleLike(post); });
    act.appendChild(like); act.appendChild(cmt);
    var likes = el("p", "likes"), ul = el("ul", "cmts");
    var openRow = el("button", "cmt-open", "댓글 달기…");
    openRow.type = "button";
    cmt.addEventListener("click", function () { openSheet(post, true); });
    openRow.addEventListener("click", function () { openSheet(post, true); });
    [head, box, act, likes, ul, openRow].forEach(function (n) { post.appendChild(n); });
    updatePost(post);
    return post;
  }
  // 피드는 페이지 위에 겹친 창이 아니라, 열려 있는 동안 '페이지 자체'가 됨 (본문은 숨김)
  // → 아이폰 키보드 뒤로 갤러리가 비치지 않고, 카톡 브라우저 주소창이 나타나도 스크롤이 끊기지 않음
  var pageY = 0;
  function openFeed(idx) {
    store.set("feed-seen", "1");
    feedList.innerHTML = "";
    curIds.forEach(function (id, i) { feedList.appendChild(buildPost(id, i, curIds.length)); });
    if (!feedOpen) pageY = window.scrollY;
    try { history.scrollRestoration = "manual"; } catch (e) {} // 뒤로가기 때 브라우저가 멋대로 스크롤 위치를 바꾸지 않게
    feedEl.hidden = false;
    document.body.classList.add("feed-open");
    var target = feedList.children[idx];
    window.scrollTo(0, target ? target.getBoundingClientRect().top + window.scrollY - $(".feed-bar").offsetHeight : 0);
    if (!feedOpen) { feedOpen = true; try { history.pushState({ feed: 1 }, ""); } catch (e) {} }
    loadFeed();
  }
  function closeFeed() {
    feedEl.hidden = true;
    feedOpen = false;
    document.body.classList.remove("feed-open");
    window.scrollTo(0, pageY); // 갤러리 보던 자리로
    requestAnimationFrame(function () { window.scrollTo(0, pageY); });
    setTimeout(function () { window.scrollTo(0, pageY); }, 120);
    updateBadges();
    // 하트 기록이 서버에 저장될 시간을 조금 두고, 다른 하객 반응까지 포함한 최신 숫자로 갱신
    setTimeout(loadFeed, 1500);
  }
  $("#feedBack").addEventListener("click", function () { if (history.state && history.state.feed) history.back(); else closeFeed(); });
  // 페이지를 열자마자 하트·댓글 수를 미리 불러와 썸네일에 표시 (서버 응답이 1~2초 걸려서)
  loadFeed();
  // 휴대폰 '뒤로가기'로도 피드가 닫히게
  window.addEventListener("popstate", function () {
    if (!sheet.hidden) return closeSheet(true);
    if (feedOpen && !(history.state && history.state.feed)) closeFeed();
  });

  function openLb(idx) {
    cur = (idx + G.length) % G.length;
    lbImg.src = G[cur];
    $("#lbCount").textContent = (cur + 1) + " / " + G.length;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; }
  lb.querySelector(".lb-close").addEventListener("click", closeLb);
  lb.querySelector(".lb-prev").addEventListener("click", function () { openLb(cur - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { openLb(cur + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  if (G.length < 2) { lb.querySelector(".lb-prev").hidden = true; lb.querySelector(".lb-next").hidden = true; }
  var touchX = null;
  lb.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (touchX == null || G.length < 2) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) openLb(cur + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  // ── 오시는 길: 지도 앱 바로 열기 ──
  // 휴대폰: 앱을 연다 (좌표가 있으면 길찾기, 없으면 장소 검색). 앱이 없으면 웹 지도 / 스토어로.
  var v = W.venue, mq = encodeURIComponent(v.mapQuery), nm = encodeURIComponent(v.name);
  var hasXY = v.lat && v.lng;
  var ua = navigator.userAgent, isIOS = /iPhone|iPad|iPod/i.test(ua), isAndroid = /Android/i.test(ua);
  var isMobile = isIOS || isAndroid;
  var app = encodeURIComponent(location.hostname || "wedding");
  var maps = {
    mapNaver: {
      scheme: hasXY ? "nmap://route/public?dlat=" + v.lat + "&dlng=" + v.lng + "&dname=" + nm + "&appname=" + app
                    : "nmap://search?query=" + mq + "&appname=" + app,
      web: "https://map.naver.com/p/search/" + mq,
    },
    mapKakao: {
      scheme: hasXY ? "kakaomap://route?ep=" + v.lat + "," + v.lng + "&by=PUBLICTRANSIT" : "kakaomap://search?q=" + mq,
      web: hasXY ? "https://map.kakao.com/link/to/" + nm + "," + v.lat + "," + v.lng : "https://map.kakao.com/link/search/" + mq,
    },
    mapTmap: {
      scheme: hasXY ? "tmap://route?goalname=" + nm + "&goalx=" + v.lng + "&goaly=" + v.lat : "tmap://search?name=" + mq,
      web: isIOS ? "https://apps.apple.com/kr/app/id431589174"
         : isAndroid ? "https://play.google.com/store/apps/details?id=com.skt.tmap.ku" : null,
    },
  };
  Object.keys(maps).forEach(function (id) {
    var m = maps[id], a = $("#" + id);
    a.href = isMobile ? m.scheme : (m.web || "#");
    if (!isMobile && m.web) { a.target = "_blank"; a.rel = "noopener"; }
    a.addEventListener("click", function (e) {
      if (!isMobile) {
        if (!m.web) { e.preventDefault(); toast("티맵은 휴대폰에서 열어 주세요"); }
        return;
      }
      e.preventDefault();
      var left = false;
      var onHide = function () { if (document.hidden) left = true; };
      document.addEventListener("visibilitychange", onHide);
      location.href = m.scheme;
      setTimeout(function () {
        document.removeEventListener("visibilitychange", onHide);
        if (!left && !document.hidden && m.web) location.href = m.web;
      }, 1600);
    });
  });
  if (v.tel) $("#telLink").href = "tel:" + v.tel.replace(/[^0-9]/g, "");
  else $("#wayTel").hidden = true;
  $("#copyAddr").addEventListener("click", function () { copy(v.address, "주소가 복사되었습니다"); });

  // 약도: 카카오 지도 (kakaoKey 사용. Kakao Developers 앱 설정에서 '카카오맵' 사용을 켜야 함)
  // 불러오기에 실패하면 지도 칸은 숨긴 채로 두고, 아래 지도 앱 버튼만 보임
  var kmapEl = $("#kmap");
  function drawKmap() {
    var km = window.kakao && window.kakao.maps;
    var draw = function (lat, lng) {
      kmapEl.hidden = false;
      var pos = new km.LatLng(lat, lng);
      // 휴대폰: 처음엔 잠겨 있어 스크롤하다 스쳐도 안 움직임. 지도를 '탭'하면 풀려서 끌어 움직일 수 있음
      // 잠긴 동안 "탭하면 지도를 움직일 수 있어요" 안내. 지도가 화면 밖으로 나가면 다시 잠금
      var map = new km.Map(kmapEl, { center: pos, level: 3, draggable: !isMobile, scrollwheel: false });
      map.addControl(new km.ZoomControl(), km.ControlPosition.RIGHT);
      var unlocked = !isMobile;
      km.event.addListener(map, "zoom_changed", function () { if (!unlocked) map.setCenter(pos); });
      if (isMobile) {
        // 잠긴 동안엔 지도 위에 투명한 덮개를 씌움 → 지도 위에서 쓸어도 페이지가 그대로 스크롤됨
        // 덮개를 '탭'하면(스크롤 말고) 덮개가 사라지고 지도를 움직이거나 확대할 수 있음
        var shield = el("div", "kmap-lock");
        var tip = el("div", "kmap-tip show", "탭하면 지도를 움직일 수 있어요");
        kmapEl.appendChild(shield); kmapEl.appendChild(tip);
        var lock = function () {
          unlocked = false; map.setDraggable(false); map.setCenter(pos); shield.hidden = false;
          tip.textContent = "탭하면 지도를 움직일 수 있어요"; tip.classList.add("show");
        };
        shield.addEventListener("click", function () { // click 은 탭일 때만 생김 (스크롤하면 안 생김)
          unlocked = true; map.setDraggable(true); shield.hidden = true;
          tip.textContent = "이제 지도를 움직일 수 있어요";
          setTimeout(function () { if (unlocked) tip.classList.remove("show"); }, 1600);
        });
        if ("IntersectionObserver" in window) {
          new IntersectionObserver(function (es) { if (!es[0].isIntersecting && unlocked) lock(); }).observe(kmapEl);
        }
      }
      new km.Marker({ position: pos, map: map });
      map.relayout(); map.setCenter(pos);
    };
    if (hasXY) return draw(Number(v.lat), Number(v.lng));
    var places = new km.services.Places();
    places.keywordSearch(v.mapQuery, function (r, st) {
      if (st === km.services.Status.OK && r.length) return draw(Number(r[0].y), Number(r[0].x));
      // 이름으로 못 찾으면 도로명 주소(층·동 빼고)로
      var road = (v.address.match(/^.*?\d+(-\d+)?(?=\s|$)/) || [v.address])[0];
      new km.services.Geocoder().addressSearch(road, function (g, st2) {
        if (st2 === km.services.Status.OK && g.length) draw(Number(g[0].y), Number(g[0].x));
      });
    });
  }
  function loadKmap() {
    if (!W.kakaoKey) return;
    var s = document.createElement("script");
    s.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + W.kakaoKey + "&libraries=services&autoload=false";
    s.onload = function () { try { window.kakao.maps.load(drawKmap); } catch (e) {} };
    document.head.appendChild(s);
  }
  if ("IntersectionObserver" in window) {
    var kio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { kio.disconnect(); loadKmap(); } }, { rootMargin: "600px" });
    kio.observe(kmapEl.parentNode);
  } else loadKmap();

  // 안내 탭 (오시는 길 / 식사 안내)
  $$(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      $$(".tab-panel").forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.tab; });
    });
  });
  (W.meal || []).forEach(function (l) { $("#mealBody").appendChild(el("p", null, l)); });

  // 오시는 길 카드 (지하철 / 버스 / 자가용)
  var ICONS = {
    subway: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 14.5h.01M15 14.5h.01M8 21l2-4m6 4-2-4"/></svg>',
    bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 14.5h.01M16 14.5h.01M7 18v2m10-2v2"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 16V11l2-5h10l2 5v5M4 16h16M7 19v-3m10 3v-3M5 11h14"/><path d="M7.5 13.5h.01M16.5 13.5h.01"/></svg>',
  };
  // 노선·출구·버스 색 배지 (서울교통공사·서울시 버스 공식 색)
  var BADGES = {
    "1호선": { cls: "line", text: "1", bg: "#0052A4" },
    "2호선": { cls: "line", text: "2", bg: "#00A84D" },
    "수인분당선": { cls: "line wide", text: "수인분당", bg: "#F5A200" },
    "1번출구": { cls: "exit", text: "1", bg: "#FFC20E", fg: "#222" },
  };
  var BUS = { "간선": "#0068B7", "지선": "#53B332", "광역": "#E60012", "직행": "#E60012", "마을": "#53B332" };
  function badge(key) {
    var d = BADGES[key];
    if (!d) return document.createTextNode(key);
    var s = el("span", "badge " + d.cls, d.text);
    s.style.background = d.bg;
    if (d.fg) s.style.color = d.fg;
    s.setAttribute("aria-label", key);
    s.title = key;
    if (d.cls === "exit") return el("b", "exit-text", d.text + "번 출구"); // 출구는 색 없이 굵게만
    return s;
  }
  // "{{2호선}} 선릉역" → [배지] 선릉역
  function rich(parent, text) {
    text.split(/(\{\{.+?\}\})/).forEach(function (part) {
      var m = /^\{\{(.+)\}\}$/.exec(part);
      if (m) parent.appendChild(badge(m[1]));
      else if (part) parent.append(part);
    });
    return parent;
  }
  (W.transport || []).forEach(function (g) {
    var row = el("div", "way-row"), label = el("p", "way-label"), body = el("div");
    label.innerHTML = ICONS[g.icon] || "";
    label.append(g.title);
    g.blocks.forEach(function (bk) {
      var b = el("div", "way-block");
      b.appendChild(rich(el("p", "way-head"), bk.head));
      var ul = el("ul", "way-items");
      bk.items.forEach(function (it) {
        var li = el("li"), m = /^\[(.+?)\]\s*(.*)$/.exec(it);
        if (m && BUS[m[1]]) {
          li.className = "bus-li";
          var tag = el("span", "bus-tag", m[1]);
          tag.style.background = BUS[m[1]];
          li.appendChild(tag);
          li.appendChild(el("span", null, m[2]));
        } else if (m) { li.appendChild(el("b", null, m[1])); rich(li, " " + m[2]); }
        else rich(li, it);
        ul.appendChild(li);
      });
      b.appendChild(ul);
      body.appendChild(b);
    });
    row.appendChild(label);
    row.appendChild(body);
    $("#wayRows").appendChild(row);
  });

  // ── 계좌 ──
  $$(".acc-card").forEach(function (card) {
    var inner = el("div", "acc-inner");
    // 은행·번호가 비었거나 TEMP 인 계좌는 숨김 (번호를 채우면 자동으로 보임). 한 측이 전부 비면 그 카드도 숨김
    var list = W.accounts[card.dataset.side].filter(function (a) { return a.bank && !/^TEMP/.test(a.bank) && a.number; });
    if (!list.length) { card.hidden = true; return; }
    list.forEach(function (a) {
      var r = el("div", "acc-row"), info = el("div", "acc-info");
      info.appendChild(el("p", "acc-who", a.role + " " + a.name + (a.with ? " • " + a.with : ""))); // with: 같은 계좌로 함께 받는 분 (예: 어머니 이은영)
      var num = el("p", "acc-num");
      num.appendChild(el("small", null, a.bank));
      num.append(a.number);
      info.appendChild(num);
      var btn = el("button", "copy-btn", "복사");
      btn.type = "button";
      btn.addEventListener("click", function () { copy(a.bank + " " + a.number.replace(/\D/g, "") + " " + a.name, a.role + " " + a.name + "님 계좌번호가 복사되었습니다"); });
      r.appendChild(info);
      r.appendChild(btn);
      inner.appendChild(r);
    });
    card.querySelector(".acc-body").appendChild(inner);
    var hd = card.querySelector(".acc-head");
    hd.addEventListener("click", function () {
      var open = card.classList.toggle("open");
      hd.setAttribute("aria-expanded", String(open));
    });
  });

  // ── 엔딩 크레딧 ──
  var roll = $("#creditsRoll");
  (W.credits || []).forEach(function (c, i) {
    var dt = el("dt", null, c[0]), dd = el("dd", null, c[1]);
    dt.style.setProperty("--i", i);
    dd.style.setProperty("--i", i);
    roll.appendChild(dt);
    roll.appendChild(dd);
  });
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { $("#credits").classList.add("in"); cio.disconnect(); }
    }, { threshold: 0.35 });
    cio.observe($("#credits"));
  } else $("#credits").classList.add("in");

  // ── 공유: 카카오톡 / 링크 복사 / 예식 정보 이미지 ──
  var shareUrl = location.href.split(/[?#]/)[0];
  var shareTitle = W.groom.name + " & " + W.bride.name + " 결혼합니다";
  var shareText = W.dateKo + "\n" + v.name + " " + v.hall;
  function absUrl(p) { return new URL(p, shareUrl).href; }
  function loadKakao() {
    return new Promise(function (resolve, reject) {
      if (window.Kakao) return resolve(window.Kakao);
      var s = document.createElement("script");
      s.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js";
      s.crossOrigin = "anonymous";
      s.onload = function () { resolve(window.Kakao); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  $("#shareKakao").addEventListener("click", function () {
    if (W.kakaoKey) {
      loadKakao().then(function (K) {
        if (!K.isInitialized()) K.init(W.kakaoKey);
        K.Share.sendDefault({
          objectType: "feed",
          content: {
            title: shareTitle, description: shareText.replace("\n", " · "),
            imageUrl: absUrl(W.cover), link: { mobileWebUrl: shareUrl, webUrl: shareUrl },
          },
          buttons: [{ title: "청첩장 보기", link: { mobileWebUrl: shareUrl, webUrl: shareUrl } }],
        });
      }).catch(function () { toast("카카오톡 공유를 불러오지 못했어요"); });
    } else if (navigator.share) {
      // 카카오 키가 없으면 휴대폰 기본 공유창 (여기서 카카오톡 선택 가능)
      navigator.share({ title: shareTitle, text: shareText, url: shareUrl }).catch(function () {});
    } else copy(shareUrl, "링크가 복사되었습니다. 카카오톡에 붙여 넣어 주세요");
  });
  $("#shareLink").addEventListener("click", function () { copy(shareUrl, "청첩장 링크가 복사되었습니다"); });

  // 예식 정보 한 장 이미지 (1080×1920, 앨범 저장용)
  function loadImg(src) {
    return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = src; });
  }
  // 예식 정보 이미지: 흰 사진 카드 한 장 (위: 날짜·TO BE WED·시간 / 사진 / 아래: 예식 정보 + 큰 날짜 + 이름)
  function buildInfoImage() {
    var EN = '"Cormorant Garamond"', KO = "Eulyoo1945";
    return Promise.all([
      loadImg(W.infoImage || W.cover),
    ].concat(["400 40px " + EN, "600 40px " + EN, "400 40px " + KO, "60px Parisienne"].map(function (f) {
      return document.fonts.load(f).catch(function () {}); // 글씨체 하나 못 불러와도 이미지는 만들기
    }))).then(function (r) {
      var im = r[0], Wd = 1080, Ht = 1920, m = 64, c = document.createElement("canvas");
      c.width = Wd; c.height = Ht;
      var x = c.getContext("2d");
      var ink = "#211e1b", soft = "#6f6760";
      // 글자 사이를 띄워서 쓰기 (align: left / center / right)
      var spaced = function (t, px, y, sp, align) {
        var ch = t.split(""), w = sp * (ch.length - 1);
        ch.forEach(function (k) { w += x.measureText(k).width; });
        if (align === "center") px -= w / 2; else if (align === "right") px -= w;
        x.textAlign = "left";
        ch.forEach(function (k) { x.fillText(k, px, y); px += x.measureText(k).width + sp; });
      };
      x.fillStyle = "#fbfaf7"; x.fillRect(0, 0, Wd, Ht);
      // 맨 위 한 줄
      var MON3 = EN_MON[M].slice(0, 3).toUpperCase();
      var hh = (h % 12) || 12, ampm = h < 12 ? "AM" : "PM", tm = hh + ":" + pad(mi) + " " + ampm;
      x.fillStyle = ink; x.font = "600 25px " + EN;
      spaced(D + " " + MON3 + " " + Y, m, 82, 2, "left");
      spaced("TO BE WED", Wd / 2, 82, 4, "center");
      spaced(tm, Wd - m, 82, 2, "right");
      // 사진
      var py = 112, pw = Wd - 2 * m, ph = 1260;
      var sc = Math.max(pw / im.naturalWidth, ph / im.naturalHeight), sw = pw / sc, sh = ph / sc;
      var fy = W.infoImageY != null ? W.infoImageY : 0.3; // 사진을 위아래 어디서 자를지 (0 = 맨 위 ~ 1 = 맨 아래)
      x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * fy, sw, sh, m, py, pw, ph);
      var y0 = py + ph;
      x.fillStyle = ink; x.font = "600 19px " + EN;
      spaced("WE INVITE YOU TO THE CEREMONY", m, y0 + 42, 3, "left");
      x.fillStyle = "#d9d2c7"; x.fillRect(m, y0 + 68, pw, 2);
      // 왼쪽: 예식 정보
      x.textAlign = "left"; x.fillStyle = ink;
      x.font = "600 42px " + EN; spaced("WEDDING DAY!", m, y0 + 140, 1, "left");
      x.font = "400 36px " + EN; x.textAlign = "left";
      x.fillText(Y + ". " + (M + 1) + ". " + D + ".  " + EN_DOW[dow].toUpperCase() + "  " + tm, m, y0 + 194);
      x.font = "400 31px " + KO; x.fillText(v.name + " " + v.hall, m, y0 + 248);
      x.fillStyle = soft; x.font = "400 25px " + KO;
      x.fillText(v.address.replace(/\s*샹제리제센터.*$/, "") + " · 선릉역 1번 출구 앞", m, y0 + 292);
      // 오른쪽: 큰 날짜
      x.fillStyle = ink; x.textAlign = "right"; x.font = "400 104px " + EN;
      x.fillText(EN_MON[M].slice(0, 3), Wd - m, y0 + 176);
      x.fillText(String(D), Wd - m - 44, y0 + 280);
      // 이름
      var names = W.infoNames || (W.groom.en + " & " + W.bride.en).toUpperCase();
      x.fillStyle = ink; var fs = 80;
      do { x.font = "400 " + fs + "px " + EN; fs -= 2; } while (x.measureText(names).width + 3 * names.length > pw && fs > 40);
      spaced(names, Wd / 2, y0 + 420, 3, "center");
      // 주소(링크)
      x.fillStyle = "#a39a90"; x.font = "600 22px " + EN;
      spaced(shareUrl.replace(/^https?:\/\//, "").replace(/\/$/, "").toUpperCase(), Wd / 2, Ht - 48, 4, "center");
      return new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.92); });
    });
  }
  // 미리보기: 공유 섹션 근처에 오면 한 번 만들어 두고, 저장할 때도 그 이미지를 그대로 씀
  var infoBlob = null, infoBuilding = null;
  function getInfoImage() {
    if (infoBlob) return Promise.resolve(infoBlob);
    if (!infoBuilding) infoBuilding = buildInfoImage().then(function (b) { infoBlob = b; return b; });
    return infoBuilding;
  }
  var pv = $("#infoPreview");
  if ("IntersectionObserver" in window) {
    var pio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      pio.disconnect();
      getInfoImage().then(function (b) { pv.querySelector("img").src = URL.createObjectURL(b); pv.hidden = false; }).catch(function () {});
    }, { rootMargin: "400px" });
    pio.observe(pv.parentNode);
  }
  pv.addEventListener("click", function () { store.set("info-saved", "1"); pv.classList.remove("nudge"); $("#shareImage").click(); });
  // 아직 눌러 보지 않은 하객에게: 미리보기가 화면에 들어오면 한 번 흔들어서 눌러 볼 수 있다는 걸 알림
  if (!store.get("info-saved") && "IntersectionObserver" in window) {
    var nudgeIo = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting || pv.hidden) return;
      nudgeIo.disconnect();
      pv.classList.add("nudge");
    }, { threshold: 0.7 });
    var waitPv = setInterval(function () { if (!pv.hidden) { clearInterval(waitPv); nudgeIo.observe(pv); } }, 300);
  }

  var saveModal = $("#saveModal");
  var closeSave = function () { saveModal.hidden = true; document.body.style.overflow = ""; };
  saveModal.querySelector("[data-close]").addEventListener("click", closeSave);
  saveModal.addEventListener("click", function (e) { if (e.target === saveModal) closeSave(); });
  $("#saveBtn").addEventListener("click", function () { setTimeout(function () { toast("갤러리의 'Download' 앨범에 저장됐어요"); }, 400); });
  $("#shareImage").addEventListener("click", function () {
    store.set("info-saved", "1");
    var btn = this;
    btn.disabled = true;
    getInfoImage().then(function (blob) {
      var name = "wedding_" + Y + pad(M + 1) + pad(D) + ".jpg";
      var file = new File([blob], name, { type: "image/jpeg" });
      // 아이폰: 공유창의 '이미지 저장'으로 앨범에 바로 저장
      if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: shareTitle }).catch(function () {});
      }
      // 안드로이드: 공유창에 '이미지 저장'이 없어서, 이미지 창을 띄우고 '갤러리에 저장'(다운로드 → 갤러리 Download 앨범)
      // 카톡 브라우저 등에서 다운로드가 막히면 사진을 길게 눌러 저장할 수 있게 data URL 이미지로 보여 줌
      if (isAndroid) {
        return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(blob); })
          .then(function (dataUrl) {
            $("#saveImg").src = dataUrl;
            var sb = $("#saveBtn");
            sb.href = dataUrl; sb.download = name;
            saveModal.hidden = false; document.body.style.overflow = "hidden";
          });
      }
      // PC: 파일 다운로드
      var a = el("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      toast("이미지가 저장되었습니다");
    }).catch(function () { toast("이미지를 만들지 못했어요"); })
      .finally(function () { btn.disabled = false; });
  });

  // ── 배경음악 ──
  // 브라우저는 소리 있는 자동재생을 막기 때문에, 바로 재생을 시도하고
  // 막히면 하객이 화면의 빈 곳을 처음 터치하는 순간 재생을 시작한다 (사진·버튼 등 의도가 있는 누름은 제외).
  var audio = $("#bgm"), bgmBtn = $("#bgmBtn"), userMuted = false;
  var bannerShown = false;
  var bgmHint = $("#bgmHint");
  var feedBgm = $("#feedBgm");
  function setPlaying(on) {
    bgmBtn.classList.toggle("playing", on);
    feedBgm.classList.toggle("playing", on);
    if (on) bgmHint.hidden = true;
    // 처음 재생될 때 한 번만 위쪽에 안내 띠를 보여 줌
    if (on && !bannerShown) {
      bannerShown = true;
      var bn = $("#bgmBanner");
      bn.classList.add("show");
      setTimeout(function () { bn.classList.remove("show"); }, 3500);
    }
  }
  function tryPlay() {
    if (userMuted || !audio.src) return Promise.resolve(false);
    var pr = audio.play();
    return pr && pr.then ? pr.then(function () { setPlaying(true); return true; }, function () { return false; }) : Promise.resolve(true);
  }
  var unlockEvents = ["pointerdown", "touchend", "click"];
  var INTENT = "a, button, input, textarea, select, label, summary, [role='button'], [role='tab'], #kmap, #gallery, #feed, #lightbox, .modal, .acc-card, .chips";
  function stopUnlock() { unlockEvents.forEach(function (ev) { document.removeEventListener(ev, unlock, true); }); }
  function unlock(e) {
    // 음악 버튼을 누른 경우는 버튼이 직접 처리 (여기서도 재생하면 버튼이 곧바로 다시 꺼 버림)
    if (e && e.target && bgmBtn.contains(e.target)) return;
    // 의도가 있는 누름(사진·버튼·링크·입력칸·지도·팝업 등)에는 음악을 켜지 않음. 빈 곳을 터치했을 때만 켬
    if (e && e.target && e.target.closest && e.target.closest(INTENT)) return;
    tryPlay().then(function (ok) {
      if (ok || userMuted) stopUnlock();
    });
  }
  if (W.bgm) {
    audio.src = W.bgm;
    audio.volume = 0.6;
    audio.addEventListener("error", function () { bgmBtn.hidden = true; });
    audio.addEventListener("canplay", function () { bgmBtn.hidden = false; }, { once: true });
    audio.addEventListener("play", function () { setPlaying(true); });
    audio.addEventListener("pause", function () { setPlaying(false); });
    tryPlay().then(function (ok) {
      if (ok) return;
      unlockEvents.forEach(function (ev) { document.addEventListener(ev, unlock, true); });
      // 자동재생이 막힘 → 음악 버튼 옆에 '♪ 화면을 터치하면 음악이 나와요' 안내 (재생되거나 끄면 사라짐)
      var showHint = function () { if (audio.paused && !userMuted) bgmHint.hidden = false; };
      if (!bgmBtn.hidden) showHint(); else audio.addEventListener("canplay", showHint, { once: true });
    });
    bgmHint.addEventListener("click", function (e) {
      e.stopPropagation();
      userMuted = false; stopUnlock(); bgmHint.hidden = true;
      audio.play().catch(function () {});
    });
    // 피드 위쪽 막대의 음악 버튼 = 본문 음악 버튼과 똑같이 동작
    audio.addEventListener("canplay", function () { feedBgm.hidden = false; }, { once: true });
    feedBgm.addEventListener("click", function (e) { e.stopPropagation(); bgmBtn.click(); });
    bgmBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (audio.paused) { userMuted = false; stopUnlock(); audio.play().catch(function () {}); }
      else { userMuted = true; stopUnlock(); audio.pause(); }
      bgmHint.hidden = true;
    });
    var wasPlaying = false;
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { wasPlaying = !audio.paused; audio.pause(); }
      else if (wasPlaying && !userMuted) audio.play().catch(function () {});
    });
  }

  // ── Apps Script 호출 (text/plain JSON → CORS preflight 없이 보내고 응답도 읽음) ──
  function callScript(payload) {
    return fetch(W.appsScriptUrl, { method: "POST", body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (!res || !res.ok) throw new Error((res && res.error) || "failed"); return res; });
  }

  // ── 참석 여부 (구글 시트) ──
  var modal = $("#rsvpModal"), form = $("#rsvpForm"), err = $("#rsvpErr"), count = 1;
  function openRsvp() { modal.hidden = false; document.body.style.overflow = "hidden"; }
  function closeRsvp() { modal.hidden = true; document.body.style.overflow = ""; }
  $("#rsvpOpen").addEventListener("click", openRsvp);
  modal.querySelector("[data-close]").addEventListener("click", closeRsvp);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeRsvp(); });
  $("#rsvpLater").addEventListener("click", function () {
    var t = new Date(); t.setHours(24, 0, 0, 0);
    store.set("rsvp-hide-until", String(t.getTime()));
    closeRsvp();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!modal.hidden) closeRsvp();
    if (!lb.hidden) closeLb();
  });
  function syncAttend() {
    var a = form.attend.value;
    $$("[data-when-attend]").forEach(function (f) { f.hidden = a === "불참"; });
  }
  $$("input[name=attend]").forEach(function (r) { r.addEventListener("change", syncAttend); });
  $$(".stepper button").forEach(function (b) {
    b.addEventListener("click", function () {
      count = Math.min(10, Math.max(1, count + Number(b.dataset.step)));
      $("#rsvpCount").textContent = count;
    });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    err.textContent = "";
    var name = form.name.value.trim();
    if (!form.side.value) return (err.textContent = "신랑측 / 신부측을 선택해 주세요.");
    if (!form.attend.value) return (err.textContent = "참석 여부를 선택해 주세요.");
    if (!name) { form.name.focus(); return (err.textContent = "성함을 입력해 주세요."); }
    var attending = form.attend.value === "참석";
    var data = {
      side: form.side.value,
      attend: form.attend.value,
      name: name,
      count: attending ? count : 0,
      meal: attending ? (form.meal.value || "미정") : "",
      phone: form.phone.value.trim(),
      message: form.message.value.trim(),
    };
    if (!W.appsScriptUrl) {
      console.info("[RSVP 미연결] 전송될 데이터:", data);
      return (err.textContent = "아직 구글 시트가 연결되지 않았어요. (config.js 의 appsScriptUrl)");
    }
    var btn = form.querySelector(".modal-submit");
    btn.disabled = true;
    btn.textContent = "전달 중…";
    data.type = "rsvp";
    callScript(data)
      .then(function () {
        store.set("rsvp-done", "1");
        form.reset();
        count = 1;
        $("#rsvpCount").textContent = "1";
        syncAttend();
        closeRsvp();
        toast("참석 의사가 전달되었습니다. 감사합니다 ♥");
      })
      .catch(function () { err.textContent = "전송에 실패했어요. 잠시 후 다시 시도해 주세요."; })
      .finally(function () { btn.disabled = false; btn.textContent = "전달하기"; });
  });
  var hideUntil = Number(store.get("rsvp-hide-until") || 0);
  if (W.rsvpPopup && !/[?&]nopop\b/.test(location.search) && !store.get("rsvp-done") && Date.now() > hideUntil && wd.getTime() > Date.now()) {
    setTimeout(openRsvp, 1800);
  }

  // ── 사진 올리기 (Apps Script → 내 구글 드라이브 폴더) ──
  // 하객은 드라이브 폴더를 보지 못하고, 페이지에서 고른 사진만 전달된다.
  var MAX_FILES = 30, MAX_EDGE = 2400;
  var snapModal = $("#snapModal"), snapInput = $("#snapInput"), snapGrid = $("#snapGrid");
  var snapErr = $("#snapErr"), snapSend = $("#snapSend"), snapBar = $("#snapProgress");
  var picked = [], uploading = false;
  if (W.photoUpload) $("#snapSec").hidden = false;
  $("#snapBtn").addEventListener("click", function () { snapInput.click(); });
  $("#snapAdd").addEventListener("click", function () { snapInput.click(); });
  snapInput.addEventListener("change", function () {
    var files = Array.prototype.slice.call(snapInput.files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name); });
    snapInput.value = "";
    if (!files.length) return;
    var room = MAX_FILES - picked.length;
    if (files.length > room) toast("한 번에 " + MAX_FILES + "장까지 올릴 수 있어요");
    files.slice(0, room).forEach(function (f) { picked.push({ file: f, url: URL.createObjectURL(f), state: "" }); });
    renderSnaps();
    snapModal.hidden = false;
    document.body.style.overflow = "hidden";
  });
  function renderSnaps() {
    snapGrid.innerHTML = "";
    picked.forEach(function (p, i) {
      var d = el("div", p.state);
      d.style.setProperty("--tilt", [-3, 2.5, -1.5, 3, -2.5, 1.5][i % 6] + "deg"); // 폴라로이드처럼 조금씩 다르게 기울임
      var im = el("img");
      im.src = p.url;
      d.appendChild(im);
      if (!uploading && p.state !== "done") {
        var x = el("button", null, "×");
        x.type = "button";
        x.setAttribute("aria-label", "빼기");
        x.addEventListener("click", function () { URL.revokeObjectURL(p.url); picked.splice(i, 1); renderSnaps(); });
        d.appendChild(x);
      }
      snapGrid.appendChild(d);
    });
    var left = picked.filter(function (p) { return p.state !== "done"; }).length;
    $("#snapCountText").textContent = picked.length ? "선택한 사진 " + picked.length + "장" : "올릴 사진을 골라 주세요.";
    snapSend.textContent = left ? left + "장 올리기" : "올리기";
    snapSend.disabled = uploading || !left;
    $("#snapAdd").hidden = uploading || picked.length >= MAX_FILES;
  }
  function closeSnap() {
    if (uploading) return;
    snapModal.hidden = true;
    document.body.style.overflow = "";
    picked.forEach(function (p) { URL.revokeObjectURL(p.url); });
    picked = [];
    snapErr.textContent = "";
    snapBar.hidden = true;
  }
  snapModal.querySelector("[data-close]").addEventListener("click", closeSnap);
  snapModal.addEventListener("click", function (e) { if (e.target === snapModal) closeSnap(); });

  // 비슷한 사진 비교용 '비교값': 64×64 로 줄인 뒤 4×4 칸 평균 밝기 → 16×16(256바이트) → base64
  function lookSig(img) {
    try {
      var c = document.createElement("canvas"); c.width = c.height = 64;
      var g = c.getContext("2d"); g.drawImage(img, 0, 0, 64, 64);
      var px = g.getImageData(0, 0, 64, 64).data, s = "";
      for (var by = 0; by < 16; by++) for (var bx = 0; bx < 16; bx++) {
        var t = 0;
        for (var y = by * 4; y < by * 4 + 4; y++) for (var x = bx * 4; x < bx * 4 + 4; x++) {
          var i = (y * 64 + x) * 4; t += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        }
        s += String.fromCharCode(Math.round(t / 16));
      }
      return btoa(s);
    } catch (e) { return ""; }
  }

  // 휴대폰 원본은 5~10MB 라 그대로 보내면 느리고 한도에 걸림 → 긴 변 2400px JPEG 로 줄여서 보냄
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(img.src);
        // 원본용(긴 변 2400px)과 사진 벽 공개용 썸네일(긴 변 600px)을 같이 만듦
        var draw = function (edge, q) {
          var s = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas");
          c.width = Math.round(img.naturalWidth * s);
          c.height = Math.round(img.naturalHeight * s);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL("image/jpeg", q).split(",")[1];
        };
        resolve({ data: draw(MAX_EDGE, 0.88), thumb: draw(600, 0.82), sig: lookSig(img) });
      };
      img.onerror = function () { reject(new Error("decode")); };
      img.src = URL.createObjectURL(file);
    });
  }
  snapSend.addEventListener("click", function () {
    if (!W.appsScriptUrl) { snapErr.textContent = "아직 사진 저장소가 연결되지 않았어요. (config.js 의 appsScriptUrl)"; return; }
    var queue = picked.filter(function (p) { return p.state !== "done"; });
    if (!queue.length) return;
    uploading = true;
    snapErr.textContent = "";
    snapBar.hidden = false;
    var bar = snapBar.querySelector("span"), total = queue.length, n = 0, okCount = 0;
    var uploader = $("#snapName").value.trim();
    bar.style.width = "4%";
    renderSnaps();
    snapSend.textContent = "올리는 중… 0/" + total;
    (function next() {
      if (n >= total) {
        uploading = false;
        var failed = total - okCount;
        renderSnaps();
        if (failed) snapErr.textContent = failed + "장을 올리지 못했어요. 다시 눌러 주세요.";
        else { closeSnap(); toast("사진 " + okCount + "장이 전달되었습니다. 감사합니다 ♥"); }
        if (okCount) loadWall(); // 방금 올린 사진이 벽 맨 앞에 보이게
        return;
      }
      var p = queue[n];
      shrink(p.file)
        .then(function (img) {
          var body = { type: "photo", uploader: uploader, filename: p.file.name, data: img.data, thumb: img.thumb, sig: img.sig };
          return callScript(body).catch(function () { return callScript(body); });
        })
        .then(function () { p.state = "done"; okCount++; }, function () { p.state = "fail"; })
        .then(function () {
          n++;
          bar.style.width = Math.round((n / total) * 100) + "%";
          renderSnaps();
          if (n < total) snapSend.textContent = "올리는 중… " + n + "/" + total;
          next();
        });
    })();
  });

  // ── 하객 사진 벽 (폴라로이드) ──
  // 서버 photo_list(최신순, 숨김 제외)를 받아 최근 20장(5장×4줄)을 먼저, 나머지는 '펼쳐보기'로
  var wall = $("#snapWall"), wallMore = $("#snapWallMore"), wallLess = $("#snapWallLess"), wallView = $("#wallView");
  var WALL_FIRST = 20, wallItems = [], wallShown = WALL_FIRST, wallLoading = false;
  function renderWall() {
    wall.innerHTML = "";
    wallItems.slice(0, wallShown).forEach(function (it, i) {
      var b = el("button", "polaroid");
      b.type = "button";
      // 사진마다 살짝 다른 기울기 (id 로 정해서 새로고침해도 같은 모양)
      var h = 0;
      for (var k = 0; k < it.id.length; k++) h = (h * 31 + it.id.charCodeAt(k)) % 997;
      b.style.setProperty("--tilt", ((h % 5) - 2) * 0.5 + "deg"); // -1° ~ 1°
      var im = el("img");
      im.src = it.thumb; im.loading = i < 6 ? "eager" : "lazy"; im.alt = (it.name || "하객") + "님이 올린 사진";
      im.referrerPolicy = "no-referrer";
      im.addEventListener("error", function () { b.hidden = true; }); // 깨진 썸네일은 숨김
      b.appendChild(im);
      var label = ""; // 이름은 표시하지 않음 (아래 여백만)
      b.appendChild(el("span", "polaroid-name", label));
      b.addEventListener("click", function () {
        wallView.querySelector("img").src = it.thumb;
        wallView.querySelector(".polaroid-name").textContent = label;
        wallView.hidden = false;
        document.body.style.overflow = "hidden";
      });
      wall.appendChild(b);
    });
    // 펼쳐보기: 누를 때마다 4줄(20장)씩, 버튼엔 이번에 새로 보일 장수. 한 번이라도 펼치면 옆에 '접기'
    var left = wallItems.length - wallShown;
    wallMore.hidden = left <= 0;
    wallMore.textContent = "⌄ 펼쳐보기 (" + Math.min(WALL_FIRST, left) + "장 더)";
    wallLess.hidden = wallShown <= WALL_FIRST || wallItems.length <= WALL_FIRST;
  }
  // 사진 고르기: 올린 사람마다 최소 1장은 꼭 보이게 하고, 남은 자리는 전체 사진에서 랜덤.
  // (이름 없이 올린 사진은 '이름 없음' 한 사람으로 묶음) 처음 보이는 칸 안에서는 다시 섞어서,
  // 두 사람이 비슷하게 올렸으면 거의 반반씩 섞여 나옴. 들어올 때마다 바뀜
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // 라운드 로빈 + 최신성 우선:
  //  - 1바퀴: 모든 사람 1장씩 → 2바퀴: 각자 2번째 … (두 사람이 비슷하게 올리면 정확히 반반)
  //  - 각 사람 사진은 최근에 올린 것부터
  //  - 한 바퀴 안에서는 가장 최근에 올린 사람부터 (사람이 칸보다 많으면 최근 사람이 먼저 자리를 받음)
  //  - 화면에선 페이지(20장)마다 섞어서 같은 사람 사진이 줄지어 붙지 않게
  function spreadByUploader(items) {
    var groups = {}, keys = [];
    items.forEach(function (it) {
      var k = (it.name || "").trim(); // "" = 이름 없음 (한 사람으로)
      if (!groups[k]) { groups[k] = []; keys.push(k); }
      groups[k].push(it);
    });
    keys.forEach(function (k) { groups[k].sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }); });
    keys.sort(function (a, b) { return (groups[b][0].ts || 0) - (groups[a][0].ts || 0); });
    var seq = [];
    for (var round = 0, more = true; more; round++) {
      more = false;
      keys.forEach(function (k) { if (groups[k][round]) { seq.push(groups[k][round]); more = true; } });
    }
    var out = [];
    for (var i = 0; i < seq.length; i += WALL_FIRST) out = out.concat(shuffle(seq.slice(i, i + WALL_FIRST)));
    return out;
  }
  // 거의 같은 사진(연사 등)은 한 장만: 같은 사람이 10분 안에 올린 사진끼리만 비교해서
  // (다른 하객이 같은 장면을 찍은 사진은 그대로 둠) 최근 것을 남기고 닮은 것은 뺌.
  // 닮음 = 16×16 밝기의 상관계수(위아래·좌우 2칸까지 어긋남 허용) 0.80 이상. 비교값 없는 사진은 그대로.
  var LOOKALIKE = 0.8, SAME_BATCH_MS = 10 * 60 * 1000;
  function sigBytes(b64) {
    try { var s = atob(b64); if (s.length !== 256) return null; var a = new Array(256); for (var i = 0; i < 256; i++) a[i] = s.charCodeAt(i); return a; } catch (e) { return null; }
  }
  function lookAlike(a, b) {
    var best = -1;
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
      var n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
      for (var y = Math.max(0, -dy); y < Math.min(16, 16 - dy); y++) for (var x = Math.max(0, -dx); x < Math.min(16, 16 - dx); x++) {
        var p = a[y * 16 + x], q = b[(y + dy) * 16 + x + dx];
        n++; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q;
      }
      var va = saa - sa * sa / n, vb = sbb - sb * sb / n;
      var r = (sab - sa * sb / n) / Math.sqrt(va * vb + 1e-9);
      if (r > best) best = r;
    }
    return best >= LOOKALIKE;
  }
  function dropLookalikes(items) {
    var kept = [];
    items.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).forEach(function (it) {
      var sg = it.sig ? sigBytes(it.sig) : null;
      var who = (it.name || "").trim();
      var dup = sg && kept.some(function (k) {
        return k.sg && k.who === who && Math.abs((k.it.ts || 0) - (it.ts || 0)) <= SAME_BATCH_MS && lookAlike(sg, k.sg);
      });
      if (!dup) kept.push({ it: it, sg: sg, who: who });
    });
    return kept.map(function (k) { return k.it; });
  }
  function loadWall() {
    if (!W.appsScriptUrl || wallLoading) return;
    wallLoading = true;
    callScript({ type: "photo_list" })
      .then(function (res) { wallItems = spreadByUploader(dropLookalikes(res.items || [])); renderWall(); })
      .catch(function () {})
      .finally(function () { wallLoading = false; });
  }
  wallMore.addEventListener("click", function () {
    wallShown = Math.min(wallItems.length, wallShown + WALL_FIRST);
    renderWall();
  });
  wallLess.addEventListener("click", function () {
    wallShown = WALL_FIRST;
    renderWall();
    $("#snapSec").scrollIntoView({ behavior: "smooth" });
  });
  var closeWallView = function () { wallView.hidden = true; document.body.style.overflow = ""; };
  wallView.querySelector(".lb-close").addEventListener("click", closeWallView);
  wallView.addEventListener("click", function (e) { if (e.target === wallView) closeWallView(); });
  if (W.photoUpload && "IntersectionObserver" in window) {
    var wio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { loadWall(); wio.disconnect(); } }, { rootMargin: "500px" });
    wio.observe($("#snapSec"));
  } else if (W.photoUpload) loadWall();

  // ── 방명록 (말풍선, 구글 시트 '방명록' 탭) ──
  if (W.appsScriptUrl && W.guestbook !== false) {
    $("#guestbookSec").hidden = false;
    var gbList = $("#gbList"), gbMore = $("#gbMore"), gbErr = $("#gbErr"), gbForm = $("#gbForm");
    var gbItems = [], gbShown = 10, gbLoaded = false;
    var renderGb = function () {
      gbList.innerHTML = "";
      if (!gbItems.length) { gbList.appendChild(el("li", "gb-empty", "첫 번째 축하 메시지를 남겨 주세요 🤍")); gbMore.hidden = true; return; }
      gbItems.slice(0, gbShown).forEach(function (it) {
        var li = el("li");
        li.appendChild(el("p", "gb-name", it.name));
        li.appendChild(el("p", "gb-msg", it.message));
        var del = el("button", "gb-del", "×");
        del.type = "button";
        del.setAttribute("aria-label", it.name + "님 메시지 삭제");
        del.addEventListener("click", function () {
          if (li.querySelector(".gb-delform")) return;
          var df = el("form", "gb-delform"), pw = el("input"), ok = el("button", null, "삭제");
          pw.type = "password"; pw.placeholder = "작성 시 비밀번호"; ok.type = "submit";
          df.appendChild(pw); df.appendChild(ok); li.appendChild(df); pw.focus();
          df.addEventListener("submit", function (e) {
            e.preventDefault();
            ok.disabled = true;
            callScript({ type: "gb_delete", id: it.id, password: pw.value })
              .then(function () {
                gbItems = gbItems.filter(function (x) { return x.id !== it.id; });
                renderGb();
                toast("메시지가 삭제되었습니다");
              })
              .catch(function (er) { toast(/wrong/.test(er.message) ? "비밀번호가 맞지 않아요" : "삭제하지 못했어요"); ok.disabled = false; });
          });
        });
        li.appendChild(del);
        gbList.appendChild(li);
      });
      gbMore.hidden = gbItems.length <= gbShown;
    };
    var loadGb = function () {
      gbLoaded = true;
      gbList.innerHTML = "";
      gbList.appendChild(el("li", "gb-empty", "메시지를 불러오는 중…"));
      callScript({ type: "gb_list" })
        .then(function (res) { gbItems = res.items || []; renderGb(); })
        .catch(function () { gbList.innerHTML = ""; gbList.appendChild(el("li", "gb-empty", "방명록을 불러오지 못했어요.")); });
    };
    // 페이지를 열자마자 미리 불러오기 (내려왔을 때 이미 보이게)
    loadGb();
    gbMore.addEventListener("click", function () { gbShown += 10; renderGb(); });
    gbForm.gbmsg.addEventListener("input", function () { $("#gbLeft").textContent = 40 - Array.from(gbForm.gbmsg.value).length; });
    gbForm.addEventListener("submit", function (e) {
      e.preventDefault();
      gbErr.textContent = "";
      var name = gbForm.gbname.value.trim(), pw = gbForm.gbpw.value, msg = gbForm.gbmsg.value.trim();
      if (!name) return (gbErr.textContent = "이름을 입력해 주세요.");
      if (pw.length < 4) return (gbErr.textContent = "비밀번호를 4자 이상 입력해 주세요. (삭제할 때 필요해요)");
      if (!msg) return (gbErr.textContent = "메시지를 입력해 주세요.");
      var b = gbForm.querySelector(".gb-submit");
      b.disabled = true;
      callScript({ type: "gb_add", name: name, password: pw, message: msg })
        .then(function (res) {
          gbItems.unshift(res.item);
          renderGb();
          gbForm.gbmsg.value = "";
          $("#gbLeft").textContent = "40";
          toast("축하 메시지가 등록되었습니다 💌");
        })
        .catch(function () { gbErr.textContent = "등록에 실패했어요. 잠시 후 다시 시도해 주세요."; })
        .finally(function () { b.disabled = false; });
    });
  }

  // ── 스크롤 등장 ──
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.1 });
    $$(".reveal").forEach(function (n) { io.observe(n); });
  } else $$(".reveal").forEach(function (n) { n.classList.add("in"); });
})();
