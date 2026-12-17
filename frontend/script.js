const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function countdownParts(target, now) {
  const remaining = Math.max(0, target - now);
  const seconds = Math.ceil(remaining / 1000);
  return { remaining, parts: [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60] };
}

function startCountdown() {
  const panel = document.querySelector('.countdown');
  // Preview is restricted to local development.
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const preview = local && new URLSearchParams(location.search).get('preview') === '1';
  const target = anniversary.unlockAt == null || preview ? Date.now() + 4000 : Date.parse(anniversary.unlockAt);
  const date = panel.querySelector('time');
  if (anniversary.unlockAt && Number.isFinite(Date.parse(anniversary.unlockAt))) {
    date.dateTime = anniversary.unlockAt;
    date.textContent = new Date(anniversary.unlockAt).toLocaleString();
  } else date.textContent = 'Demostración de cuatro segundos';
  const button = panel.querySelector('.remaining');
  const digits = button.querySelectorAll('b');
  const accessibleTime = panel.querySelector('[role="timer"]');
  const units = ['día', 'hora', 'minuto', 'segundo'];
  if (!Number.isFinite(target)) {
    button.disabled = true;
    accessibleTime.textContent = 'No se pudo leer la fecha de la sorpresa.';
    panel.querySelector('h1').textContent = 'Fecha no disponible';
    return;
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  const tick = 75;
  const ticksPerDigit = 2;
  let firstView = true;
  let startedAt = null;
  let timer;
  let finished = false;

  function resetDigits() {
    if (startedAt === null) return;
    startedAt = null;
    update();
  }

  function update() {
    clearTimeout(timer);
    if (finished) return;
    if (document.hidden) {
      startedAt = null;
      return;
    }

    // Recompute from the actual clock on each tick, including after a sleeping phone wakes.
    const { remaining, parts } = countdownParts(target, Date.now());
    if (remaining === 0) {
      finished = true;
      events.abort();
      digits.forEach(field => { field.textContent = '00'; });
      accessibleTime.textContent = 'Terminó la cuenta regresiva.';
      button.disabled = true;
      askQuestion(panel);
      return;
    }

    if (firstView) {
      firstView = false;
      if (!reducedMotion.matches) startedAt = performance.now();
    }

    const actual = parts.map((value, index) =>
      `${value} ${units[index]}${value === 1 ? '' : 's'}`
    ).join(', ');
    if (accessibleTime.textContent !== actual) accessibleTime.textContent = actual;

    // Resolve the digits from left to right against the current time, even across a rollover.
    const values = parts.map(value => String(value).padStart(2, '0'));
    const count = values.join('').length;
    let step = 0;
    let resolved = count;
    let delay = (remaining - 1) % 1000 + 1;
    if (startedAt !== null) {
      const elapsed = performance.now() - startedAt;
      step = Math.floor(elapsed / tick);
      resolved = Math.floor(step / ticksPerDigit);
      if (resolved >= count) {
        startedAt = null;
      } else {
        delay = Math.min(delay, Math.ceil(tick - elapsed % tick));
      }
    }
    let position = 0;
    digits.forEach((field, index) => {
      const text = values[index].replace(/\d/g, digit => {
        const i = position++;
        return i < resolved ? digit : String((step * 17 + i * 7 + 3) % 10);
      });
      if (field.textContent !== text) field.textContent = text;
    });
    timer = setTimeout(update, delay);
  }

  function scramble() {
    if (reducedMotion.matches) return;
    startedAt = performance.now();
    update();
  }

  button.addEventListener('pointerenter', scramble, options);
  button.addEventListener('focus', scramble, options);
  button.addEventListener('click', scramble, options);
  button.addEventListener('pointerleave', resetDigits, options);
  button.addEventListener('blur', resetDigits, options);
  reducedMotion.addEventListener('change', resetDigits, options);
  document.addEventListener('visibilitychange', update, options);
  window.addEventListener('pageshow', update, options);
  window.addEventListener('pagehide', () => {
    clearTimeout(timer);
    startedAt = null;
  }, options);
  update();
}

// Keep the zeros in view for a beat, then shift focus from the clock to the question.
async function focusQuestion(panel, dialog) {
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 900))]);
  panel.classList.add('is-finished');
  if (reducedMotion.matches || !panel.animate) {
    dialog.showModal();
    return;
  }

  const animations = [];
  const ease = 'cubic-bezier(.2,.715,.205,.99)';
  function play(element, frames, delay, duration = 800) {
    const motion = element.animate(frames, { delay, duration, easing: ease, fill: 'both' });
    animations.push(motion);
    if (document.hidden) motion.pause();
    if (reducedMotion.matches) motion.finish();
    return motion;
  }
  function syncVisibility() {
    for (const motion of animations) {
      if (motion.playState === 'finished') continue;
      if (document.hidden) motion.pause();
      else motion.play();
    }
  }
  function finish() {
    if (reducedMotion.matches) animations.forEach(motion => motion.finish());
  }
  document.addEventListener('visibilitychange', syncVisibility);
  reducedMotion.addEventListener('change', finish);

  // Map the reference's four focus ramps to the two lines and two halves of the clock.
  const lines = panel.querySelectorAll('h1 span');
  const fields = Array.from(panel.querySelectorAll('b'));
  const groups = [[lines[0]], [lines[1]], fields.slice(0, 2), fields.slice(2)];
  const ramps = [[8, 0], [0, 8], [8, 0], [8, 2]];
  const hold = 250;
  groups.forEach((group, index) => {
    const glyphs = [];
    for (const element of group) {
      element.replaceChildren(...Array.from(element.textContent, char => {
        if (char === ' ') return char;
        const glyph = document.createElement('span');
        glyph.className = 'glyph';
        glyph.textContent = char;
        glyphs.push(glyph);
        return glyph;
      }));
    }
    const [from, to] = ramps[index];
    glyphs.forEach((glyph, i) => {
      const blur = from + (to - from) * i / (glyphs.length - 1);
      play(glyph, [{ filter: 'blur(0px)' }, { filter: `blur(${blur}px)` }],
        hold + (index + 1) * 100 + i * 20);
    });
  });

  try {
    const clear = { filter: 'blur(0px)', opacity: 1, transform: 'none', offset: 0 };
    const layers = panel.querySelectorAll('h1, .remaining');
    await Promise.all(Array.from(layers, layer => play(layer, [clear], hold + 200).finished));
    dialog.showModal();
    play(dialog, [
      { opacity: 0, transform: 'translateY(14px) scale(.96)' },
      { opacity: 1, transform: 'none' }
    ], 0, 500);
    play(dialog.querySelector('.answer'), [
      { opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }
    ], 80, 300);
    await Promise.all(animations.map(motion => motion.finished));
  } finally {
    document.removeEventListener('visibilitychange', syncVisibility);
    reducedMotion.removeEventListener('change', finish);
  }
}

function askQuestion(panel) {
  const dialog = document.querySelector('.question');
  const input = dialog.querySelector('input');
  const hint = dialog.querySelector('#answer-hint');
  dialog.querySelector('#question-title').textContent = anniversary.question;
  // The countdown has ended. Closing the question would leave a dead screen.
  dialog.addEventListener('cancel', event => event.preventDefault());
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    hint.textContent = '';
  });
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const answer = input.value.trim().toLowerCase();
    if (!anniversary.answers.some(value => String(value).trim().toLowerCase() === answer)) {
      input.setAttribute('aria-invalid', 'true');
      hint.textContent = answer ? anniversary.hint : 'Escribe tu respuesta ♡';
      input.focus();
      input.select();
      return;
    }
    dialog.close();
    dialog.remove();
    panel.remove();
    showSurprise();
  });
  focusQuestion(panel, dialog).catch(() => {
    panel.classList.add('is-finished');
    if (dialog.isConnected && !dialog.open) dialog.showModal();
  });
}

// Fit the lettering to the real wheel, using its own coordinates rather than
// anchoring it to the button. Leave room for glyph ascenders and the CTA.
function mottoGeometry(width, height, wheelWidth, wheelTop, shift) {
  const center = wheelWidth / 2;
  const room = height - wheelTop - shift;
  const font = Math.max(18, Math.min(88, width * .071, height * .102, room * .39, center * .21));
  const inset = font * 1.16 + 12;
  const radius = Math.max(10, center - inset);
  const drop = Math.max(8, room - inset - 16);
  const horizontal = Math.asin(Math.min(.94, width * .46 / radius));
  const vertical = Math.acos(1 - Math.min(1, drop / radius));
  const half = Math.max(.07, Math.min(horizontal, vertical, .99));
  const gap = 2 * half * 180 / Math.PI + 7;
  const length = 2 * radius * half * .97;
  return { center, font, inset, radius, half, gap, length };
}

function setUpStory() {
  const story = document.querySelector('.story');
  const cover = story.querySelector('.cover');
  const title = story.querySelector('.cover-art');
  const heart = title.querySelector('.crystal-heart');
  const tint = story.querySelector('.blush');
  const wheel = story.querySelector('.wheel');
  const mottoRing = story.querySelector('.story-motto-ring');
  const mottoSvg = wheel.querySelector('.story-motto');
  const mottoPath = mottoSvg.querySelector('#motto-arc');
  const mottoGroups = [...mottoRing.children];
  let mottoLayout;
  const portrait = window.matchMedia('(max-aspect-ratio: 6/5)');
  const pucca = story.querySelector('.pucca');
  const garu = story.querySelector('.garu');
  const sparks = Array.from(story.querySelectorAll('.sparks img'));
  const flights = [
    { start: .65, end: .94, direction: 1, tilt: 15 },
    { start: .71, end: 1, direction: -1, tilt: -36 },
    { start: .84, end: 1, direction: 0, tilt: -12 }
  ];
  const link = story.querySelector('.story-link');
  const label = link.querySelector('.story-label');
  let frame = 0;
  let width, height, distance, figureWidth;
  let previousScroll;

  function portion(value, from, to) {
    return Math.max(0, Math.min(1, (value - from) / (to - from)));
  }

  function updateLink(atKiss) {
    const target = atKiss ? '#recuerdos' : '#beso';
    if (link.getAttribute('href') === target) return;
    link.setAttribute('href', target);
    label.textContent = atKiss ? 'Ver nuestros recuerdos' : 'Baja para ver el beso';
  }

  function draw() {
    frame = 0;
    const scroll = Math.max(0, Math.min(distance, -story.getBoundingClientRect().top));
    if (scroll === previousScroll) return;
    previousScroll = scroll;
    const progress = distance ? scroll / distance : 1;
    const upright = portrait.matches;
    const approach = portion(progress, 0, .68);
    const settle = Math.sin(approach * Math.PI / 2);
    // Both figures pivot at the lips. A short retreat separates the two kisses.
    const retreat = Math.sin(Math.PI * portion(progress, .68, .87)) ** 2;
    const outset = Math.min(width * .255, width * .46 - figureWidth * .75);
    const x = outset * (1 - settle) + retreat * figureWidth * .065;
    const arc = Math.sin(approach * Math.PI);
    const y = height * ((upright ? .012 : -.045) * (1 - settle) - arc * .023 - settle * .033);
    const angle = (1 - settle) * 13 + retreat * 2;
    const scale = 1 - (1 - settle) * .21;
    pucca.style.transform = `translate3d(${-x}px, ${y}px, 0) rotate(${-angle}deg) scale(${scale})`;
    garu.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;
    pucca.classList.toggle('is-looking', progress < .36);
    garu.classList.toggle('is-looking', progress < .48);

    const lift = portion(progress, 0, .37);
    const rise = (upright ? .07 : .145) * height * (1 - lift);
    const shrink = 1 - (upright ? .34 : .51) * lift;
    title.style.transform = `translateY(${rise}px) scale(${shrink})`;
    heart.style.transform = `rotate(${lift * 16}deg)`;
    wheel.style.transform = `translateY(${settle * height * (upright ? .061 : .078)}px)`;
    // Rotate the three fragments around a shared center, in reading order.
    // Scroll back to rewind; slow slightly near each centered phrase.
    const passage = progress * 2;
    const segment = Math.min(1, Math.floor(passage));
    const local = passage - segment;
    const eased = local * local * (3 - 2 * local);
    const { center, gap } = mottoLayout;
    const mottoAngle = -gap * (segment + eased);
    mottoRing.setAttribute('transform', `rotate(${mottoAngle} ${center} ${center})`);
    tint.style.opacity = .8 * settle;
    sparks.forEach((spark, index) => {
      const { start, end, direction, tilt } = flights[index];
      const flight = portion(progress, start, end);
      const drift = direction * flight * figureWidth * .29;
      const above = height * .033 + flight * Math.min(height * .205, figureWidth * .65);
      spark.style.opacity = Math.min(1, flight * 8) * (1 - portion(flight, .72, 1));
      spark.style.transform = `translate3d(${drift}px, ${-above}px, 0) rotate(${tilt * flight}deg)`;
    });
    updateLink(progress >= .86);
  }

  function measure() {
    previousScroll = undefined;
    width = cover.clientWidth;
    height = cover.clientHeight;
    distance = Math.max(0, story.offsetHeight - height);
    figureWidth = pucca.offsetWidth;
    const size = wheel.clientWidth;
    mottoLayout = mottoGeometry(width, height, size, wheel.offsetTop, height * (portrait.matches ? .061 : .078));
    const { center, font, radius, half, gap, length } = mottoLayout;
    mottoSvg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    mottoSvg.style.setProperty('--motto-size', font + 'px');
    const x = radius * Math.sin(half);
    const y = center - radius * Math.cos(half);
    mottoPath.setAttribute('d', `M ${center-x} ${y} A ${radius} ${radius} 0 0 1 ${center+x} ${y}`);
    const proportions = [.91, .76, 1];
    mottoGroups.forEach((group, index) => {
      group.setAttribute('transform', `rotate(${index * gap} ${center} ${center})`);
      group.querySelector('textPath').setAttribute('textLength', length * proportions[index]);
    });
    draw();
  }

  function onScroll() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function configure() {
    // Keep the reader's place if changing motion settings shortens the intro.
    const before = story.getBoundingClientRect().bottom;
    story.classList.toggle('is-moving', !reducedMotion.matches);
    if (before < innerHeight / 2) {
      window.scrollBy({ top: story.getBoundingClientRect().bottom - before, behavior: 'instant' });
    }
    if (reducedMotion.matches) {
      window.removeEventListener('scroll', onScroll);
    } else {
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    measure();
  }

  configure();
  reducedMotion.addEventListener('change', configure);
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
}

function setUpAlbum() {
  const book = document.querySelector('#fotos');
  const spreads = Array.from(book.querySelectorAll('.spread'));
  const controls = document.querySelector('.album-nav');
  const [previous, next] = controls.querySelectorAll('button');
  const counter = controls.querySelector('.counter');
  const status = controls.querySelector('[role="status"]');
  const strips = 24;
  const duration = 690;
  let index = 0;
  let turn = null;
  let drag = null;
  let frame = 0;

  function showSpread(page) {
    index = page;
    spreads.forEach((spread, i) => {
      spread.classList.toggle('is-current', i === index);
      spread.classList.remove('incoming');
      spread.setAttribute('aria-hidden', i !== index);
    });
    const focused = document.activeElement;
    previous.disabled = index === 0;
    next.disabled = index === spreads.length - 1;
    if ((focused === previous && previous.disabled) || (focused === next && next.disabled)) {
      book.focus({ preventScroll: true });
    }
    const pad = value => String(value).padStart(2, '0');
    counter.textContent = pad(index + 1) + ' / ' + pad(spreads.length);
    const heading = spreads[index].querySelector('h3');
    const title = Array.from(heading.childNodes, node => node.textContent.trim()).filter(Boolean).join(' ');
    status.textContent = 'Recuerdo ' + (index + 1) + ' de ' + spreads.length + '. ' + title;
  }

  function settle(commit) {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!turn) return;
    const page = commit ? turn.destination : index;
    turn.layer.remove();
    delete book.dataset.turn;
    turn = null;
    showSpread(page);
  }

  // Index a slice from the physical outside of its own face. The reverse
  // samples the opposite end of the next leaf so the type reads normally.
  function makeFace(source, offset, width, reverse) {
    const face = document.createElement('div');
    face.className = reverse ? 'turn-face turn-back' : 'turn-face';
    const page = document.createElement('div');
    page.className = 'turn-page';
    page.style.width = width + 'px';
    page.style.left = (.45 - offset) + 'px';
    const copy = source.cloneNode(true);
    copy.classList.remove('is-current', 'incoming');
    page.append(copy);
    face.append(page);
    return face;
  }

  function begin(direction) {
    const destination = index + direction;
    if (!spreads[destination]) return;
    const origin = spreads[index];
    const target = spreads[destination];
    const mobile = matchMedia('(max-width: 650px)').matches;
    const forward = direction > 0;
    const front = mobile ? origin : origin.querySelector(forward ? 'figcaption' : '.print');
    const back = mobile ? target : target.querySelector(forward ? '.print' : 'figcaption');
    const half = parseFloat(getComputedStyle(book).width) / 2;
    const width = mobile ? half * 2 : half;
    const step = half / strips;
    const layer = document.createElement('div');
    layer.className = 'turn-leaf';
    layer.setAttribute('aria-hidden', 'true');
    const shadow = document.createElement('div');
    shadow.className = 'turn-shadow';
    layer.append(shadow);
    const slices = [];
    for (let i = 0; i < strips; i++) {
      const strip = document.createElement('div');
      strip.className = 'turn-strip';
      strip.style.width = step + 'px';
      const j = forward ? i : strips - 1 - i;
      const frontX = j * step + (mobile && forward ? half : 0);
      const backX = (strips - 1 - j) * step + (mobile && !forward ? half : 0);
      strip.append(makeFace(front, frontX, width, false), makeFace(back, backX, width, true));
      slices.push({ strip, bend: bendAt((i + .5) / strips), edge: bendAt((i + 1) / strips) });
      layer.append(strip);
    }
    turn = { direction, destination, half, step, layer, shadow, slices, progress: 0 };
    target.classList.add('incoming');
    book.dataset.turn = direction;
    book.append(layer);
  }

  function bendAt(s) {
    return -.88 * Math.sin(Math.PI * s) + .22 * Math.sin(2 * Math.PI * s);
  }

  // Share the light at each hinge so the gloss sweeps across a single sheet.
  function lighting(angle) {
    const slope = Math.abs(Math.sin(angle));
    const shade = .32 * slope * slope;
    const gloss = .13 * Math.exp(-(((slope - .55) / .21) ** 2));
    const value = Math.round(232 * gloss / (shade + gloss));
    return `rgba(${value + 22},${value + 14},${value + 10},${shade + gloss})`;
  }

  function render(progress) {
    turn.progress = progress;
    const { direction, half, step, shadow, slices } = turn;
    const curl = Math.sin(Math.PI * progress);
    let x = half, z = .1;
    shadow.style.opacity = curl * .68;
    let light = lighting(-Math.PI * progress);
    for (const { strip, bend, edge } of slices) {
      const angle = direction * (-Math.PI * progress + bend * curl);
      const dx = direction * step * Math.cos(angle);
      const dz = -direction * step * Math.sin(angle);
      // The hinge of a backwards turn is the right edge of the strip.
      const left = direction > 0 ? x : x + dx;
      const depth = direction > 0 ? z : z + dz;
      strip.style.transform = `translate3d(${left}px,0,${depth}px) rotateY(${angle}rad)`;
      const farLight = lighting(-Math.PI * progress + edge * curl);
      strip.style.setProperty('--left-light', direction > 0 ? light : farLight);
      strip.style.setProperty('--right-light', direction > 0 ? farLight : light);
      light = farLight;
      x += dx;
      z += dz;
    }
  }

  function animate(commit) {
    cancelAnimationFrame(frame);
    turn.commit = commit;
    const from = turn.progress;
    const distance = Number(commit) - from;
    if (!distance || reducedMotion.matches) return settle(commit);
    const start = performance.now();
    const length = duration * Math.abs(distance);
    function draw(now) {
      const t = Math.max(0, (now - start) / length);
      if (t >= 1) return settle(commit);
      render(from + distance * (.5 - .5 * Math.cos(Math.PI * t)));
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function move(direction) {
    if (drag) return;
    if (turn) {
      if (turn.commit !== (turn.direction === direction)) animate(!turn.commit);
      return;
    }
    if (!spreads[index + direction]) return;
    if (reducedMotion.matches) return showSpread(index + direction);
    begin(direction);
    render(0);
    animate(true);
  }

  function scrub(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    if (!drag.started) {
      if (Math.abs(dx) < 5) return;
      if (Math.abs(dx) < Math.abs(drag.y - event.clientY)) {
        drag = null;
        return;
      }
      drag.started = true;
    }
    const direction = Math.sign(dx);
    if (turn && turn.direction !== direction) settle(false);
    drag.direction = direction;
    drag.progress = Math.min(1, Math.abs(dx) / drag.width);
    if (!direction || !spreads[index + direction] || reducedMotion.matches) return;
    if (!turn) begin(direction);
    render(drag.progress);
  }

  function release(event) {
    if (event.pointerId !== drag?.id) return;
    const { direction, progress } = drag;
    drag = null;
    const commit = event.type === 'pointerup' && progress > .22;
    if (turn) animate(commit);
    else if (commit) move(direction);
  }

  function interrupt() {
    drag = null;
    if (turn) settle(turn.commit ?? (turn.progress > .22));
  }

  // A swipe can suppress the browser's next synthesized click. Handle a
  // deliberate tap on release, without repeating it when click also arrives.
  let tapped = null;
  controls.addEventListener('pointerdown', () => { tapped = null; });
  controls.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const button = event.target.closest('button:enabled');
    if (!button || document.elementFromPoint(event.clientX, event.clientY) !== button) return;
    tapped = button;
    move(Number(button.dataset.step));
  });
  controls.addEventListener('click', event => {
    const button = event.target.closest('button:enabled');
    if (button && (button !== tapped || !event.detail)) move(Number(button.dataset.step));
    tapped = null;
  });
  book.closest('.album').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
  book.addEventListener('pointerdown', event => {
    if (turn || !event.isPrimary || event.button !== 0) return;
    book.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: book.clientWidth };
  });
  book.addEventListener('pointermove', scrub);
  book.addEventListener('pointerup', release);
  book.addEventListener('pointercancel', release);
  book.addEventListener('lostpointercapture', event => {
    if (event.target === book) release(event);
  });
  window.addEventListener('resize', interrupt);
  reducedMotion.addEventListener('change', interrupt);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt();
  });
  controls.hidden = false;
  showSpread(0);
}

function setUpLetterPoster(){
  const poster=document.querySelector('#carta .poster');
  if(!poster)return;
  if(!('IntersectionObserver' in window)){poster.classList.add('poster-in-view','poster-entered');return;}
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      poster.classList.toggle('poster-in-view',entry.isIntersecting);
      if(entry.isIntersecting&&!poster.classList.contains('poster-entered'))poster.classList.add('poster-entered');
    }
  },{threshold:0.12});
  observer.observe(poster);
}

function setUpLetter() {
  setUpLetterPoster();
  const dialog = document.querySelector('.letter-dialog');
  if (typeof dialog.showModal !== 'function') return;
  const letter = document.querySelector('#mensaje');
  dialog.append(letter);
  const poster=document.querySelector('#carta .poster');
  let opening=false;
  function openLetter(){
    opening=false;
    poster?.classList.remove('poster-opening');
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  document.querySelectorAll('[data-letter]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      event.preventDefault();
      if(dialog.open||opening)return;
      if(reducedMotion.matches||!poster){openLetter();return;}
      opening=true;
      poster.classList.add('poster-opening');
      // A short envelope lift precedes the modal; the artwork is a single image.
      window.setTimeout(openLetter,420);
    });
  });
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  if (location.hash === '#mensaje') openLetter();
}

// Both fades use the same visible time as the rising edge of the heart.
function playHeartReveal(layer, content) {
  const fill = layer.querySelector('.heart-fill');
  const events = new AbortController();
  const options = { signal: events.signal };
  const rise = 2250;
  const fadeOut = 400;
  const fadeIn = 600;
  let elapsed = 0;
  let previous = null;
  let frame;

  return new Promise(resolve => {
    function pause() {
      cancelAnimationFrame(frame);
      previous = null;
    }

    function finish() {
      pause();
      events.abort();
      resolve();
    }

    function draw(now) {
      if (previous !== null) elapsed += now - previous;
      previous = now;
      const t = Math.min(elapsed / rise, 1);
      const progress = t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
      fill.style.clipPath = `inset(${100 * (1 - progress)}% 0 0)`;

      const fade = elapsed - rise;
      if (fade >= fadeIn) return finish();
      if (fade >= 0) {
        layer.style.opacity = Math.max(0, 1 - fade / fadeOut);
        content.style.opacity = Math.sqrt(1 - (fade / fadeIn - 1) ** 2);
      }
      frame = requestAnimationFrame(draw);
    }

    function sync() {
      pause();
      if (reducedMotion.matches) return finish();
      if (!document.hidden) frame = requestAnimationFrame(draw);
    }

    document.addEventListener('visibilitychange', sync, options);
    window.addEventListener('pagehide', pause, options);
    window.addEventListener('pageshow', sync, options);
    reducedMotion.addEventListener('change', sync, options);
    sync();
  });
}

async function showSurprise() {
  const layer = document.querySelector('.heart-reveal');
  const content = document.querySelector('#contenido');
  const theme = document.querySelector('meta[name="theme-color"]');
  content.hidden = false;
  setUpStory();
  if (!reducedMotion.matches) {
    content.inert = true;
    content.style.opacity = 0;
    layer.hidden = false;
    theme.content = getComputedStyle(layer).getPropertyValue('--red').trim();
    await playHeartReveal(layer, content);
    content.style.removeProperty('opacity');
    content.inert = false;
  }
  layer.remove();
  theme.content = '#e8e2ff';
  document.querySelector('.skip').hidden = false;
  // The letter and album must stay usable even if the music module fails.
  setUpLetter();
  if (typeof setUpWordSearch === "function") setUpWordSearch(document.querySelector("#sopa"));
  setUpAlbum();
  if (typeof setUpCollage === "function") setUpCollage(document.querySelector("#collage"), reducedMotion);
  const music = document.querySelector('#canciones');
  if (typeof setUpMusicPlayer === 'function') setUpMusicPlayer(music);
  try {
    setUpRecords(music, reducedMotion);
  } catch (error) {
    console.warn('Discos no disponibles; usando enlaces directos.', error);
    showMusicFallback(music);
  }
  if (!document.querySelector('.letter-dialog[open]')) {
    content.focus({ preventScroll: true });
  }
}

function showMusicFallback(section) {
  const stage = section.querySelector('.record-stage');
  const list = document.createElement('div');
  list.className = 'music-fallback';
  const message = document.createElement('p');
  message.textContent = 'Nuestra música, siempre contigo.';
  list.append(message);
  if (typeof songs !== 'undefined') for (const song of songs) {
    const a = document.createElement('a');
    a.href = 'https://open.spotify.com/track/' + song.id;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = song.title + ' · ' + song.artist + ' ↗';
    const select = document.createElement('button');
    select.type='button';select.className='fallback-listen';select.textContent='Escuchar aquí: '+song.title;
    select.addEventListener('click',()=>{
      section.dispatchEvent(new CustomEvent('trackchange',{detail:{id:song.id}}));
      const button=section.querySelector('.listen-toggle');
      if(button?.getAttribute('aria-expanded')==='false')button.click();
    });
    list.append(a,select);
  }
  stage.replaceChildren(list);
  stage.classList.add('is-fallback');
  section.querySelector('.music-tools').hidden = true;
  section.querySelector('.music-foot').hidden = true;
}

startCountdown();

