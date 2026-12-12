(function () {
  "use strict";
  var doc = document,
    root = doc.documentElement;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer: fine)").matches && !reduced;
  var mobile =
    Math.min(innerWidth, innerHeight) < 700 ||
    matchMedia("(pointer: coarse)").matches;
  var FRAME_MS = mobile ? 1000 / 30 : 1000 / 60;
  var $ = function (s, r) {
    return (r || doc).querySelector(s);
  };
  var $$ = function (s, r) {
    return [].slice.call((r || doc).querySelectorAll(s));
  };
  var clamp = function (v, a, b) {
    return Math.min(b, Math.max(a, v));
  };

  /* ───────────── split display headings into words ───────────── */
  $$("[data-split]").forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map(function (w, i) {
        return (
          '<span class="w" aria-hidden="true"><span style="--i:' +
          i +
          '">' +
          w +
          "</span></span>"
        );
      })
      .join(" ");
  });
  /* stagger delay index among siblings */
  $$("[data-r]").forEach(function (el) {
    var sibs = $$("[data-r]", el.parentNode).filter(function (x) {
      return x.parentNode === el.parentNode;
    });
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 6));
  });

  /* ───────────── project diagrams (informative, drawn from data) ───────────── */
  var COL = ["#ff4a5c", "#ff7a59", "#d6246e", "#ffb26b", "#ff5c7a", "#e0304a"];
  var NS = "http://www.w3.org/2000/svg";
  function el(n, a, txt) {
    var e = doc.createElementNS(NS, n);
    for (var k in a) e.setAttribute(k, a[k]);
    if (txt != null) e.textContent = txt;
    return e;
  }
  function box(svg, x, y, w, h, label, col, strong) {
    svg.appendChild(
      el("rect", {
        class: "box",
        x: x - w / 2,
        y: y - h / 2,
        width: w,
        height: h,
        rx: 9,
        stroke: col,
        "stroke-opacity": strong ? 1 : 0.55,
        fill: strong ? col : "",
        "fill-opacity": strong ? 0.14 : "",
      }),
    );
    svg.appendChild(
      el("text", { x: x, y: y + 3.5, "text-anchor": "middle" }, label),
    );
  }
  /* neon wire: soft glow + gradient core + white highlight, with a bright streak and a signal travelling along it */
  var wireN = 0;
  function defsOnce(svg) {
    if (svg.__defs) return svg.__defs;
    var id = "nw" + ++wireN,
      d = el("defs", {});
    d.innerHTML =
      '<linearGradient id="' +
      id +
      'g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0"><stop offset="0" stop-color="#ff8a95"/><stop offset=".55" stop-color="#ff3347"/><stop offset="1" stop-color="#ff6a75"/></linearGradient>' +
      '<filter id="' +
      id +
      'b" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="' +
      id +
      's" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="1.6"/></filter>';
    svg.appendChild(d);
    svg.__defs = id;
    return id;
  }
  var edgeN = 0;
  function edge(svg, x1, y1, x2, y2) {
    var id = defsOnce(svg),
      mx = (x1 + x2) / 2,
      dd =
        "M" +
        x1 +
        " " +
        y1 +
        " C" +
        mx +
        " " +
        y1 +
        " " +
        mx +
        " " +
        y2 +
        " " +
        x2 +
        " " +
        y2,
      pid = "ne" + ++edgeN;
    var g = el("g", {});
    g.appendChild(
      el("path", {
        d: dd,
        fill: "none",
        stroke: "#ff2a3d",
        "stroke-width": 7,
        "stroke-opacity": 0.32,
        "stroke-linecap": "round",
        filter: "url(#" + id + "b)",
      }),
    );
    g.appendChild(
      el("path", {
        id: pid,
        d: dd,
        fill: "none",
        stroke: "url(#" + id + "g)",
        "stroke-width": 1.9,
        "stroke-linecap": "round",
      }),
    );
    g.appendChild(
      el("path", {
        d: dd,
        fill: "none",
        stroke: "#fff",
        "stroke-opacity": 0.5,
        "stroke-width": 0.6,
        "stroke-linecap": "round",
      }),
    );
    var streak = el("path", {
      d: dd,
      pathLength: 100,
      fill: "none",
      stroke: "#ffd7da",
      "stroke-width": 2.4,
      "stroke-linecap": "round",
      "stroke-dasharray": "12 100",
      filter: "url(#" + id + "s)",
    });
    streak.appendChild(
      el("animate", {
        attributeName: "stroke-dashoffset",
        from: 112,
        to: 0,
        dur: "2.6s",
        begin: "-" + ((edgeN * 0.7) % 2.6).toFixed(2) + "s",
        repeatCount: "indefinite",
      }),
    );
    g.appendChild(streak);
    var dot = el("circle", {
      r: 2.6,
      fill: "#fff",
      filter: "url(#" + id + "s)",
    });
    var mo = el("animateMotion", {
      dur: "2.6s",
      begin: "-" + ((edgeN * 0.7) % 2.6).toFixed(2) + "s",
      repeatCount: "indefinite",
    });
    mo.appendChild(el("mpath", { href: "#" + pid }));
    dot.appendChild(mo);
    g.appendChild(dot);
    svg.insertBefore(g, svg.firstChild);
  }
  var DIAG = {
    flow: function (svg, steps, col) {
      var n = steps.length,
        gap = 400 / n,
        w = Math.min(108, gap - 24);
      steps.forEach(function (s, i) {
        var x = gap * (i + 0.5),
          y = n > 3 ? (i % 2 ? 128 : 72) : 100;
        if (i) {
          var px = gap * (i - 0.5),
            py = n > 3 ? ((i - 1) % 2 ? 128 : 72) : 100;
          edge(svg, px + w / 2, py, x - w / 2, y, col);
        }
        box(svg, x, y, w, 30, s, col, i === n - 1);
      });
    },
    hub: function (svg, hub, spokes, col) {
      var half = Math.ceil(spokes.length / 2);
      box(svg, 200, 100, 118, 34, hub, col, true);
      spokes.forEach(function (s, i) {
        var left = i < half,
          idx = left ? i : i - half,
          cnt = left ? half : spokes.length - half;
        var y = 100 + (idx - (cnt - 1) / 2) * 52,
          x = left ? 62 : 338;
        box(svg, x, y, 108, 26, s, col, false);
        edge(
          svg,
          left ? x + 54 : 259,
          left ? y : 100,
          left ? 141 : x - 54,
          left ? 100 : y,
          col,
        );
      });
    },
    converge: function (svg, sources, target, col) {
      sources.forEach(function (s, i) {
        var y = 100 + (i - (sources.length - 1) / 2) * 50;
        box(svg, 70, y, 104, 28, s, col, false);
        edge(svg, 122, y, 262, 100, col);
      });
      box(svg, 320, 100, 108, 34, target, col, true);
    },
  };
  var SPEC = {
    package: function (s, c) {
      DIAG.flow(s, ["Apex + LWC", "Security Review", "AppExchange"], c);
    },
    agent: function (s, c) {
      DIAG.flow(s, ["WhatsApp", "Agentforce", "Apex actions", "Live agent"], c);
    },
    portal: function (s, c) {
      DIAG.hub(
        s,
        "Experience Cloud",
        ["LWC", "Apex", "Flows", "Agentforce"],
        c,
      );
    },
    service: function (s, c) {
      DIAG.hub(
        s,
        "Case",
        ["Entitlements", "Milestones", ".NET · OAuth 2.0", "Outlook · EAC"],
        c,
      );
    },
    channels: function (s, c) {
      DIAG.converge(s, ["WhatsApp", "Twilio SMS", "MMS"], "Conversation", c);
    },
    integrations: function (s, c) {
      DIAG.hub(
        s,
        "Salesforce",
        [
          "Twilio",
          "Stripe",
          "Workday",
          "ChatGPT API",
          "Bitly · Short.io",
          ".NET",
        ],
        c,
      );
    },
    messaging: function (s, c) {
      DIAG.hub(
        s,
        "ValueText",
        [
          "WhatsApp",
          "SMS",
          "MMS",
          "Telegram",
          "ChatGPT API",
          "Short.io · Bitly",
        ],
        c,
      );
    },
    cti: function (s, c) {
      DIAG.flow(
        s,
        ["Incoming call", "Utility Bar CTI", "Active call", "Case + notes"],
        c,
      );
    },
    fdc: function (s, c) {
      DIAG.flow(s, ["CSV import", "Bulk outreach", "Assessment", "Payroll"], c);
    },
    germany: function (s, c) {
      DIAG.hub(
        s,
        "Experience Cloud",
        ["LWC", "BYNER package", "ORBIO AI agent", "Byner integration"],
        c,
      );
    },
  };
  $$(".card").forEach(function (card) {
    var d = card.getAttribute("data-diagram"),
      n = +card.getAttribute("data-node"),
      box_ = $(".diagram", card);
    if (!SPEC[d] || !box_) return;
    var svg = el("svg", {
      viewBox: "0 28 400 144",
      preserveAspectRatio: "xMidYMid meet",
      role: "presentation",
    });
    SPEC[d](svg, COL[n % COL.length]);
    box_.appendChild(svg);
  });

  /* ───────────── scroll conductor: exact + damped progress ───────────── */
  var shots = $$("[data-cam]");
  var anchors = [],
    exact = 0,
    smooth = 0,
    activeShot = -1,
    activeChapter = -1,
    maxScroll = 1;
  /* keep the hero name clear of the bottom button bar at any size */
  var barEl2 = $(".hero-bar");
  function setBar() {
    if (barEl2 && barEl2.offsetParent)
      root.style.setProperty(
        "--bar-h",
        barEl2.offsetParent.offsetHeight - barEl2.offsetTop + "px",
      );
  }
  setBar();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(setBar);
  function measure() {
    setBar();
    maxScroll = Math.max(1, root.scrollHeight - innerHeight);
    anchors = shots.map(function (s, i) {
      if (i === 0) return 0;
      if (i === shots.length - 1) return maxScroll;
      var r = s.getBoundingClientRect(),
        y = r.top + scrollY + r.height / 2 - innerHeight / 2;
      return clamp(y, 0, maxScroll);
    });
    for (var i = 1; i < anchors.length; i++)
      anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
  }
  function progressAt(y) {
    y = clamp(y, 0, maxScroll);
    if (y <= anchors[0]) return 0;
    for (var i = 0; i < anchors.length - 1; i++)
      if (y <= anchors[i + 1])
        return (
          i +
          clamp(
            (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]),
            0,
            1,
          )
        );
    return anchors.length - 1;
  }
  function setChapter(ch) {
    if (ch === activeChapter) return;
    activeChapter = ch;
    root.setAttribute("data-chapter", ch);
    $$("[data-ch]").forEach(function (b) {
      b.classList.toggle("active", +b.getAttribute("data-ch") === ch);
    });
    placeInd();
  }
  /* sliding red indicator behind the active nav link */
  var ind = $(".nav-links .ind");
  function placeInd() {
    if (!ind) return;
    var a = $(".nav-links a.active");
    if (!a || !a.offsetWidth) {
      ind.style.opacity = 0;
      return;
    }
    ind.style.opacity = 1;
    ind.style.width = a.offsetWidth + "px";
    ind.style.transform = "translateX(" + a.offsetLeft + "px)";
  }

  /* ───────────── navigation ───────────── */
  function goTo(id) {
    var t = doc.getElementById(id);
    if (!t) return;
    var y = id === "hero" ? 0 : t.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
  }
  var menu = $("#menu"),
    menuBtn = $("#menu-btn");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    $$("a", menu).forEach(function (a) {
      a.tabIndex = open ? 0 : -1;
    });
  }
  menuBtn.addEventListener("click", function () {
    setMenu(!menu.classList.contains("open"));
  });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-go]");
    if (!a) return;
    e.preventDefault();
    setMenu(false);
    goTo(a.getAttribute("data-go"));
  });

  /* clock + year */
  var clockEl = $("#clock");
  function tick() {
    try {
      clockEl.textContent =
        "Hyderabad · " +
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }).format(new Date());
    } catch (e) {}
  }
  tick();
  setInterval(tick, 30000);
  $("#year").textContent = new Date().getFullYear();

  /* ───────────── cursor (fine pointers only) ───────────── */
  var cur = $("#cursor"),
    cx = -100,
    cy = -100,
    tx = -100,
    ty = -100,
    ringX = -100,
    ringY = -100;
  if (fine) {
    root.classList.add("has-cursor");
    addEventListener(
      "pointermove",
      function (e) {
        tx = e.clientX;
        ty = e.clientY;
        if (world)
          world.setPointer(
            (e.clientX / innerWidth) * 2 - 1,
            -((e.clientY / innerHeight) * 2 - 1),
          );
        if (LG) LG.pointer(e.clientX, e.clientY);
      },
      { passive: true },
    );
    doc.addEventListener("pointerover", function (e) {
      cur.classList.toggle(
        "hot",
        !!(e.target.closest && e.target.closest("a, button, .card, .flip")),
      );
    });
  }

  /* liquid-glass specular highlight follows the pointer */
  var GLASS =
    ".card, #flip, .metrics > div, .certs, .timeline > li, .stack-grid > div, .service-list li, .btn.ghost, .nav-pill, .glass-panel, .glass-btn, .menu-btn";
  if (fine) {
    var gRaf = 0,
      gE = null;
    doc.addEventListener(
      "pointermove",
      function (e) {
        gE = e;
        if (gRaf) return;
        gRaf = requestAnimationFrame(function () {
          gRaf = 0;
          var t = gE.target.closest && gE.target.closest(GLASS);
          if (!t) return;
          var r = t.getBoundingClientRect();
          t.style.setProperty("--mx", gE.clientX - r.left + "px");
          t.style.setProperty("--my", gE.clientY - r.top + "px");
          t.style.setProperty(
            "--ra",
            (
              (Math.atan2(
                gE.clientX - (r.left + r.width / 2),
                -(gE.clientY - (r.top + r.height / 2)),
              ) *
                180) /
              Math.PI
            ).toFixed(0) + "deg",
          );
        });
      },
      { passive: true },
    );
  }

  /* ───────────── flip cards: hover on desktop, tap/click/keyboard everywhere ───────────── */
  $$(".flip").forEach(function (flip) {
    var btn = $(".flip-btn", flip),
      pinned = false,
      hovering = false;
    var front = $(".flip-front", flip),
      back = $(".flip-back", flip),
      sc = $(".scroller", flip),
      foot = $(".back-foot", flip);
    function upd() {
      if (!sc) return;
      var over = sc.scrollHeight > sc.clientHeight + 4,
        end = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4;
      sc.classList.toggle("overflow", over);
      sc.classList.toggle("at-end", end || !over);
      if (foot) foot.classList.toggle("more", over && !end);
    }
    if (sc) {
      sc.addEventListener("scroll", upd, { passive: true });
      addEventListener("resize", upd);
      upd();
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(upd);
      setTimeout(upd, 800);
    }
    function paint() {
      var on = pinned || hovering;
      flip.classList.toggle("is-flipped", on);
      if (btn) btn.setAttribute("aria-pressed", String(on));
      if (back) {
        back.inert = !on;
        back.setAttribute("aria-hidden", String(!on));
      }
      if (front) {
        front.setAttribute("aria-hidden", String(on));
      }
      if (sc) {
        upd();
        if (!on)
          setTimeout(function () {
            if (!flip.classList.contains("is-flipped")) {
              sc.scrollTop = 0;
              upd();
            }
          }, 1000);
      }
    }
    paint();
    flip.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") {
        hovering = true;
        paint();
      }
    });
    flip.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") {
        hovering = false;
        paint();
      }
    });
    flip.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a, .scroller")) return;
      pinned = !pinned;
      if (!pinned && e.pointerType !== "mouse") hovering = false;
      paint();
    });
    /* keep animation cheap: neon border + SVG wires only run while the card is on screen */
    var svgs = $$("svg", flip);
    /* SVG wire animation repaints blurred filters every frame: live on desktop for cards on screen, frozen (mid-signal) on phones */
    function run(on) {
      flip.classList.toggle("in-view", on);
      svgs.forEach(function (s) {
        if (!s.pauseAnimations) return;
        if (mobile) {
          s.pauseAnimations();
          try {
            s.setCurrentTime(1.1);
          } catch (e) {}
        } else on ? s.unpauseAnimations() : s.pauseAnimations();
      });
    }
    if (reduced) {
      run(false);
      flip.classList.add("in-view");
    } else if ("IntersectionObserver" in window)
      new IntersectionObserver(
        function (es) {
          es.forEach(function (e) {
            run(e.isIntersecting);
          });
        },
        { threshold: 0 },
      ).observe(flip);
    else run(true);
  });

  /* ───────────── glass settings: Refraction · Rainbow · Frost · Light ───────────── */
  var glassUI = (function () {
    var ctl = $("#glass-ctl"),
      btn = $(".glass-btn", ctl),
      DEF = { refr: 60, rain: 30, frost: 0, light: 60 },
      cur = {},
      k;
    var rows = $$("input[data-k]", ctl);
    try {
      var s = JSON.parse(localStorage.getItem("glass-settings") || "null");
      if (s)
        for (k in DEF)
          if (typeof s[k] === "number") DEF[k] = clamp(s[k], 0, 100);
    } catch (e) {}
    if (matchMedia("(prefers-reduced-transparency: reduce)").matches)
      DEF.frost = 80;
    function apply(save) {
      rows.forEach(function (r) {
        var key = r.getAttribute("data-k");
        cur[key] = +r.value;
        r.style.setProperty("--p", r.value + "%");
        $("#" + r.id + "-o", ctl).textContent = r.value;
      });
      root.style.setProperty("--f", (cur.frost / 100).toFixed(2));
      if (LG)
        LG.set({
          refr: cur.refr / 100,
          rain: cur.rain / 100,
          frost: cur.frost / 100,
          light: (cur.light / 100) * 1.4,
        });
      if (save)
        try {
          localStorage.setItem("glass-settings", JSON.stringify(cur));
        } catch (e) {}
    }
    rows.forEach(function (r) {
      r.value = DEF[r.getAttribute("data-k")];
      r.addEventListener("input", function () {
        apply(true);
      });
    });
    var reset = $(".gp-reset", ctl);
    if (reset)
      reset.addEventListener("click", function () {
        rows.forEach(function (r) {
          r.value = { refr: 60, rain: 30, frost: 0, light: 60 }[
            r.getAttribute("data-k")
          ];
        });
        apply(true);
      });
    function toggle(o) {
      ctl.classList.toggle("open", o);
      btn.setAttribute("aria-expanded", String(o));
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggle(!ctl.classList.contains("open"));
    });
    doc.addEventListener("click", function (e) {
      if (ctl.classList.contains("open") && !ctl.contains(e.target))
        toggle(false);
    });
    addEventListener("keydown", function (e) {
      if (e.key === "Escape" && ctl.classList.contains("open")) {
        toggle(false);
        btn.focus();
      }
    });
    apply(false);
    return { apply: apply };
  })();

  /* ───────────── world ───────────── */
  var world = null,
    LG = null;
  try {
    world = window.createWorld($("#world"), {
      mobile: mobile,
      targetMs: FRAME_MS,
      onSlow: function () {
        root.classList.add("lite");
        if (LG) LG.lite();
      },
    });
  } catch (err) {
    console.error(err);
    world = null;
  }
  if (!world) root.classList.add("no-webgl");
  else if (
    !mobile &&
    window.LiquidGlass &&
    !matchMedia("(prefers-reduced-transparency: reduce)").matches
  ) {
    LG = window.LiquidGlass.init(world);
    root.classList.add("gl-on");
    glassUI.apply(false);
  }
  if (world) {
    var cv = $("#world");
    cv.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      root.classList.add("no-webgl");
      world = null;
    });
    cv.addEventListener("webglcontextrestored", function () {
      location.reload();
    });
  }
  if (world)
    $$(".card").forEach(function (c) {
      var n = +c.getAttribute("data-node");
      c.addEventListener("pointerenter", function () {
        world.setHover(n);
      });
      c.addEventListener("pointerleave", function () {
        world.setHover(-1);
      });
    });
  var rz,
    lastW = innerWidth,
    lastH = innerHeight;
  addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      var dw = Math.abs(innerWidth - lastW),
        dh = Math.abs(innerHeight - lastH);
      measure();
      placeInd();
      if (world && (dw > 0 || dh > 160 || !mobile)) {
        lastW = innerWidth;
        lastH = innerHeight;
        world.resize();
      }
    }, 140);
  });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(placeInd);

  /* ───────────── reveals (start once the loader is gone) ───────────── */
  var io = null;
  function startReveals() {
    var targets = $$("[data-r], [data-split]");
    $$("#hero [data-r], #hero [data-split]").forEach(function (t) {
      t.classList.add("in");
    });
    targets = targets.filter(function (t) {
      return !t.classList.contains("in");
    });
    if (!("IntersectionObserver" in window) || reduced) {
      targets.forEach(function (t) {
        t.classList.add("in");
      });
      return;
    }
    io = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -6% 0px" },
    );
    targets.forEach(function (t) {
      io.observe(t);
    });
  }

  /* ───────────── preloader ───────────── */
  var loader = $("#loader"),
    countEl = $("#loader-count"),
    barEl = $("#loader-bar");
  var t0 = performance.now(),
    shown = 0,
    ready = { fonts: false, hero: false },
    finished = false;
  var heroImg = $(".hero-portrait img");
  (doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()).then(
    function () {
      ready.fonts = true;
    },
  );
  if (heroImg && !heroImg.complete) {
    heroImg.addEventListener("load", function () {
      ready.hero = true;
    });
    heroImg.addEventListener("error", function () {
      ready.hero = true;
    });
  } else ready.hero = true;
  var lastL = performance.now();
  function finishLoader() {
    if (finished) return;
    finished = true;
    loader.classList.add("done");
    measure();
    startReveals();
    var id = location.hash && location.hash.slice(1);
    if (id && doc.getElementById(id))
      setTimeout(function () {
        goTo(id);
      }, 60);
  }
  function loaderStep(now) {
    var tn = performance.now(),
      dtl = Math.min(0.1, (tn - lastL) / 1000);
    lastL = tn;
    var elapsed = tn - t0,
      real = (ready.fonts ? 0.5 : 0.1) + (ready.hero ? 0.5 : 0);
    var goal = Math.min(real, elapsed / 900) * 100;
    shown += (goal - shown) * (1 - Math.exp(-dtl * 9));
    var v = Math.min(100, Math.round(shown));
    countEl.textContent = ("00" + v).slice(-3);
    barEl.style.transform = "scaleX(" + shown / 100 + ")";
    if (shown > 98.6) {
      finishLoader();
      return;
    }
    requestAnimationFrame(loaderStep);
  }
  setTimeout(
    finishLoader,
    3500,
  ); /* fail-safe: never trap the visitor behind the loader */
  requestAnimationFrame(loaderStep);

  /* ───────────── main loop ───────────── */
  measure();
  addEventListener("load", measure);
  if ("ResizeObserver" in window)
    new ResizeObserver(function () {
      measure();
    }).observe(doc.body);
  var last = performance.now();
  var acc = 0,
    minStep = FRAME_MS - 2,
    running = true;
  function frame(now) {
    if (!running) return;
    var step = now - last;
    /* cap at ~60fps (≈50 on phones): high-refresh screens do not need 120 renders a second */
    if (step < minStep - 1) {
      requestAnimationFrame(frame);
      return;
    }
    var dt = clamp(step / 1000, 0, 0.05);
    last = now;
    exact = progressAt(scrollY);
    smooth = reduced
      ? exact
      : smooth + (exact - smooth) * (1 - Math.exp(-5.2 * dt));
    if (Math.abs(exact - smooth) < 0.0005) smooth = exact;
    var shot = clamp(Math.round(exact), 0, shots.length - 1);
    if (shot !== activeShot) {
      activeShot = shot;
      setChapter(+shots[shot].getAttribute("data-chapter"));
    }
    if (fine) {
      cx += (tx - cx) * 0.5;
      cy += (ty - cy) * 0.5;
      ringX += (tx - ringX) * 0.16;
      ringY += (ty - ringY) * 0.16;
      cur.firstChild.style.transform = "translate(" + cx + "px," + cy + "px)";
      cur.lastChild.style.transform =
        "translate(" + ringX + "px," + ringY + "px)";
    }
    if (LG) LG.frame();
    if (world)
      world.render(
        reduced ? dt * 0.12 : dt,
        { smooth: smooth, exact: exact },
        { reduced: reduced },
      );
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  doc.addEventListener("visibilitychange", function () {
    if (doc.hidden) running = false;
    else if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  });

  /* debugging / QA hook: window.__world.jump(n) */
  if (/[?&]qa\b/.test(location.search))
    window.__qa = {
      shots: shots.length,
      measure: measure,
      info: function () {
        return world ? world.renderer.info.render : null;
      },
    };
})();
