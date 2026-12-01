/* Naturally Wyld MCC exit-intent popup — preview only. No libraries.
   Offer: pick any 3 shades for $30 (existing PICK3 + LPSHIP. codes), bestsellers pre-selected.
   Mobile triggers: fast scroll-up + return-to-top + idle. No back-button / history hijack.
   Gates: never in first 10s, once per session, 7-day quiet after close, never after checkout click
   or over an open dialog. Kill switch: ?nopopup=1 or window.NWEX_POPUP_ENABLED=false. */
(function(){
  "use strict";
  if (window.NWEX_POPUP_ENABLED === false) return;
  if (/(?:^|[?&])nopopup=1(?:&|$)/.test(location.search)) return;

  var CDN = "https://cdn.shopify.com/s/files/1/0640/4977/4849/files/";
  var SHADES = [
    { name:"Hazelnut",       id:"hazelnut",  img: CDN+"Naturally_wyld_multistick_tin_Hazelnut.png?v=1750713545",          variant:"46414555447553", best:true },
    { name:"Dusty Rose",     id:"dusty",     img: CDN+"dusty-rose-fruit-pigmented-cream-texture-swatch.png?v=1780344712", variant:"49221576950017" },
    { name:"Cherry Blossom", id:"cherry",    img: CDN+"Naturally_wyld_multistick_tin_Cherry_Blossom.png?v=1750713733",    variant:"46414557905153" },
    { name:"Raspberry Kiss", id:"raspberry", img: CDN+"Naturally_wyld_multistick_tin_Hazelnut_1.png?v=1750713242",        variant:"46414549942529", best:true },
    { name:"Sugar Plum",     id:"plum",      img: CDN+"sugar-plum-fruit-pigmented-cream-texture-swatch.png?v=1780344712", variant:"49221578391809" },
    { name:"Rosewood",       id:"rosewood",  img: CDN+"Naturally_wyld_multistick_tin_Rosewood.png?v=1750712605",          variant:"46414122057985" },
    { name:"Fallen Leaves",  id:"fallen",    img: CDN+"Naturally_wyld_multistick_tin_Fallen_Leaves.png?v=1750715241",     variant:"46414643724545", best:true },
    { name:"Chili Pepper",   id:"chili",     img: CDN+"Naturally_wyld_multistick_tin_1.png?v=1750715894",                 variant:"46414693204225" },
    { name:"Terracotta Sunset", id:"terra",  img: CDN+"Terracotta_Sunset_Naturally_Wyld_Colour_Swatch.png?v=1761427803",  variant:"46414696153345" },
    { name:"Sienna Clay",    id:"sienna",    img: CDN+"Naturally_wyld_multistick_tin_Sienna_Clay.png?v=1750714687",       variant:"46414575337729" }
  ];
  var BEST_IDS = SHADES.filter(function(s){ return s.best; }).map(function(s){ return s.id; });
  var PACK = "46636732252417";
  var CART = "https://naturallywyld.ca/cart/";
  /* Existing live codes. Do not create new discounts. Trailing period on LPSHIP. is the real code. */
  var PICK3 = "PICK3,LPSHIP.";
  var MAX = 3;
  var SS_SHOWN = "nwex_shown";
  var SS_ATC = "nwex_atc";
  var LS_UNTIL = "nwex_quiet_until";
  var QUIET_MS = 7 * 24 * 60 * 60 * 1000;
  var MIN_TIME = 10000;
  var MIN_SCROLL = 280;
  var MOUSE_TOP = 50;
  var IDLE_MS = 28000;
  var UP_VEL = -1.15;
  var TOP_ZONE = 560;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var start = Date.now();
  var open = false;
  var built = false;
  var selected = BEST_IDS.slice();
  var lastFocus = null;
  var lastY = window.pageYOffset || 0;
  var lastT = Date.now();
  var lastMouseY = 0;
  var lastMouseT = 0;
  var maxY = lastY;
  var idleTimer = null;
  var overlay, card, grid, cta, mailWrap, mailForm, mailDone;

  function ssGet(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }
  function ssSet(k,v){ try { sessionStorage.setItem(k,v); } catch(e){} }
  function quietUntil(){ try { return parseInt(localStorage.getItem(LS_UNTIL)||"0",10)||0; } catch(e){ return 0; } }
  function setQuiet(){ try { localStorage.setItem(LS_UNTIL, String(Date.now()+QUIET_MS)); } catch(e){} }

  function dialogOpen(){
    var cf = document.getElementById("cf");
    var lb = document.getElementById("lb");
    if (cf && cf.open) return true;
    if (lb && lb.open) return true;
    return false;
  }
  function scrolledEnough(){
    return maxY >= MIN_SCROLL || (window.pageYOffset||0) >= MIN_SCROLL;
  }
  function canShow(opts){
    opts = opts || {};
    if (open) return false;
    if (dialogOpen()) return false;
    if (ssGet(SS_ATC) === "1") return false;
    var path = location.pathname || "";
    if (path.indexOf("/cart") !== -1 || path.indexOf("/checkout") !== -1) return false;
    if (opts.force) return true;
    if (ssGet(SS_SHOWN) === "1") return false;
    if (Date.now() < quietUntil()) return false;
    if (Date.now() - start < MIN_TIME) return false;
    if (!scrolledEnough()) return false;
    return true;
  }

  function isBestSet(){
    if (selected.length !== MAX) return false;
    var a = selected.slice().sort().join(",");
    var b = BEST_IDS.slice().sort().join(",");
    return a === b;
  }
  function checkoutUrl(){
    if (isBestSet()) return CART + PACK + ":1?checkout";
    var parts = selected.map(function(id){
      var s = SHADES.filter(function(x){ return x.id === id; })[0];
      return s ? s.variant + ":1" : null;
    }).filter(Boolean);
    return CART + parts.join(",") + "?discount=" + encodeURIComponent(PICK3) + "&checkout";
  }
  function updateCta(){
    if (!cta) return;
    var n = selected.length;
    if (n === MAX){
      cta.removeAttribute("disabled");
      cta.textContent = isBestSet() ? "Get the bestseller pack — $30" : "Get my 3 tins — $30";
    } else {
      cta.setAttribute("disabled","disabled");
      var left = MAX - n;
      cta.textContent = left === 1 ? "Pick 1 more shade" : "Pick " + left + " more shades";
    }
    Array.prototype.forEach.call(grid.querySelectorAll(".nwex-shade"), function(btn){
      var id = btn.getAttribute("data-id");
      var on = selected.indexOf(id) !== -1;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (n === MAX && !on) btn.setAttribute("disabled","disabled");
      else btn.removeAttribute("disabled");
    });
  }
  function toggleShade(id){
    var i = selected.indexOf(id);
    if (i !== -1) selected.splice(i,1);
    else if (selected.length < MAX) selected.push(id);
    updateCta();
  }

  function build(){
    if (built) return;
    built = true;
    overlay = document.createElement("div");
    overlay.className = "nwex-overlay";
    overlay.id = "nwex-overlay";
    overlay.setAttribute("role","dialog");
    overlay.setAttribute("aria-modal","true");
    overlay.setAttribute("aria-labelledby","nwex-title");
    overlay.setAttribute("aria-hidden","true");
    overlay.innerHTML =
      '<div class="nwex-card" role="document">'+
        '<span class="nwex-handle" aria-hidden="true"></span>'+
        '<button class="nwex-close" type="button" aria-label="Close">&times;</button>'+
        '<p class="nwex-eye">Before you go</p>'+
        '<h2 class="nwex-title" id="nwex-title">Pick any 3 shades.<br><em>Just $30.</em></h2>'+
        '<p class="nwex-sub">You don&rsquo;t have to take our 3 bestsellers. Same price. <b>Free shipping.</b></p>'+
        '<p class="nwex-hint" id="nwex-hint">The bestsellers are picked for you. Tap a tin to swap it.</p>'+
        '<div class="nwex-grid" id="nwex-grid"></div>'+
        '<button class="nwex-cta" id="nwex-cta" type="button">Get the bestseller pack — $30</button>'+
        '<p class="nwex-note">Free shipping · Ships in 2–5 business days</p>'+
        '<a class="nwex-aov" id="nwex-aov" href="#buy">Want 5 colours + a free balm? It is $50, with free shipping.<span>Holiday Spice lip balm, with the $50 set of 5 colours</span></a>'+
        '<button class="nwex-mail-toggle" id="nwex-mail-toggle" type="button">Not ready? Email me a link.</button>'+
        '<div class="nwex-mail" id="nwex-mail" hidden>'+
          // TODO: wire this form to a Klaviyo list after Devon OKs. Do not connect live from the preview.
          '<form id="nwex-form" action="#TODO-Klaviyo-list-wiring" method="post">'+
            '<label class="visually-hidden" for="nwex-email" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">Email</label>'+
            '<input id="nwex-email" type="email" name="email" autocomplete="email" inputmode="email" required placeholder="Your email">'+
            '<button type="submit">Send me the link</button>'+
          '</form>'+
          '<p class="nwex-todo">Preview only. This form is not hooked up yet (TODO — needs Devon&rsquo;s OK to connect a list).</p>'+
          '<p class="nwex-mail-done" id="nwex-mail-done" hidden></p>'+
        '</div>'+
      '</div>';
    document.body.appendChild(overlay);
    card = overlay.querySelector(".nwex-card");
    grid = overlay.querySelector("#nwex-grid");
    cta = overlay.querySelector("#nwex-cta");
    mailWrap = overlay.querySelector("#nwex-mail");
    mailForm = overlay.querySelector("#nwex-form");
    mailDone = overlay.querySelector("#nwex-mail-done");

    SHADES.forEach(function(s){
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nwex-shade";
      btn.setAttribute("data-id", s.id);
      btn.setAttribute("aria-pressed","false");
      btn.setAttribute("aria-label", s.name);
      btn.innerHTML = '<span class="nwex-tin" aria-hidden="true"></span><span class="nwex-name">'+s.name+'</span>';
      btn.addEventListener("click", function(){ toggleShade(s.id); });
      grid.appendChild(btn);
    });

    overlay.querySelector(".nwex-close").addEventListener("click", function(){ hide(true); });
    overlay.addEventListener("click", function(e){ if (e.target === overlay) hide(true); });
    cta.addEventListener("click", function(){
      if (selected.length !== MAX) return;
      ssSet(SS_ATC, "1");
      setQuiet();
      window.location.href = checkoutUrl();
    });
    overlay.querySelector("#nwex-aov").addEventListener("click", function(e){
      e.preventDefault();
      hide(true);
      try { if (typeof set === "function") set(4); } catch(err){}
      var buy = document.getElementById("buy");
      if (buy) buy.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
    overlay.querySelector("#nwex-mail-toggle").addEventListener("click", function(){
      var on = mailWrap.hasAttribute("hidden");
      if (on) mailWrap.removeAttribute("hidden");
      else mailWrap.setAttribute("hidden","");
      this.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) {
        var inp = document.getElementById("nwex-email");
        if (inp) inp.focus();
      }
    });
    mailForm.addEventListener("submit", function(e){
      e.preventDefault();
      // TODO: wire to Klaviyo. Preview must not post to a live list.
      mailForm.setAttribute("hidden","");
      mailDone.hidden = false;
      mailDone.textContent = "Thanks — this is a preview, so your email was not saved.";
    });

    document.addEventListener("keydown", function(e){
      if (!open) return;
      if (e.key === "Escape"){ e.preventDefault(); hide(true); return; }
      if (e.key !== "Tab") return;
      var list = focusables();
      if (!list.length) return;
      var first = list[0], last = list[list.length-1];
      if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    });
  }

  function focusables(){
    if (!card) return [];
    return Array.prototype.filter.call(
      card.querySelectorAll("button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex='-1'])"),
      function(el){ return el.offsetParent !== null && !el.hasAttribute("hidden") && el.getAttribute("aria-hidden")!=="true"; }
    );
  }

  function loadTins(){
    Array.prototype.forEach.call(grid.querySelectorAll(".nwex-shade"), function(btn){
      var id = btn.getAttribute("data-id");
      var s = SHADES.filter(function(x){ return x.id === id; })[0];
      var tin = btn.querySelector(".nwex-tin");
      if (s && tin && !tin.style.backgroundImage) tin.style.backgroundImage = "url('"+s.img+"')";
    });
  }

  function show(opts){
    if (!canShow(opts||{})) return false;
    build();
    loadTins();
    selected = BEST_IDS.slice();
    if (mailWrap){ mailWrap.setAttribute("hidden",""); mailDone.hidden = true; mailForm.removeAttribute("hidden"); }
    updateCta();
    lastFocus = document.activeElement;
    open = true;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden","false");
    document.body.style.overflow = "hidden";
    if (!(opts && opts.force)){
      ssSet(SS_SHOWN, "1");
    }
    if (card) { card.setAttribute("tabindex","-1"); card.focus({preventScroll:true}); }
    return true;
  }

  function hide(markQuiet){
    if (!open) return;
    open = false;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden","true");
    document.body.style.overflow = "";
    if (markQuiet) setQuiet();
    if (lastFocus && lastFocus.focus){ try { lastFocus.focus(); } catch(e){} }
  }

  function resetIdle(){
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function(){
      if (canShow()) show();
    }, IDLE_MS);
  }

  document.addEventListener("click", function(e){
    var t = e.target;
    if (!t || !t.closest) return;
    var a = t.closest("a,button");
    if (!a) return;
    var href = (a.getAttribute("href")||"");
    var id = a.id || "";
    if (href.indexOf("/cart/") !== -1 || href.indexOf("/checkout") !== -1 ||
        id==="cta"||id==="cta2"||id==="cta3"||id==="cfGo"){
      ssSet(SS_ATC, "1");
    }
  }, true);

  document.addEventListener("mousemove", function(e){
    lastMouseY = e.clientY;
    lastMouseT = Date.now();
    resetIdle();
  }, {passive:true});
  document.addEventListener("mouseleave", function(e){
    if (e.clientY > MOUSE_TOP) return;
    if (Date.now() - lastMouseT > 300) return;
    if (canShow()) show();
  });

  window.addEventListener("scroll", function(){
    var y = window.pageYOffset || 0;
    var t = Date.now();
    var dt = Math.max(t - lastT, 1);
    var v = (y - lastY) / dt;
    maxY = Math.max(maxY, y);
    lastY = y;
    lastT = t;
    resetIdle();
    if (v > UP_VEL) return;
    if (y > TOP_ZONE) return;
    if (!canShow()) return;
    show();
  }, {passive:true});

  document.addEventListener("touchstart", resetIdle, {passive:true});
  document.addEventListener("keydown", resetIdle, {passive:true});
  document.addEventListener("pointerdown", resetIdle, {passive:true});

  /* Demo / QA: ?showpopup=1 or window.nwexShow() bypasses gates so Devon can review it. */
  window.nwexShow = function(){ return show({force:true}); };
  window.nwexHide = function(){ hide(false); };

  if (/(?:^|[?&])showpopup=1(?:&|$)/.test(location.search)){
    if (document.readyState === "loading"){
      document.addEventListener("DOMContentLoaded", function(){ setTimeout(function(){ show({force:true}); }, 300); });
    } else {
      setTimeout(function(){ show({force:true}); }, 300);
    }
  }

  resetIdle();
})();
