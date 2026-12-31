/* The home page's motion. Everything here is an extra: without it the page reads the same.
   Nothing runs while it is out of sight, and nothing starts by itself for a visitor who asked for less motion. */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var all = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var tr = document.documentElement.lang === 'tr';

  all('[data-keep]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('lang', a.dataset.keep); } catch (e) {} });
  });
  var top = document.querySelector('.top');
  var bar = function () { top.classList.toggle('moved', scrollY > 8); };
  addEventListener('scroll', bar, { passive: true });
  bar();
  if (!('IntersectionObserver' in window)) return;

  function seen(el, tell, margin) {
    new IntersectionObserver(function (l) { tell(l[l.length - 1].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
  }

  /* Pictures rise into place once. */
  if (!calm) all('.rise').forEach(function (el) {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('wait');
    seen(el, function (on) { if (on) el.classList.remove('wait'); }, '0px 0px -12% 0px');
  });

  /* The films play while they are in view; a button stops them for good. */
  var PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M5 2.5v15l12-7.5z"/></svg>';
  var STOP = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>';
  all('video').forEach(function (v) {
    var wanted = !calm, inView = false, b = document.createElement('button');
    b.type = 'button';
    b.className = 'hold';
    v.parentNode.appendChild(b);
    function show() {
      b.innerHTML = v.paused ? PLAY : STOP;
      b.setAttribute('aria-label', v.paused ? (tr ? 'Videoyu oynat' : 'Play the video') : (tr ? 'Videoyu durdur' : 'Pause the video'));
    }
    function run() {
      if (wanted && inView) { var p = v.play(); if (p) p.catch(show); } else v.pause();
    }
    v.addEventListener('play', show);
    v.addEventListener('pause', show);
    b.addEventListener('click', function () { wanted = v.paused; inView = true; run(); });
    seen(v, function (on) { inView = on; run(); });
    show();
  });

  /* Goal Pong: the ball rolls along the line as the page moves. */
  (function () {
    var ball = document.querySelector('.ball'), line = ball.parentNode, near = false, asked = false;
    function place() {
      asked = false;
      var r = line.getBoundingClientRect(), w = r.width - 54;
      var way = Math.min(1, Math.max(0, 1 - r.top / innerHeight)), x = calm ? w * .5 : w * (.06 + .88 * way);
      ball.style.transform = 'translateX(' + x + 'px) rotate(' + x / 27 + 'rad)';
    }
    function ask() { if (near && !asked) { asked = true; requestAnimationFrame(place); } }
    seen(line, function (on) { near = on; ask(); }, '80px');
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    place();
  })();

  /* Bite Siege: one ant of the game crosses the cloth. Parts, joints and gait are the game's own (Foes.cs, class Ant). */
  (function () {
    var canvas = document.querySelector('.ant'), home = canvas.parentNode, c = canvas.getContext('2d');
    var P = { // size in the art's full pixels, pivot
      abdomen: [426, 638, 214, 589], thorax: [288, 430, 144, 218], head: [560, 430, 280, 236], feeler: [380, 178, 17, 162],
      leg1: [558, 278, 516, 148], leg2: [554, 338, 508, 45], leg3: [448, 478, 404, 39]
    };
    var LEGS = [['leg1', -60, -26, 30, 0], ['leg2', -57, 11, 10, Math.PI], ['leg3', -48, 50, 0, 0]];
    var pics = {}, left = 7, w = 0, h = 0, size = .2, on = false, last = 0, raf = 0;
    var ant = { x: -90, y: 0, dir: 1, walked: 0, rest: 0, t: 0, fear: 0 }, finger = null;

    Object.keys(P).forEach(function (k) {
      var i = new Image();
      i.onload = function () { if (--left === 0) wake(); };
      i.src = '/assets/img/ant-' + k + '.png';
      pics[k] = i;
    });
    function part(k, x, y, deg, sx, sy) {
      var p = P[k];
      c.save();
      c.translate(x, y);
      c.rotate(deg * Math.PI / 180);
      c.scale(sx, sy);
      c.drawImage(pics[k], -p[2], -p[3], p[0], p[1]);
      c.restore();
    }
    function lane(x) { return h - 82 + 13 * Math.sin(x / 130) + 6 * Math.sin(x / 47); }
    function draw() {
      var ph = ant.walked / 5.2, t = ant.t, still = ant.rest > 0, s = Math.sin;
      var slope = Math.atan2(lane(ant.x + 6) - lane(ant.x - 6), 12);
      c.clearRect(0, 0, w, h);
      c.save();
      c.translate(ant.x, lane(ant.x));
      c.rotate(ant.dir > 0 ? slope - Math.PI / 2 : slope + Math.PI / 2);
      c.scale(size, size);
      c.save(); // its shadow
      c.translate(ant.dir * -30, 0);
      c.fillStyle = 'rgba(43,28,18,.2)';
      c.beginPath(); c.ellipse(0, -110, 105, 250, 0, 0, 7); c.fill();
      c.restore();
      c.rotate(2 * s(ph) * Math.PI / 180);
      for (var side = 0; side < 2; side++) LEGS.forEach(function (l) {
        var o = l[4] + side * Math.PI, sw = 13 * s(ph + o), up = -10 * Math.max(0, Math.cos(ph + o));
        if (side) part(l[0], -l[1], l[2] + up, -(l[3] + sw), -.78, .78);
        else part(l[0], l[1], l[2] + up, l[3] + sw, .78, .78);
      });
      part('abdomen', 0, -70, 3 * s(2 * ph + 1.3), .72, .52);
      part('thorax', 0, 0, 0, .5, .42);
      c.translate(0, 130);
      c.rotate(2.5 * s(ph + .7) * Math.PI / 180);
      [-1, 1].forEach(function (e, i) {
        var feel = 8 * s(t * 3.1 + i * 2.1) + 5 * s(t * 7.7 + i * 3.6);
        part('feeler', 31 * e, -11, (34 + feel) * e, .58 * e, .58);
      });
      part('head', 0, 0, 0, .78, .78);
      c.restore();
      if (still) c.clearRect(0, 0, w, h);
    }
    function measure() {
      var r = home.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height;
      canvas.width = w * d; canvas.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      size = w < 700 ? .135 : .165;
      if (!left && calm) { ant.x = w * .72; ant.rest = 0; draw(); }
    }
    function step(now) {
      raf = 0;
      if (!on) return;
      var dt = Math.min(.05, (now - last) / 1000);
      last = now;
      ant.t += dt;
      if (ant.rest > 0) ant.rest -= dt;
      else {
        if (finger && Math.hypot(finger[0] - ant.x, finger[1] - lane(ant.x)) < 130) ant.fear = 1;
        ant.fear = Math.max(0, ant.fear - dt / 1.6);
        var go = (58 + 240 * ant.fear) * dt * (size / .2);
        ant.x += go * ant.dir;
        ant.walked += go * .2 / size;
        if (ant.dir > 0 ? ant.x > w + 90 : ant.x < -90) { ant.dir = -ant.dir; ant.rest = 7; }
      }
      draw();
      raf = requestAnimationFrame(step);
    }
    function wake() {
      if (left || calm) { if (!left) measure(); return; }
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    }
    function point(e) { var r = home.getBoundingClientRect(); finger = [e.clientX - r.left, e.clientY - r.top]; }
    home.addEventListener('pointermove', point);
    home.addEventListener('pointerdown', point);
    home.addEventListener('pointerleave', function () { finger = null; });
    new ResizeObserver(measure).observe(home);
    measure();
    ant.x = w * .18;
    seen(home, function (v) { on = v; wake(); });
  })();

  /* Hearish: one round of the game. Sound only after a touch; points as in the app (Pitch.swift). */
  (function () {
    var box = document.querySelector('.note'), field = box.querySelector('.field'), canvas = field.firstChild, c = canvas.getContext('2d');
    var say = box.querySelector('.score'), button = box.querySelector('.btn'), D = box.dataset, SPAN = 1200;
    var Sound = window.AudioContext || window.webkitAudioContext;
    if (!Sound) return;
    box.hidden = false;
    var stage = 'start', audio, voice, w, h, low = 220, aim = 600, at = 600, held = false, swing = 0, raf = 0, quiet = 0, last = 0;

    function hz(cents) { return low * Math.pow(2, cents / 1200); }
    function sound(cents, seconds) {
      if (!voice) {
        var out = audio.createGain();
        out.gain.value = 0;
        out.connect(audio.destination);
        voice = { out: out, parts: [[1, .86], [2, .1], [3, .04]].map(function (p) { // the app's "glass"
          var o = audio.createOscillator(), g = audio.createGain();
          g.gain.value = p[1];
          o.connect(g); g.connect(out); o.start();
          return [o, p[0]];
        }) };
      }
      var t = audio.currentTime;
      voice.parts.forEach(function (p) { p[0].frequency.setTargetAtTime(hz(cents) * p[1], t, .012); });
      voice.out.gain.cancelScheduledValues(t);
      voice.out.gain.setTargetAtTime(.22, t, .03);
      clearTimeout(quiet);
      if (seconds) quiet = setTimeout(hush, seconds * 1000);
      swing = 1;
      move();
    }
    function hush() { if (voice) voice.out.gain.setTargetAtTime(0, audio.currentTime, .07); held = false; }
    function y(cents) { return h - 22 - (h - 44) * cents / SPAN; }
    function string(cents, color, wave, thick) {
      c.strokeStyle = color; c.lineWidth = thick; c.lineCap = 'round';
      c.beginPath();
      for (var x = 14; x <= w - 14; x += 6) {
        var f = (x - 14) / (w - 28), d = Math.sin(Math.PI * f) * wave * (Math.sin(Math.PI * 3 * f) * .5 + .8);
        c[x === 14 ? 'moveTo' : 'lineTo'](x, y(cents) + d);
      }
      c.stroke();
      c.fillStyle = color;
      [14, w - 14].forEach(function (x) { c.beginPath(); c.arc(x, y(cents), thick + 2, 0, 7); c.fill(); });
    }
    function draw(now) {
      var wave = calm ? 0 : swing * 9 * Math.sin(now / 17);
      c.clearRect(0, 0, w, h);
      if (stage === 'listen' || stage === 'start') string(600, '#f3ebe0', wave, 3); // where it sits is not given away
      if (stage === 'done') string(aim, '#f3ebe0', 0, 3);
      if (stage === 'find' || stage === 'done') string(at, '#eaa273', stage === 'find' ? wave : 0, 4);
    }
    function step(now) {
      raf = 0;
      if (!held && stage !== 'listen') swing *= Math.pow(.02, Math.min(.05, (now - last) / 1000));
      last = now;
      draw(now);
      if (swing > .02) raf = requestAnimationFrame(step); else swing = 0;
    }
    function move() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
    function measure() {
      var d = Math.min(2, devicePixelRatio || 1);
      w = field.clientWidth; h = field.clientHeight;
      canvas.width = w * d; canvas.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      draw(0);
    }
    function words(t) { say.textContent = t; }
    function set(s) {
      stage = s;
      field.classList.toggle('live', s === 'find');
      field.tabIndex = s === 'find' ? 0 : -1;
      field.setAttribute('aria-disabled', s !== 'find');
      button.textContent = s === 'find' ? D.lock : s === 'done' ? D.again : D.play;
      button.disabled = s === 'listen';
      button.style.opacity = s === 'listen' ? .5 : 1;
    }
    function to(cents) {
      at = Math.max(0, Math.min(SPAN, cents));
      field.setAttribute('aria-valuenow', Math.round(at));
    }
    button.addEventListener('click', function () {
      if (!audio) audio = new Sound();
      if (audio.state !== 'running') audio.resume();
      if (stage === 'find') {
        hush();
        var miss = Math.round(at - aim), far = Math.abs(miss);
        var points = Math.round(100 * Math.max(Math.exp(-Math.pow(Math.max(0, far - 8) / 55, 2)), .35 * Math.exp(-Math.pow(far / 250, 2))));
        set('done');
        say.innerHTML = '<b>' + points + '</b>';
        say.appendChild(document.createTextNode(points === 100 ? D.exact : far + ' ' + (miss < 0 ? D.low : D.high)));
        swing = 0;
        draw(0);
        return;
      }
      low = 190 + Math.random() * 60;
      aim = 180 + Math.random() * 840;
      set('listen');
      words(D.listen);
      sound(aim, 1.7);
      setTimeout(function () {
        to(aim > 600 ? 120 + Math.random() * 200 : 880 + Math.random() * 200);
        set('find');
        words(D.find);
        draw(0);
      }, 2100);
    });
    function drag(e) {
      var r = field.getBoundingClientRect();
      to(SPAN * (r.bottom - 22 - e.clientY) / (r.height - 44));
      held = true;
      sound(at);
    }
    field.addEventListener('pointerdown', function (e) { if (stage === 'find') { field.setPointerCapture(e.pointerId); drag(e); } });
    field.addEventListener('pointermove', function (e) { if (held && stage === 'find') drag(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { field.addEventListener(n, function () { if (held) hush(); }); });
    field.addEventListener('keydown', function (e) {
      var by = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10, PageUp: 100, PageDown: -100 }[e.key];
      if (!by || stage !== 'find') return;
      e.preventDefault();
      to(at + by);
      sound(at, .6);
    });
    addEventListener('visibilitychange', function () { if (document.hidden) hush(); });
    new ResizeObserver(measure).observe(field);
    set('start');
    words(D.start);
    measure();
  })();
})();
