// Moving dots behind every page: a red network that floats slowly.
// When the cursor is near, dots lean a little toward it, never far from their place.
// This file also puts the page content above the dots, so the top bar and the buttons stay on top.
(function () {
  if (!document.body) return;
  if (document.getElementById("net-bg")) return; // start only one time per page

  var LINK = 210; // the longest line, on a wide screen
  var LINK_MIN = 150; // the shortest line, on a small screen
  var REACH = 170; // the cursor pulls dots inside this circle
  var PULL = 42; // how far a dot may move from where it started
  var DOT_RED = "rgba(214, 62, 62, 0.75)"; // toned-down red, a little soft
  var LINE_RED = "180, 42, 42";

  var canvas = document.createElement("canvas");
  canvas.id = "net-bg";
  canvas.setAttribute("aria-hidden", "true");

  var layer = document.createElement("style");
  layer.textContent =
    "#net-bg{position:fixed;inset:0;z-index:0;pointer-events:none;display:block}" +
    ":where(body>*:not(#net-bg)){position:relative;z-index:1}";

  document.head.appendChild(layer);
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var w = 0,
    h = 0,
    linkNow = LINK, // line length for this screen size
    dots = [],
    mouse = { x: 0, y: 0, on: false },
    running = false;

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function makeDot() {
    var hx = rand(0, w);
    var hy = rand(0, h);
    return {
      hx: hx, // where this dot belongs
      hy: hy,
      amp: rand(22, 46), // how far it floats around that place
      phase: rand(0, Math.PI * 2),
      speed: rand(0.0006, 0.0013), // a clear, calm drift
      r: rand(1.3, 2.2),
      px: 0,
      py: 0, // pull from the cursor
      x: hx,
      y: hy,
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // A phone has less room, so shorter lines keep the picture calm.
    linkNow = Math.max(LINK_MIN, Math.min(LINK, Math.sqrt(w * h) / 4));

    var want = Math.round((w * h) / 15000);
    want = Math.max(34, Math.min(110, want));
    dots = [];
    for (var i = 0; i < want; i++) dots.push(makeDot());
  }

  function move(t) {
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var baseX = d.hx + Math.cos(t * d.speed + d.phase) * d.amp;
      var baseY = d.hy + Math.sin(t * d.speed * 0.8 + d.phase * 1.7) * d.amp;

      var tx = 0;
      var ty = 0;
      if (mouse.on) {
        var dx = mouse.x - baseX;
        var dy = mouse.y - baseY;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0.001 && dist < REACH) {
          var near = 1 - dist / REACH; // 1 at the cursor, 0 at the edge
          near = near * near; // only the nearest dots feel much
          tx = (dx / dist) * near * PULL;
          ty = (dy / dist) * near * PULL;
        }
      }

      d.px += (tx - d.px) * 0.035; // slow lean, not a jump
      d.py += (ty - d.py) * 0.035;

      var off = Math.sqrt(d.px * d.px + d.py * d.py);
      if (off > PULL) {
        d.px *= PULL / off;
        d.py *= PULL / off;
      }

      d.x = baseX + d.px;
      d.y = baseY + d.py;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);

    ctx.lineWidth = 1;
    for (var i = 0; i < dots.length; i++) {
      var a = dots[i];
      for (var j = i + 1; j < dots.length; j++) {
        var b = dots[j];
        var dx = a.x - b.x;
        var dy = a.y - b.y;
        var d2 = dx * dx + dy * dy;
        if (d2 > linkNow * linkNow) continue;
        var alpha = (1 - Math.sqrt(d2) / linkNow) * 0.3;
        ctx.strokeStyle = "rgba(" + LINE_RED + ", " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    ctx.fillStyle = DOT_RED;
    for (var k = 0; k < dots.length; k++) {
      ctx.beginPath();
      ctx.arc(dots[k].x, dots[k].y, dots[k].r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame(now) {
    if (!running) return;
    move(now);
    draw();
    window.requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  // Do no work while the tab is in the background.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  window.addEventListener(
    "pointermove",
    function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.on = true;
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", function () {
    mouse.on = false;
  });

  window.addEventListener("blur", function () {
    mouse.on = false;
  });

  var timer = 0;
  window.addEventListener(
    "resize",
    function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(resize, 150);
    },
    { passive: true }
  );

  resize();
  start();
})();
