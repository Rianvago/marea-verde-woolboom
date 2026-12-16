(function(){
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof gsap !== 'undefined';
  if(reduced){ var lg = document.querySelector('.marca-logo'); if(lg && lg.pauseAnimations) lg.pauseAnimations(); }
  if(hasGsap && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

  /* ---------- Pestañas: cambian el contenido sin salir de la página ---------- */
  var panels = {}, tabs = {}, actual = null;
  document.querySelectorAll('.panel').forEach(function(p){ panels[p.dataset.tab] = p; });
  document.querySelectorAll('.tab').forEach(function(t){ tabs[t.getAttribute('href').slice(1)] = t; });

  /* Píldora de color que se desliza hasta la pestaña activa */
  var pista = document.querySelector('.pista');
  function moverPista(){
    var t = tabs[actual]; if(!pista || !t) return;
    pista.style.width = t.offsetWidth + 'px';
    pista.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    if(!pista.classList.contains('lista')){ void pista.offsetWidth; pista.classList.add('lista'); }
  }
  addEventListener('resize', moverPista);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(moverPista);

  function mostrar(nombre, alInicio){
    if(!panels[nombre]) nombre = 'marea';
    var cambio = nombre !== actual;
    Object.keys(panels).forEach(function(k){ panels[k].hidden = k !== nombre; tabs[k].setAttribute('aria-selected', k === nombre ? 'true' : 'false'); });
    actual = nombre;
    moverPista();
    document.title = panels[nombre].dataset.titulo;
    if(cambio){
      dispatchEvent(new Event('resize'));
      if(hasGsap && typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
      if(alInicio) scrollTo({top:0, behavior:'instant'});
    }
  }
  function segunHash(){
    var h = decodeURIComponent(location.hash.slice(1));
    if(!h || panels[h]){ mostrar(h || 'marea', true); return; }
    var el = document.getElementById(h);
    var dentro = el && el.closest('.panel');
    if(dentro && dentro.dataset.tab !== actual){ mostrar(dentro.dataset.tab, false); requestAnimationFrame(function(){ el.scrollIntoView(); }); }
  }
  addEventListener('hashchange', segunHash);
  segunHash();
  /* Tocar la pestaña ya abierta lleva al inicio de esa pestaña */
  Object.keys(tabs).forEach(function(k){
    tabs[k].addEventListener('click', function(e){ if(location.hash === '#' + k){ e.preventDefault(); scrollTo({top:0, behavior: reduced ? 'auto' : 'smooth'}); } });
  });
  /* Flechas izquierda/derecha entre pestañas */
  document.querySelector('.tabs').addEventListener('keydown', function(e){
    if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var orden = Object.keys(tabs), i = orden.indexOf(actual);
    i = (i + (e.key === 'ArrowRight' ? 1 : orden.length - 1)) % orden.length;
    tabs[orden[i]].focus(); location.hash = orden[i];
  });

  /* ---------- Idioma: el enlace ES/EN lleva a la misma pestaña en el otro idioma ---------- */
  var idiomas = document.querySelectorAll('[data-idioma]');
  idiomas.forEach(function(a){ a.dataset.base = a.getAttribute('href'); });
  function idiomaHash(){ idiomas.forEach(function(a){ a.setAttribute('href', a.dataset.base + location.hash); }); }
  addEventListener('hashchange', idiomaHash);
  idiomaHash();

  /* ---------- WhatsApp flotante: se esconde cuando el contacto del pie ya está a la vista ---------- */
  (function(){
    var b = document.querySelector('.wsp-flota'), pie = document.querySelector('.contacto');
    if(!b || !pie || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function(e){ b.classList.toggle('oculto', e[0].isIntersecting); }, {threshold:.15}).observe(pie);
  })();

  /* ---------- Juegos en una ventana sobre la página ---------- */
  (function(){
    var sala = document.getElementById('sala'), frame = document.getElementById('salaFrame'), titulo = document.getElementById('salaTitulo');
    if(!sala || typeof sala.showModal !== 'function') return;
    /* Al cerrar se descarga el juego al tiro (si sigue corriendo, el navegador demora todo lo demás) */
    function cerrar(){ if(sala.open) sala.close(); frame.src = 'about:blank'; }
    /* Cierre con Esc: también descarga el juego, salvo que ya se haya abierto otro */
    sala.addEventListener('close', function(){ if(!sala.open) frame.src = 'about:blank'; });
    function irA(dest){
      /* close() ya devolvió el foco al botón Jugar; lo movemos al destino y saltamos sin animación */
      dest.focus({preventScroll:true});
      var y = dest.getBoundingClientRect().top + scrollY - document.querySelector('.barra').offsetHeight;
      scrollTo({top:y, behavior:'instant'});
    }
    document.getElementById('salaCerrar').addEventListener('click', cerrar);
    sala.addEventListener('click', function(e){ if(e.target === sala) cerrar(); });
    document.querySelectorAll('[data-juego]').forEach(function(a){
      a.addEventListener('click', function(e){
        e.preventDefault();
        titulo.textContent = a.dataset.juego;
        frame.src = a.getAttribute('href');
        sala.showModal(); frame.focus();
      });
    });
    /* "Conversemos sobre WoolBoom" dentro de un juego: cierra y baja al contacto */
    addEventListener('message', function(e){
      var d = e.data;
      if(!d || d.woolboom !== 'ir' || e.source !== frame.contentWindow) return;
      if(d.hash === '#woolboom'){ cerrar(); location.hash = 'woolboom'; return; }
      cerrar();
      irA(document.getElementById('contacto'));
    });
  })();

  /* ---------- Portada Marea: líneas de marea que se apartan al paso del cursor ---------- */
  (function(){
    var c = document.getElementById('tide'), x = c.getContext('2d');
    var W, H, dpr, mx = -9999, my = -9999, sx = -9999, sy = -9999, on = true, start = performance.now();
    var N = 30;
    function size(){
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if(reduced) draw(4000);
    }
    function draw(t){
      x.clearRect(0, 0, W, H);
      var rise = reduced ? 1 : Math.min(1, (t) / 2200);
      rise = 1 - Math.pow(1 - rise, 3);
      sx += (mx - sx) * .08; sy += (my - sy) * .08;
      var g = x.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, '#006579'); g.addColorStop(.5, '#00B9BD'); g.addColorStop(1, '#4CA73D');
      x.strokeStyle = g; x.lineWidth = 1.1;
      for(var i = 0; i < N; i++){
        var f = i / (N - 1);
        var base = H * (.5 + .56 * f) + (1 - rise) * H * .7;
        x.globalAlpha = .08 + .34 * f;
        x.beginPath();
        for(var px = -20; px <= W + 20; px += 14){
          var y = base + 22 * Math.sin(px * .0036 + t * .00036 + i * .2) + 12 * Math.sin(px * .0092 - t * .00028 + i * .11);
          var dx = px - sx, dy = base - sy;
          y += (dy > 0 ? 1 : -1) * 52 * Math.exp(-(dx * dx + dy * dy) / 42000);
          if(px === -20) x.moveTo(px, y); else x.lineTo(px, y);
        }
        x.stroke();
      }
      x.globalAlpha = 1;
    }
    function loop(now){ if(on && actual === 'marea') draw(now - start); requestAnimationFrame(loop); }
    size(); addEventListener('resize', size);
    if(reduced) return;
    var hero = c.parentElement;
    hero.addEventListener('pointermove', function(e){
      var r = c.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if(sx < -9000){ sx = mx; sy = my; }
    });
    hero.addEventListener('pointerleave', function(){ mx = sx = -9999; my = sy = -9999; });
    new IntersectionObserver(function(e){ on = e[0].isIntersecting; }).observe(hero);
    requestAnimationFrame(loop);
  })();

  /* ---------- La marea sube: el color del lago entra con el scroll ---------- */
  (function(){
    var box = document.getElementById('marea-lago'), c = document.getElementById('mareaCanvas');
    var x = c.getContext('2d'), img = box.querySelector('img'), W, H, dpr, vis = false, cur = 0;
    function size(){
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = box.clientWidth; H = box.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if(reduced && W) cover();
    }
    function cover(){
      var s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      var w = img.naturalWidth * s, h = img.naturalHeight * s;
      x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    }
    function target(){
      var r = box.getBoundingClientRect(), v = innerHeight;
      var p = (v - r.top - r.height * .12) / (v * .55 + r.height * .35);
      return Math.max(.02, Math.min(1, p));
    }
    function draw(t){
      cur += (target() - cur) * .08;
      var level = H * 1.06 - cur * (H * 1.2);
      x.clearRect(0, 0, W, H);
      x.save(); x.beginPath(); x.moveTo(0, H);
      var pts = [];
      for(var px = 0; px <= W + 8; px += 8){
        var y = level + 13 * Math.sin(px * .0085 + t * .0012) + 7 * Math.sin(px * .021 - t * .0019);
        pts.push([px, y]); x.lineTo(px, y);
      }
      x.lineTo(W, H); x.closePath(); x.clip(); cover(); x.restore();
      x.beginPath();
      pts.forEach(function(p, i){ i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); });
      x.strokeStyle = 'rgba(255,255,255,.72)'; x.lineWidth = 2; x.stroke();
    }
    function loop(t){ if(vis && W) draw(t); requestAnimationFrame(loop); }
    function boot(){
      size(); addEventListener('resize', size);
      if(reduced){ cur = 1; return; }
      new IntersectionObserver(function(e){ vis = e[0].isIntersecting; }).observe(box);
      requestAnimationFrame(loop);
    }
    if(img.complete && img.naturalWidth) boot(); else img.addEventListener('load', boot);
  })();

  if(!hasGsap || reduced) return;

  /* Entrada del logo de Marea, solo si la página abre en esa pestaña */
  if(actual === 'marea'){
    var logo = document.getElementById('heroLogo');
    logo.classList.add('entra');
    gsap.fromTo(logo, {'--p':'-16%'}, {'--p':'125%', duration:2.3, ease:'power2.inOut', delay:.15,
      onComplete:function(){ logo.classList.remove('entra'); }});
  }

  /* WoolBoom: la cuerda entre etapas se dibuja al llegar */
  document.querySelectorAll('.ola').forEach(function(p, i){
    var len = p.getTotalLength ? p.getTotalLength() || 80 : 80;
    gsap.fromTo(p, {strokeDasharray:len, strokeDashoffset:len}, {strokeDashoffset:0, duration:.9, delay:i * .35, ease:'power2.inOut',
      scrollTrigger:{trigger:'.steps-row', start:'top 78%', once:true}});
  });
})();
