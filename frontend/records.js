// The Spotify track ID drives both the link and the QR on the reverse.
const songs = [
  {
    "title": "Brillas",
    "artist": "León Larregui",
    "art": "night",
    "cover": recordArt["night"],
    "id": "6VuUMo1TusnqBxLTnr3hOI",
    "album": "Example cover",
    "color": "#655084"
  },
  {
    "title": "Cariño",
    "artist": "The Marías",
    "art": "flowers",
    "cover": recordArt["flowers"],
    "id": "16gJmoOqRt2lKmlXtDpWgH",
    "album": "Example cover",
    "color": "#a54460"
  },
  {
    "title": "Disfruto",
    "artist": "Carla Morrison",
    "art": "flora",
    "cover": recordArt["flora"],
    "id": "50WkRwFR0BAo6If7GtXnA8",
    "album": "Example cover",
    "color": "#607e62"
  },
  {
    "title": "Eres",
    "artist": "Café Tacvba",
    "art": "cherry",
    "cover": recordArt["cherry"],
    "id": "6kdCN6gTWLcLxmLXoUcwuI",
    "album": "Example cover",
    "color": "#8d1838"
  }
];

function recordPlaceholder(song) {
  // Keep the title identifiable even offline; never substitute another album's cover.
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="'+escape(song.color)+'"/><g stroke="#fff" fill="none" opacity=".18"><circle cx="400" cy="400" r="350" stroke-width="3"/><circle cx="400" cy="400" r="280" stroke-width="2"/><circle cx="400" cy="400" r="200" stroke-width="2"/></g><text x="400" y="145" font-size="34" fill="#fff6eb" font-family="Georgia" text-anchor="middle">'+escape(song.album)+'</text><text x="400" y="625" font-size="36" fill="#fff6eb" font-family="Georgia" text-anchor="middle">'+escape(song.title)+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg).replace(/'/g,'%27');
}

function setUpMusicPlayer(section) {
  if (!section || section.dataset.playerReady) return;
  section.dataset.playerReady='true';
  const button=section.querySelector('.listen-toggle'), panel=section.querySelector('.listen-panel'), host=section.querySelector('.listen-frame');
  let selected=songs[0], open=false;
  function setOpen(value) {
    open=value;panel.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    button.querySelector('span').textContent=open?'Cerrar reproductor':'Escuchar aquí';
    if(!open)host.replaceChildren();
  }
  function load() {
    if(!open)return;
    const existing=host.querySelector('iframe');
    if(existing?.dataset.track===selected.id)return;
    const frame=document.createElement('iframe');
    frame.dataset.track=selected.id;
    frame.title='Reproductor de Spotify: '+selected.title;
    frame.src='https://open.spotify.com/embed/track/'+selected.id+'?theme=0';
    frame.width='100%';frame.height='152';
    frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen=true;
    frame.setAttribute('loading','eager');
    host.replaceChildren(frame);
    panel.querySelector('.listen-external').href='https://open.spotify.com/track/'+selected.id;
  }
  section.addEventListener('trackchange',e=>{
    const song=songs.find(x=>x.id===e.detail?.id);
    if(!song || song.id===selected.id)return;
    selected=song;load();
  });
  button.addEventListener('click',()=>{setOpen(!open);load();});
  panel.querySelector('.listen-external').href='https://open.spotify.com/track/'+selected.id;
  window.addEventListener('pagehide',()=>setOpen(false));
}

function discTexture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  return new Disc3D.CanvasTexture(canvas);
}

function pressingNormal(reverse) {
  return discTexture(512, (ctx, n) => {
    const pixels = ctx.createImageData(n, n);
    const heights = new Float32Array(n * n);
    for (let i = 0; i < heights.length; i++) {
      const r = Math.hypot(i % n - n / 2, Math.floor(i / n) - n / 2);
      heights[i] = reverse ? .32 * Math.sin(r * 3.2) : .19 * Math.random() + .035 * Math.sin(r * 6);
    }
    for (let i = 0; i < heights.length; i++) {
      pixels.data[i * 4] = 128 + 127 * (heights[i] - heights[i + 1]);
      pixels.data[i * 4 + 1] = 128 + 127 * (heights[i] - heights[i + n]);
      pixels.data[i * 4 + 2] = pixels.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
}

// A narrow lathed strip, including both lips and the outside wall. The hub stays open.
function discBand(inner, outer, thickness, ripple, segments) {
  const points = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const t = side < 0 ? i / 6 : 1 - i / 6;
      const height = thickness * .5 * (1 - ripple * .4 * (1 - Math.cos(3 * Math.PI * t)));
      points.push([inner + (outer - inner) * t, side * height]);
    }
  }
  return lathe([...points, points[0]], segments);
}

function lathe(profile, segments) {
  const path = profile.map(([r, z]) => new Disc3D.Vector2(r, z));
  return new Disc3D.LatheGeometry(path, segments).rotateX(Math.PI / 2);
}

function makeDiscRenderer(canvas, scene, items, context) {
  const T = Disc3D;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .86;
  const room = discTexture(512, (ctx, n) => {
    ctx.fillStyle = '#1c1c24';
    ctx.fillRect(0, 0, n, n);
    for (const [x, width] of [[0, 35], [55, 11], [140, 80], [260, 12], [312, 24], [386, 22], [440, 18]]) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(x, 50, width, 390);
    }
  });
  room.mapping = T.EquirectangularReflectionMapping;
  const pmrem = new T.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(room);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.add(new T.AmbientLight(0xffffff, .3));
  for (const [color, power, x, y, z] of [
    [0xffeee2, .75, 3.5, -8, 4], [0x499ff5, .75, -5, 3, -2], [0xffffff, 1.9, 0, 6, 3]
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }

  const printNormal = pressingNormal(false);
  const metalNormal = pressingNormal(true);
  const hub = discTexture(256, (ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#d9dde4');
    gradient.addColorStop(.42, '#f0f2f5');
    gradient.addColorStop(.72, '#cfd4dc');
    gradient.addColorStop(1, '#b8bec8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff5c';
    for (let i = 0; i < size; i += 8) ctx.fillRect(0, i, size, 1);
  });
  hub.colorSpace = T.SRGBColorSpace;
  const face = new T.RingGeometry(.24, .974, 220, 1);
  const sheen = discTexture(512, (ctx, size) => {
    const gradient = ctx.createConicGradient(.25, size/2, size/2);
    for (const [t, value] of [[0,20],[.1,60],[.19,205],[.26,48],[.5,20],[.6,60],[.69,205],[.76,48],[1,20]]) {
      gradient.addColorStop(t, 'rgb(' + value + ' ' + value + ' ' + value + ')');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
  const edge = lathe([[.974,.005],[.993,.005],[1,-.002],[1,.002],[.993,-.005],[.974,-.005]], 256);
  const reverse = new T.MeshPhysicalMaterial({
    side: T.BackSide, color: 0x1a1e2a, metalness: 1, roughness: .23, clearcoat: .34,
    iridescence: 1, iridescenceIOR: 1.86, iridescenceThicknessRange: [900, 900],
    normalMap: metalNormal, normalScale: new T.Vector2(.5, .5),
    envMap: environment.texture, envMapIntensity: .55, clearcoatMap: sheen,
    iridescenceMap: sheen, emissive: 0x39334d, emissiveMap: sheen
  });
  const bands = [
    [edge, { roughness: .04, metalness: .55 }],
    [discBand(.14,.174,.0102*.96,.4,128), { map: hub, roughness: .547, transmission: .23, ior: 1.5 }],
    [discBand(.174,.214,.0102*.88,.12,128), { map: hub, color: 0x888b91, roughness: .28, metalness: .82 }],
    [discBand(.214,.24,.0102,.22,160), { roughness: .38, transmission: .68, thickness: .6, ior: 2, transparent: true }]
  ].map(([geometry, params]) => [geometry, new T.MeshPhysicalMaterial({ side: T.DoubleSide, ...params })]);
  for (const { model, image } of items) {
    const map = new T.Texture(image);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    map.needsUpdate = true;
    const print = new T.MeshPhysicalMaterial({
      map, metalness: .48, roughness: .42, clearcoat: .8,
      normalMap: printNormal, normalScale: new T.Vector2(.3, .3)
    });
    const front = new T.Mesh(face, print);
    const back = new T.Mesh(face, reverse);
    front.position.z = .005;
    back.position.z = -.005;
    model.add(front, back, ...bands.map(([shape, material]) => new T.Mesh(shape, material)));
  }

  return {
    resize: (width, height) => renderer.setSize(width, height, false),
    draw: camera => renderer.render(scene, camera),
    dispose() {
      const resources = new Set([environment, sheen]);
      scene.traverse(obj => {
        if (!obj.isMesh) return;
        const { geometry, material } = obj;
        resources.add(geometry).add(material).add(material.map).add(material.normalMap);
      });
      resources.forEach(resource => resource?.dispose());
      renderer.dispose();
      items.forEach(item => item.model.clear());
      scene.environment = null;
    }
  };
}

function setUpRecords(section, motion) {
  const T = Disc3D;
  const find = selector => section.querySelector(selector);
  const stage = find('.record-stage');
  const canvas = find('.discs');
  const doodle = find('.doodles');
  const pen = doodle.getContext('2d');
  const prev = find('.track-prev');
  const next = find('.track-next');
  const flip = find('.track-flip');
  const pause = find('.music-pause');
  const link = find('.track-link');
  const events = new AbortController();
  const on = (el, type, fn, opts = {}) => el.addEventListener(type, fn, { ...opts, signal: events.signal });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, .1, 50);
  camera.position.z = 4.4;
  camera.updateMatrixWorld();
  const rig = new T.Group();
  scene.add(rig);
  const clamp = T.MathUtils.clamp;
  const pi = Math.PI;
  const last = songs.length - 1;
  const initial = 0;
  const items = songs.map((song, index) => {
    const model = new T.Group();
    rig.add(model);
    const url = 'https://open.spotify.com/track/' + song.id;
    const node = document.createElement('button');
    node.className = 'record';
    node.type = 'button';
    node.dataset.index = index;
    node.hidden = true;
    const placeholder = recordPlaceholder(song);
    node.style.setProperty('--art', 'url("' + song.cover + '"), url("' + placeholder + '")');
    const qr = discQR(0, 'M');
    qr.addData(url);
    qr.make();
    const sticker = document.createElement('span');
    sticker.className = 'record-qr';
    sticker.setAttribute('aria-hidden', 'true');
    sticker.innerHTML = qr.createSvgTag({ scalable: true, cellSize: 4 });
    node.append(sticker);
    stage.append(node);
    return { ...song, model, node, url, placeholder, image: new Image(), offset: index - initial, turn: 0 };
  });

  let active = initial, position = initial, back = false;
  let width, height, mobile, focal, gpu, mounted = false;
  let visible = false, paused = false, frame = 0, previousTime = 0;
  let movement, drag, hover = false, strokeTime = 0, jitter = [];
  let twist = 0, speed = 0, springTime = 0;
  let selectionSpeed = 0;

  function describe() {
    const song = items[active];
    find('.track-info h3').textContent = song.title;
    find('.artist').textContent = song.artist;
    const number = n => String(n).padStart(2, '0');
    find('.track-count').textContent = number(active + 1) + ' / ' + number(items.length);
    link.href = song.url;
    section.dispatchEvent(new CustomEvent('trackchange', { detail: { id: song.id } }));
    link.setAttribute('aria-label', 'Abrir ' + song.title + ' en Spotify');
    prev.disabled = active === 0;
    next.disabled = active === last;
    flip.setAttribute('aria-pressed', back);
    flip.querySelector('span').textContent = back ? 'Ver portada' : 'Dar vuelta';
    flip.setAttribute('aria-label', back ? 'Ver portada de ' + song.title : 'Dar vuelta y ver el QR de ' + song.title);
    items.forEach(({ node, title, artist }, index) => {
      const selected = index === active;
      node.tabIndex = selected ? 0 : -1;
      node.setAttribute('aria-label', title + ', ' + artist + '. ' +
        (selected ? back ? 'Código QR de Spotify. Volver a la portada' : 'Dar vuelta para ver el QR' : 'Elegir canción'));
    });
  }

  // Fit in projected space so a tilted circle stays round in its own plane.
  const point = new T.Vector3();
  function fit(turn) {
    const radius = mobile ? 1.5 : 1;
    const maxX = width * (mobile ? .43 : .285);
    const maxY = height * .439;
    const rotation = new T.Euler(-pi/6 * (1-turn), -pi/6 * (1-turn), 0);
    const rim = Array.from({ length: 48 }, (_, i) => {
      const angle = i * pi / 24;
      return new T.Vector3(radius * Math.cos(angle), radius * Math.sin(angle) + .06, 0).applyEuler(rotation);
    });
    let low = 0, high = 2.4;
    for (let step = 0; step < 24; step++) {
      const s = (low + high) / 2;
      const fits = rim.every(p => {
        const projection = focal * s / (camera.position.z - p.z * s);
        return Math.abs(p.x * projection) <= maxX && Math.abs(p.y * projection) <= maxY;
      });
      if (fits) low = s;
      else high = s;
    }
    return low;
  }

  let frontSize, backSize;
  function sizeStage() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    mobile = width <= 991;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    focal = height / (2 * Math.tan(pi / 9));
    const dpr = Math.min(devicePixelRatio, 1.5);
    doodle.width = Math.round(width * dpr);
    doodle.height = Math.round(height * dpr);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    frontSize = fit(0);
    backSize = fit(1);
    gpu?.resize(width, height);
    schedule(true);
  }

  // Project the accessible hit area and sharp SVG sticker with the WebGL camera.
  // If the GPU is unavailable these same planes also carry the photographs.
  function placeNode({ node, model }) {
    const m = model.matrixWorld.elements;
    const scale = focal / camera.position.z;
    const k = scale / 384;
    const matrix = [
      m[0]*k, -m[1]*k, m[2]*k, 0,
      -m[4]*k, m[5]*k, -m[6]*k, 0,
      m[8]*k, -m[9]*k, m[10]*k, 0,
      m[12]*scale, -m[13]*scale, m[14]*scale, 1
    ];
    node.style.transform = 'perspective(' + focal + 'px) matrix3d(' + matrix.join(',') + ')';
  }

  function compose() {
    const faceOn = T.MathUtils.smoothstep(items[active].turn, 0, 1);
    rig.rotation.set(-pi/6 * (1-faceOn), -pi/6 * (1-faceOn), 0);
    rig.scale.setScalar(frontSize + (backSize - frontSize) * faceOn);
    for (const item of items) {
      const { model, node, offset: m } = item;
      const delta = Math.abs(m);
      const theta = .35 * m;
      const emphasis = 1 - Math.min(1, delta);
      const lean = clamp(selectionSpeed * .055, -.3, .3);
      const dip = Math.min(.09, Math.abs(selectionSpeed) * .014);
      if (mobile) {
        const d = Math.min(delta, 2.5);
        model.position.set(2.2*m, -d, -.5*d);
        model.scale.setScalar(.6 + .9*emphasis);
      } else {
        model.position.set(Math.sin(theta)*2.3*2.4, 0, (1-Math.cos(theta))*2.4);
        model.scale.setScalar(.8 + .2*emphasis);
      }
      // Compensate for the near edge of the tilted row on a narrow stage.
      // Ease this offset away when the selected QR is parallel to the screen.
      const tilt = 1 - faceOn;
      if (mobile) {
        model.position.x -= tilt * delta * (m > 0 ? .30 : .43);
        model.position.y += tilt * Math.min(delta, 2.5) * (m > 0 ? 1.16 : .52);
        model.position.z -= tilt * delta * .1;
      } else if (m > 0) {
        model.position.x -= tilt * m * .16;
        model.position.z -= tilt * m * .78;
      }
      model.position.y += .06*emphasis - dip;
      const yaw = mobile ? 0 : -theta;
      model.rotation.set(lean, yaw + T.MathUtils.smoothstep(item.turn, 0, 1)*pi + emphasis*twist, lean*.32, 'YXZ');
      node.style.zIndex = delta < .5 ? 3 : 1;
      node.hidden = false;
    }
    rig.updateMatrixWorld(true);
    items.forEach(placeNode);
    if (gpu) {
      try { gpu.draw(camera); stage.classList.add('has-gl'); }
      catch { fallback(); }
    }
  }

  function drawLoops(dt) {
    pen.clearRect(0, 0, width, height);
    if (!hover || back || drag || motion.matches) {
      strokeTime = 0;
      return;
    }
    const before = Math.floor(strokeTime * 10);
    strokeTime += dt;
    if (!jitter.length || before !== Math.floor(strokeTime * 10)) {
      jitter = Array.from({ length: 48 }, () => (Math.random() * 2 - 1) * .028);
    }
    const model = items[active].model;
    const radius = focal * rig.scale.x * model.scale.x / camera.position.z;
    pen.strokeStyle = '#201222';
    pen.lineCap = pen.lineJoin = 'round';
    pen.lineWidth = Math.max(1, .012 * radius);
    for (let loop = 0; loop < 2; loop++) {
      const sweep = clamp((strokeTime / .68 - loop * .4) / .6, 0, 1);
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const angle = pi*2*i/24 - 1 + loop*.4;
        const r = 1.06 + loop*.045 + jitter[loop * 24+i];
        point.set(Math.cos(angle)*r, Math.sin(angle)*r, 0).applyMatrix4(model.matrixWorld).project(camera);
        pts.push([(point.x+1)*width/2, (1-point.y)*height/2]);
      }
      pen.beginPath();
      pen.moveTo((pts[0][0]+pts[23][0])/2, (pts[0][1]+pts[23][1])/2);
      for (let i = 0; i < 24; i++) {
        const a = pts[i], b = pts[(i+1)%24];
        pen.quadraticCurveTo(...a, (a[0]+b[0])/2, (a[1]+b[1])/2);
      }
      const length = radius * 7.5;
      pen.setLineDash([length * sweep, length]);
      pen.stroke();
    }
  }

  function ease(t) {
    // Invert x for cubic-bezier(.32,.72,0,1).
    let a = 0, b = 1;
    for (let i = 0; i < 14; i++) {
      const u = (a+b)/2;
      if (.96*u*(1-u)**2 + u**3 < t) a = u;
      else b = u;
    }
    return 2.16*b*(1-b)**2 + 3*b*b*(1-b) + b**3;
  }

  let dirty = true;
  function schedule(redraw = false) {
    dirty ||= redraw;
    if (!frame && mounted && visible && !document.hidden && !paused) frame = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    previousTime = frame = 0;
  }
  function tick(time) {
    frame = 0;
    const dt = previousTime ? Math.min(.05, (time-previousTime)/1000) : 1/60;
    previousTime = time;
    let changed = dirty;
    dirty = false;
    let following = false;
    if (motion.matches) {
      movement = null;
      position = active;
      selectionSpeed = twist = speed = 0;
    }
    if (movement) {
      const t = Math.min(1, (movement.time += dt) / .46);
      position = t === 1 ? active : movement.from + (active-movement.from)*ease(t);
      if (t === 1) movement = null;
    }
    const velocity = (position - (active - items[active].offset)) * 11;
    selectionSpeed = motion.matches ? 0 : velocity;
    for (const [index, item] of items.entries()) {
      const target = index-position;
      const diff = target - item.offset;
      const turn = Number(index === active && back);
      if (diff || item.turn !== turn) {
        changed = true;
        const rate = movement ? Math.max(6.5, 15-1.15*Math.abs(target)) : 11;
        const blend = 1 - Math.exp(-rate*dt);
        item.offset = motion.matches || Math.abs(diff)<.0005 ? target : item.offset+diff*blend;
        if (turn !== item.turn) {
          item.turn = motion.matches ? turn : clamp(item.turn + Math.sign(turn-item.turn)*dt/.67, 0, 1);
        }
        following ||= item.offset !== target || item.turn !== turn;
      }
    }
    if (!drag && (twist || speed)) {
      springTime += dt;
      speed += (-(9.5**2) * twist - 12*speed) * dt;
      speed *= .89 ** (60*dt);
      twist += speed * dt;
      if (springTime >= 1.2 || Math.abs(twist)+Math.abs(speed)<.001) speed = twist = 0;
      changed = true;
    }
    if (changed) compose();
    drawLoops(dt);
    const drawing = hover && !back && !drag && !motion.matches;
    if (movement || following || (!drag && twist) || drawing) schedule();
    else previousTime = 0;
  }

  function setPaused(value) {
    paused = value;
    const label = paused ? 'Continuar animación' : 'Pausar animación';
    pause.title = label;
    pause.setAttribute('aria-label', label);
    pause.querySelector('path').setAttribute('d', paused ? 'M6 4l13 8-13 8Z' : 'M8 5v14M16 5v14');
    if (paused) stop();
    else schedule(true);
  }

  function choose(index) {
    const focused = stage.contains(document.activeElement);
    active = clamp(index, 0, last);
    movement = { from: position, time: 0 };
    back = hover = false;
    describe();
    if (focused) items[active].node.focus({ preventScroll: true });
    setPaused(false);
  }
  function turnOver() {
    back = !back;
    if (back) hover = false;
    describe();
    setPaused(false);
  }
  on(prev, 'click', () => choose(active-1));
  on(next, 'click', () => choose(active+1));
  on(flip, 'click', turnOver);
  on(pause, 'click', () => setPaused(!paused));
  on(find('.music-reset'), 'click', () => {
    speed = twist = 0;
    choose(initial);
  });
  on(section, 'keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const targets = { ArrowLeft: active-1, ArrowRight: active+1, Home: 0, End: last };
    if (Object.hasOwn(targets, e.key)) {
      e.preventDefault();
      choose(targets[e.key]);
    }
  });

  let ignoreClick = false;
  const hit = e => e.target.closest('.record');
  on(stage, 'click', e => {
    const node = hit(e);
    if (!node || (ignoreClick && e.detail)) return;
    const index = Number(node.dataset.index);
    if (index === active) turnOver();
    else choose(index);
  });
  on(stage, 'pointerover', e => {
    if (e.pointerType !== 'touch' && hit(e) === items[active].node) {
      hover = true;
      schedule();
    }
  });
  function clearLoop() {
    hover = false;
    schedule();
  }
  on(stage, 'pointerout', clearLoop);
  on(stage, 'focusout', clearLoop);
  on(stage, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    ignoreClick = false;
    const spin = hit(e) === items[active].node && (e.pointerType === 'mouse' || e.altKey) && !back && !motion.matches;
    drag = { id: e.pointerId, start: e.clientX, y: e.clientY, origin: position, last: e.clientX, spin, moved: false };
  });
  on(stage, 'pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.start;
    if (!drag.moved) {
      if (Math.abs(dx) <= 5 || Math.abs(dx) < Math.abs(e.clientY-drag.y)) return;
      stage.setPointerCapture(e.pointerId);
      drag.moved = ignoreClick = true;
      movement = null;
      setPaused(false);
    }
    if (drag.spin) {
      const delta = .95 * (e.clientX - drag.last) / Math.min(width, height) * pi;
      twist += delta;
      speed = clamp(speed*.68 + delta*.32, -.5, .5);
      springTime = 0;
    } else if (!motion.matches) {
      position = clamp(drag.origin - dx / Math.min(width*.55, height*.8), 0, last);
      if (Math.round(position) !== active) {
        active = Math.round(position);
        back = false;
        describe();
      }
    }
    drag.last = e.clientX;
    schedule(true);
  });
  function release(e) {
    if (e.pointerId !== drag?.id) return;
    const { moved, spin, start, last: end, origin } = drag;
    drag = null;
    if (moved && !spin) {
      const direction = Math.sign(start-end);
      const swipe = Math.abs(start-end) > Math.min(62, width*.12);
      const nearest = Math.round(position);
      choose(swipe && nearest === Math.round(origin) ? nearest+direction : nearest);
    } else if (moved) {
      speed *= 60;
      schedule(true);
    }
  }
  on(stage, 'pointerup', release);
  on(stage, 'pointercancel', release);
  // Touch transfers implicit capture from the button to the whole stage on a swipe.
  on(stage, 'lostpointercapture', e => {
    if (e.target === stage) release(e);
  });

  let wheelTime = -Infinity, stepTime = -Infinity, envelope = 0, intent = 0, direction = 0;
  on(stage, 'wheel', e => {
    if (e.ctrlKey || e.metaKey || drag) return;
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    // Vertical wheel gestures should scroll the page, not trap the reader in the album.
    if (!horizontal && !e.shiftKey) return;
    const delta = (horizontal ? e.deltaX : e.deltaY) * (e.deltaMode ? 16 : 1);
    const magnitude = Math.abs(delta);
    if (magnitude < .3) return;
    const sign = Math.sign(delta);
    const gap = e.timeStamp - wheelTime;
    const reset = gap > 150 || sign !== direction;
    const peak = reset ? 0 : envelope * Math.exp(-gap / 550);
    if (reset) intent = 0;
    direction = sign;
    wheelTime = e.timeStamp;
    envelope = Math.max(peak, magnitude);
    if (active+sign < 0 || active+sign > last) return;
    e.preventDefault();
    if (!reset && magnitude < peak * (gap > 130 ? 1 : .7)) return;
    intent += Math.min(24, magnitude);
    if (intent >= 6 && e.timeStamp-stepTime >= (magnitude >= 40 ? 90 : 190)) {
      intent = 0;
      stepTime = e.timeStamp;
      choose(active+sign);
    }
  }, { passive: false });

  function fallback() {
    stage.classList.remove('has-gl');
    try { gpu?.dispose(); } catch (error) { console.warn('WebGL cleanup', error); }
    gpu = null;
  }

  let loading = false;
  async function mount() {
    if (loading) return;
    loading = true;
    await Promise.all(items.map(async item => {
      // A remote cover must be CORS-readable for WebGL. If it isn't, the CSS
      // disc still displays the real image as a regular background.
      if (/^https?:/.test(item.cover)) item.image.crossOrigin = 'anonymous';
      item.image.src = item.cover;
      let timer;
      try {
        await Promise.race([item.image.decode(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Cover timeout')), 3500); })]);
      } catch {
        item.imageFailed = true;
      } finally { clearTimeout(timer); }
    }));
    if (events.signal.aborted) return;
    try {
      const context = items.some(item => item.imageFailed) ? null : canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (context) gpu = makeDiscRenderer(canvas, scene, items, context);
    } catch {
      fallback();
    }
    mounted = true;
    sizeStage();
  }
  const near = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      near.disconnect();
      mount().catch(error => { console.warn('Discos no disponibles', error); events.abort(); stop(); showMusicFallback(section); });
    }
  }, { rootMargin: '480px' });
  const inView = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule(true);
    else stop();
  });
  const resize = new ResizeObserver(sizeStage);
  describe();
  near.observe(stage);
  inView.observe(stage);
  resize.observe(stage);
  on(canvas, 'webglcontextlost', e => {
    e.preventDefault();
    fallback();
    schedule(true);
  });
  on(motion, 'change', () => setPaused(false));
  on(document, 'visibilitychange', () => document.hidden ? stop() : schedule(true));
  on(window, 'pageshow', () => schedule(true));
  on(window, 'pagehide', e => {
    stop();
    if (e.persisted) return;
    events.abort();
    near.disconnect();
    inView.disconnect();
    resize.disconnect();
    fallback();
  });
}

;
