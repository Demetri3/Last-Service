// Last Service — "After the Last Departure", in D minor, 6/8.
(() => {
  'use strict';

  // Dotted quarters/min, dynamics, bass, inner string, cello, piano.
  // Each space advances an eighth. A dot carries the bow, a dash lifts it.
  // The pianist changes pedal at the bar line.
  const score = [
    // A semitone up, a fall of a third, then a step down.
    [46, .72, 'D1',  'A2',  'D3',                'A4 . Bb4 F4 . E4'],
    [48, .64, 'Bb1', 'F3',  'D3 . . C3 . D3',    'D4 . . . A3'],
    [48, .70, 'G1',  'D3',  'Bb3 . . A3 . G3',   '. . D4 . Bb3'],
    [44, .60, 'A1',  'E3',  'F3 . . E3',         'C#4 . . . E4'],
    [47, .74, 'D1',  'A2',  'A3 . Bb3 F3 . E3',  'D4 . . A4'],
    [49, .76, 'C2',  'G3',  'F3 . . E3',         '. C4 . . G4 E4'],
    [47, .78, 'Bb1', 'D3',  'F3 . . G3 . F3',    'A4 . . F4 . D4'],
    [42, .62, 'A1',  'C#3', 'E3 . . . -',        'E4 . Bb3 A3'],

    // Lift out of the pedal bass. The piano answers the cello a beat late.
    [49, .76, 'G1',  'D3',  'G3 . A3 Bb3 . D4',  'Bb3 . . D4 . Eb4'],
    [50, .80, 'Eb2', 'Bb2', 'C4 . . Bb3 . G3',   'Bb4 . A4 G4'],
    [51, .84, 'F1',  'C3',  'A3 . . C4 . A3',    'F4 . . . C4'],
    [49, .78, 'E1',  'G3',  'Bb3 . . A3 . G3',   'D4 . E4 Bb3 . A3'],
    [51, .86, 'D1',  'A2',  'F3 . A3 D4 . E4',   'D4 . . F4 . A4'],
    [52, .90, 'Bb1', 'F3',  'F4 . . E4 . D4',    'D5 . C5 A4 . F4'],
    [48, .81, 'G1',  'D3',  'C4 . . Bb3 . G3',   'G4 . . D4'],
    [43, .68, 'A1',  'E3',  'D4 . . C#4 . -',    '. A3 . E4 . G4'],

    // A tightening sequence, then the flat second against the dominant.
    [52, .86, 'D1',  'F3',  'A3 . Bb3 F3 . E3',  'D4 A4 . D5 . C5'],
    [53, .88, 'C#2', 'E3',  'G3 . A3 E3 . D3',   'A3 E4 . Bb4 . A4'],
    [54, .91, 'C2',  'F3',  'A3 . . D4 . C4',    'F4 . A4 C5 . A4'],
    [54, .94, 'B1',  'D3',  'G3 . . F3 . G3',    'G4 . A4 D5 . F5'],
    [55, .96, 'Bb1', 'F3',  'Bb3 . C4 D4 . F4',  'D5 . . A4 . F4'],
    [55, .99, 'G1',  'Bb2', 'E4 . . D4 . Bb3',   'G4 Bb4 . E5 . D5'],
    [52, 1,   'A1',  'E3',  'D4 . . C#4 . E4',   'A5 . Bb5 F5 . E5'],
    [44, .85, 'A1',  'C#3', 'Bb3 . G3 E3 . -',   'C#5 . . Bb4 . A4'],

    // False resolution. Let the high register empty out.
    [47, .76, 'Bb1', 'F3',  'D4 . . A3',         'D5 . . . F4'],
    [47, .71, 'F1',  'C3',  'A3 . . G3 . F3',    '. . C4 . A3'],
    [46, .68, 'Eb2', 'Bb2', 'G3 . . F3 . Eb3',   'Bb4 . . G4'],
    [42, .58, 'D1',  'A2',  'F3 . . . -',        'A4 . Bb4 F4 . E4'],
    [46, .65, 'G1',  'Bb2', 'D3 . . G3 . A3',    'D4 . . . Bb3'],
    [45, .66, 'Bb1', 'D3',  'Bb3 . . F3 . E3',   '. . A3 D4'],
    [43, .61, 'A1',  'E3',  'D3 . . C#3',        'E4 . F4 C#4 . Bb3'],
    [39, .51, 'A1',  'A2',  'E3 . . -',          'A3 . . . E4']
  ];

  const semitone = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function pitch(note) {
    const accidental = note[1] === 'b' ? -1 : note[1] === '#' ? 1 : 0;
    return 12 * (1 + Number(note.slice(-1))) + semitone[note[0]] + accidental;
  }
  const hz = key => 440 * 2 ** ((key - 69) / 12);
  const bars = score.map(([tempo, level, bass, inner, cello, piano]) => ({
    step: 20 / tempo, level, bass: pitch(bass), inner: pitch(inner),
    cello: cello.split(' '), piano: piano.split(' ')
  }));

  let ctx, master, music, effects, noise, strings, keys, pulse, colour, bow, bassBow;
  let rosin;
  let timer = null, bar = 0, eighth = 0, next = 0;
  let mainLevel = 1, musicLevel = 1, fxLevel = 1, tension = 0;
  const samples = new Map();
  const unit = value => Math.max(0, Math.min(1, Number(value) || 0));

  function gain(output, value) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }

  function pan(output, position) {
    const node = ctx.createStereoPanner();
    node.pan.value = position;
    node.connect(output);
    return node;
  }

  // One shared stereo room. Sparse first reflections give way to a dark,
  // diffuse tail. Keep the lowest octave and all gameplay cues out of it.
  function room(input) {
    const rate = ctx.sampleRate;
    const ir = ctx.createBuffer(2, Math.ceil(rate * 1.35), rate);
    const decay = Math.exp(-5.1 / rate);
    for (let side = 0; side < 2; side++) {
      const data = ir.getChannelData(side);
      let air = 0, level = Math.exp(-5.1 * .035) * Math.sqrt(100 / rate);
      for (let i = Math.floor(.035 * rate); i < data.length; i++) {
        air += .38 * (Math.random() * 2 - 1 - air);
        data[i] = air * level;
        level *= decay;
      }
      const taps = side ? [.023, .033, .047] : [.017, .029, .052];
      taps.forEach((time, i) => { data[Math.round(time * rate)] += [.42, -.29, .18][i]; });
    }
    const send = ctx.createBiquadFilter();
    send.type = 'highpass';
    send.frequency.value = 155;
    send.channelCountMode = 'explicit';
    send.channelCount = 1;
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = ir;
    input.connect(send);
    send.connect(reverb);
    reverb.connect(gain(music, .19));
  }

  function wave(partials) {
    return ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
  }

  function setup() {
    master = gain(ctx.destination, mainLevel);
    music = gain(master, musicLevel);
    effects = gain(master, fxLevel);
    setupWeapons();
    const stage = gain(music, 1);
    room(stage);
    keys = pan(stage, -.24);
    colour = ctx.createBiquadFilter();
    colour.type = 'lowpass';
    colour.Q.value = -3;
    colour.frequency.value = 1250 + tension * 2100;
    colour.connect(stage);
    strings = [pan(colour, .04), pan(colour, -.32), pan(colour, .28)];
    pulse = gain(pan(colour, .13), tension);

    bassBow = wave([0, .72, 1, .53, .28, .34, .19, .09, .12, .06, .035, .055, .025]);
    bow = wave([0, 1, .72, .47, .22, .32, .19, .08, .14, .12, .065, .04, .08,
      .054, .03, .023, .041, .025, .014, .009, .013, .008]);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Shape the friction of the bow once. Each cello stroke starts at a
    // different point in this quiet, band-limited texture.
    rosin = ctx.createBuffer(1, data.length, ctx.sampleRate);
    const texture = rosin.getChannelData(0);
    const fast = 1 - Math.exp(-2 * Math.PI * 2300 / ctx.sampleRate);
    const slow = 1 - Math.exp(-2 * Math.PI * 900 / ctx.sampleRate);
    let high = 0, low = 0;
    for (let i = 0; i < data.length; i++) {
      high += fast * (data[i] - high);
      low += slow * (data[i] - low);
      texture[i] = (high - low) * .12;
    }
  }

  function set(main, scoreLevel, fx) {
    mainLevel = unit(main);
    musicLevel = unit(scoreLevel);
    fxLevel = unit(fx);
    if (!ctx) return;
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(mainLevel, now, .012);
    music.gain.setTargetAtTime(musicLevel, now, .012);
    effects.gain.setTargetAtTime(fxLevel, now, .012);
  }

  function intensity(value) {
    const target = unit(value);
    if (target === tension) return;
    tension = target;
    if (!ctx) return;
    const now = ctx.currentTime;
    colour.frequency.setTargetAtTime(1250 + tension * 2100, now, .55);
    pulse.gain.setTargetAtTime(tension, now, .28);
  }

  // Cache a few piano keys, each covering five semitones. A damped sine
  // recurrence gives stretched partials separate decay times at no ongoing
  // oscillator cost. The slightly sharp second string beats against the first.
  function pianoSample(root) {
    if (samples.has(root)) return samples.get(root);
    const rate = 24000;
    const buffer = ctx.createBuffer(1, 4 * rate, rate);
    const data = buffer.getChannelData(0);
    const fundamental = hz(root);
    function partial(frequency, amplitude, decay) {
      const angle = 2 * Math.PI * frequency / rate;
      const r = Math.exp(-1 / (decay * rate));
      const a = 2 * r * Math.cos(angle), b = r * r;
      let prev = 0, current = amplitude * Math.sin(angle);
      const length = Math.min(data.length, decay * rate * 8);
      for (let i = 0; i < length; i++) {
        data[i] += current;
        const nextSample = a * current - b * prev;
        prev = current;
        current = nextSample;
      }
    }
    const weights = [1, .54, .26, .14, .08, .11, .047, .022, .032, .021, .014, .009];
    weights.forEach((weight, i) => {
      const n = i + 1;
      const frequency = fundamental * n * Math.sqrt(1 + .00032 * (n * n - 1));
      const decay = (1.14 - (root - 57) * .015) / (1 + .13 * i * i);
      partial(frequency, weight * .46, decay);
      if (n <= 3) partial(frequency * 1.0016, weight * .25, decay * .76);
    });
    const hammer = noise.getChannelData(0);
    for (let i = 0; i < 900; i++) data[i] += .038 * hammer[i] * Math.exp(-i / 130);
    samples.set(root, buffer);
    return buffer;
  }

  function piano(key, time, length, level) {
    const root = 57 + 5 * Math.round((key - 57) / 5);
    const source = ctx.createBufferSource();
    source.buffer = pianoSample(root);
    source.playbackRate.value = hz(key) / hz(root);
    const shape = gain(keys, 0);
    const peak = .118 * level;
    shape.gain.setValueAtTime(0, time);
    shape.gain.linearRampToValueAtTime(peak, time + .003);
    shape.gain.setValueAtTime(peak, time + length);
    shape.gain.exponentialRampToValueAtTime(.00001, time + length + .38);
    source.connect(shape);
    source.start(time);
    source.stop(time + length + .39);
  }

  function bowed(key, time, length, level, part) {
    const short = part === 3;
    const lead = part === 2;
    const shape = gain(short ? pulse : strings[part], 0);
    const peak = level * [.095, .052, .089, .065][part];
    const attack = short ? .032 : Math.min(length * .34, lead ? .24 : .39);
    const end = time + length + (short ? .07 : .22);
    shape.gain.setValueAtTime(0, time);
    shape.gain.linearRampToValueAtTime(peak * .83, time + attack);
    shape.gain.linearRampToValueAtTime(peak, time + length * .56);
    shape.gain.linearRampToValueAtTime(peak * (short ? .18 : .72), time + length * .94);
    shape.gain.linearRampToValueAtTime(0, end);

    const source = ctx.createOscillator();
    source.setPeriodicWave(part === 0 ? bassBow : bow);
    source.frequency.value = hz(key);
    const drift = Math.random() * 5 - 2.5;
    source.detune.setValueAtTime(drift - (lead ? 13 : 4), time);
    source.detune.linearRampToValueAtTime(drift, time + attack);
    source.detune.linearRampToValueAtTime(-drift, end);
    if (lead) {
      const grain = ctx.createBufferSource();
      grain.buffer = rosin;
      grain.loop = true;
      grain.connect(shape);
      grain.start(time, Math.random());
      grain.stop(end);
    }
    if (lead && length > .6) {
      // Let the pitch settle before bringing in the player's vibrato.
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 4.6 + Math.random() * .6;
      const depth = gain(source.detune, 0);
      depth.gain.setValueAtTime(0, time + .14);
      depth.gain.linearRampToValueAtTime(9 + 5 * level, time + length * .68);
      depth.gain.linearRampToValueAtTime(0, end);
      lfo.connect(depth);
      lfo.start(time);
      lfo.stop(end);
    }
    source.connect(shape);
    source.start(time);
    source.stop(end);
  }

  const accents = [1, .62, .76, .88, .61, .72];
  function playStep({ step, level, bass, inner, cello, piano: notes }, i, t) {
    const beat = t + [0, .014, .006, -.008, .012, .023][i];
    if (i === 0) {
      bowed(bass, t, step * 5.86, level, 0);
      bowed(inner, t + .047, step * 5.7, level, 1);
    }
    if (cello[i] && cello[i] !== '.' && cello[i] !== '-') {
      let until = i + 1;
      while (until < 6 && (!cello[until] || cello[until] === '.')) until++;
      bowed(pitch(cello[i]), beat + .02, (until - i) * step, level * (.62 + .38 * accents[i]), 2);
    }
    if (notes[i] && notes[i] !== '.') {
      piano(pitch(notes[i]), beat + Math.random() * .016, (6 - i) * step, level * accents[i]);
    }
    if (tension > .01) {
      const low = bass + 12;
      const line = [low, inner, low + 12, low, low + 12, inner];
      const strength = i === 1 || i === 4 ? tension * tension : 1;
      bowed(line[i], beat, step * .53, level * accents[i] * strength, 3);
    }
  }

  // The audio clock owns the beat. After a stalled frame, carry on at the
  // next unscheduled eighth instead of firing a burst of missed attacks.
  function schedule() {
    const now = ctx.currentTime;
    if (next < now) next = now + .025;
    while (next < now + .4) {
      const current = bars[bar];
      if (mainLevel && musicLevel) playStep(current, eighth, next);
      next += current.step;
      if (++eighth === 6) {
        eighth = 0;
        bar = (bar + 1) % bars.length;
      }
    }
  }

  function start() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      setup();
      next = ctx.currentTime + .04;
    }
    const ready = ctx.resume();
    if (timer === null) {
      schedule();
      timer = window.setInterval(schedule, 100);
    }
    return ready;
  }

  function suspend() {
    if (!ctx || timer === null) return;
    window.clearInterval(timer);
    timer = null;
    return ctx.suspend();
  }

  // Same sine and low-pass noise sweeps as game.js, on the dry effects bus.
  function tone(freq, end, duration, vol, delay = 0, useNoise = false) {
    if (timer === null || duration <= 0 || vol <= 0 || !fxLevel || !mainLevel) return;
    const t = ctx.currentTime + Math.max(0, delay);
    const source = useNoise ? ctx.createBufferSource() : ctx.createOscillator();
    let sweep = source;
    if (useNoise) {
      source.buffer = noise;
      source.loop = true;
      sweep = ctx.createBiquadFilter();
      source.connect(sweep);
    }
    sweep.frequency.setValueAtTime(Math.max(1, freq), t);
    sweep.frequency.exponentialRampToValueAtTime(Math.max(1, end), t + duration);
    const shape = gain(effects, 0);
    shape.gain.setValueAtTime(vol, t);
    shape.gain.exponentialRampToValueAtTime(.0001, t + duration);
    sweep.connect(shape);
    source.start(t);
    source.stop(t + duration);
  }

  // Dry attack straight to the effects bus. Give the walls different distances
  // and bandwidths, then catch coincident peaks without compressor lookahead.
  let weaponBus;
  function setupWeapons() {
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      curve[i] = .59 * Math.tanh(2.65 * (i / 1024 - 1));
    }
    ceiling.curve = curve;
    ceiling.connect(effects);
    weaponBus = gain(ceiling, .64);
    for (const [seconds, cutoff, side, level] of [
      [.019, 4400, -.72, .23], [.034, 3100, .78, .18], [.081, 1600, -.25, .11]
    ]) {
      const delay = ctx.createDelay(.1);
      delay.delayTime.value = seconds;
      const wall = ctx.createBiquadFilter();
      wall.frequency.value = cutoff;
      wall.Q.value = -5;
      weaponBus.connect(delay);
      delay.connect(wall);
      wall.connect(pan(gain(ceiling, level * .64), side));
    }
  }

  // Bass floor, body resonance, crack, decay (ms), action pitch, trim.
  const reports = [
    [49,  215,  2800, 155,  790, 1.00], // Yardmaster
    [93,  510,  5700,  65, 1730,  .76], // Switchback
    [64,  335,  4100, 123, 1250,  .97], // Crown
    [108, 690,  4900,  44, 2100,  .61], // Relay
    [79,  435,  7200,  67, 1450,  .73], // Signal
    [66,  290,  5100, 110, 1120,  .91], // Northstar
    [58,  265,  3600,  82,  710,  .83], // Freight
    [52,  380,  8300, 155,  970, 1.02], // Overland
    [44,  168,  2400, 188,  620, 1.04], // Twin Pines
    [56,  325,  6600, 148, 1560,  .90]  // Aurora
  ];

  // Render each take once. All offsets and decay constants below are in ms.
  // Even a long belt of fire only needs one short-lived source per round.
  function weaponTake(id, phase) {
    const [bass, body, crack, decay, metal] = reports[id];
    const rate = 32000, ms = rate / 1000, radians = 2 * Math.PI / rate;
    const firing = phase === -1;
    const buffer = ctx.createBuffer(1, (firing ? 950 : 430) * ms, rate);
    const data = buffer.getChannelData(0);
    const random = Math.random;
    const jitter = () => .94 + random() * .12;

    // Exponentially settling pressure pulse or a struck, ringing mode.
    function ring(at, from, to, fall, life, level) {
      const end = Math.min(data.length, (at + life * 7) * ms);
      const fade = Math.exp(-1 / (ms * life)), drop = Math.exp(-1 / (ms * fall));
      let angle = 0, delta = (from - to) * radians;
      for (let i = Math.round(at * ms); i < end; i++) {
        angle += to * radians + delta;
        data[i] += level * Math.sin(angle);
        level *= fade;
        delta *= drop;
      }
    }

    // Excite a damped bandpass with fresh turbulence. Short attacks make a
    // pressure edge, longer ones give steel scrapes and diffuse late returns.
    function hiss(at, center, q, life, level, attack = .12) {
      const w = center * radians, alpha = Math.sin(w) / (2 * q);
      const a = 2 * Math.cos(w) / (1 + alpha), b = (1 - alpha) / (1 + alpha);
      const drive = Math.sqrt(alpha / (1 + alpha));
      const fade = Math.exp(-1 / (life * ms)), rise = Math.exp(-1 / (attack * ms));
      const end = Math.min(data.length, (at + life * 6) * ms);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, edge = 1;
      for (let i = Math.round(at * ms); i < end; i++) {
        const x = random() * 2 - 1;
        const y = drive * (x - x2) + a * y1 - b * y2;
        data[i] += y * level * (1 - edge);
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        level *= fade;
        edge *= rise;
      }
    }

    function clack(at, pitch, power) {
      const f = metal * pitch * jitter();
      hiss(at, Math.min(9500, f * 2.3), .86, 5, .32 * power);
      ring(at, f * .43, f * .26, 3, 7, .14 * power);
      ring(at, f, f, 1, 12, .076 * power);
      ring(at + .6, f * 1.63, f * 1.63, 1, 19, .032 * power);
    }
    function slide(at, length, power) {
      hiss(at, metal * .72, 1.4, length * .58, .16 * power, length * .17);
      hiss(at, 4300, .64, length * .47, .08 * power, 4);
      clack(at + length, .79, power);
      clack(at + length + 9, 1.36, power * .43);
    }
    function brass(at, power) {
      const f = 3350 * jitter();
      for (const [offset, weight] of [[0, 1], [31, .52], [47, .24]]) {
        hiss(at + offset, 5200, 1, 3, power * weight * .125);
        ring(at + offset, f, f, 1, 24, power * weight * .049);
        ring(at + offset, f * 1.42, f * 1.42, 1, 13, power * weight * .023);
      }
    }

    if (firing) {
      const d = decay * jitter();
      // Primer, muzzle crack, chest impact and a slower, darker depot tail.
      hiss(0, crack * jitter(), .62, 3.7, .82);
      hiss(.7, body * 3.8, .74, d * .22, .43);
      hiss(1, body * jitter(), .91, d * .44, .56);
      ring(.5, bass * 4.6, bass, d * .065, d * .34, .55);
      hiss(15, 720, .68, d * .91, .14, 14);
      hiss(34, 184, 1.25, d * 1.12, .12, 27);
      const cycle = jitter();
      switch (id) {
        case 0: // Pump back, hull out, fore-end locks forward.
          hiss(5, 1600, .47, 36, .34);
          slide(245 * cycle, 76, .93);
          slide(418 * cycle, 65, 1.16);
          break;
        case 1:
          clack(18, 1.2, .63);
          slide(29, 34, .78);
          brass(294 * cycle, .55);
          break;
        case 2: // Cylinder gap spits; no reciprocating slide.
          hiss(4, 5500, 1.5, 19, .37);
          ring(6, 810, 485, 8, 28, .18);
          clack(143 * cycle, 1.26, .43);
          break;
        case 3:
          clack(12, .87, .65);
          clack(48 * cycle, 1.22, .52);
          break;
        case 4:
          hiss(9, 6100, 1.6, 11, .31);
          clack(52 * cycle, .83, .78);
          brass(245 * cycle, .32);
          break;
        case 5:
          slide(169 * cycle, 68, .83);
          brass(396 * cycle, .56);
          slide(345 * cycle, 56, .96);
          break;
        case 6: // Bolt mass and loose belt links.
          ring(37, 290, 107, 6, 16, .25);
          clack(49, .8, .91);
          clack(68 * cycle, 2.8, .56);
          brass(136 * cycle, .5);
          break;
        case 7:
          hiss(3, 6600, .92, 21, .45);
          hiss(112, 1120, .85, 77, .18, 2);
          clack(284, 1.34, .75);
          slide(315, 88, .94);
          slide(555, 93, 1.05);
          clack(715, .69, .87);
          break;
        case 8:
          hiss(8, 850, .48, 55, .55);
          ring(10, 165, 62, 19, 58, .41);
          clack(52, 1.25, .64);
          break;
        case 9: // Detuned ion discharge and branching arcs.
          ring(0, 2480, 94, 26, 83, .29);
          ring(2, 3160, 143, 19, 65, .23);
          for (let i = 0; i < 8; i++) {
            const t = 9 + i * 19 * jitter();
            hiss(t, 5300 * jitter(), 2, 3, .32 - i * .027);
            ring(t, 1900 * jitter(), 420 * jitter(), 5, 9, .135 - i * .011);
          }
          ring(64, 195, 625, 110, 96, .076);
          break;
      }
    } else {
      // Separate gestures, never schedule another phase: reloads can be interrupted.
      switch (id) {
        case 0:
        case 5: { // One pass per shell or cartridge.
          const rifle = id === 5;
          if (phase === 0) {
            hiss(0, rifle ? 3300 : 1250, .76, 34, .105, 5);
            clack(28, 1.7, .47);
          } else if (phase === 1) {
            slide(0, rifle ? 36 : 58, .68);
            if (rifle) brass(42, .59);
          } else {
            clack(0, .82, .88);
            ring(4, 445, 237, 13, 20, .078);
            clack(24, 1.47, .43);
          }
          break;
        }
        case 2:
        case 8: { // Swing out / break open, eject, seat, snap shut.
          const twin = id === 8;
          if (phase === 0) {
            clack(0, 1.6, .81);
            slide(21, twin ? 104 : 57, .86);
            for (let i = 0; i < (twin ? 2 : 6); i++) brass(139 + i * 19 * jitter(), twin ? .87 : .56);
          } else if (phase === 1) {
            if (twin) {
              slide(0, 52, .76);
              slide(135, 46, .82);
            } else {
              for (let i = 0; i < 6; i++) clack(i * 12, 1.47, .36);
              clack(106, .67, .84);
            }
          } else {
            slide(0, twin ? 59 : 31, 1.15);
            clack(twin ? 83 : 57, 1.35, .72);
          }
          break;
        }
        case 6:
          if (phase === 0) {
            clack(0, 2.1, .85);
            slide(29, 96, 1.13);
          } else if (phase === 1) {
            clack(0, .57, 1.25);
            for (let i = 0; i < 9; i++) clack(24 + i * 21 * jitter(), 2.7, .55);
          } else {
            clack(0, .8, 1.24);
            slide(47, 109, 1.1);
            clack(218, 1.38, .88);
          }
          break;
        case 9:
          clack(0, .68, .71);
          if (phase === 0) {
            ring(2, 880, 58, 62, 71, .12);
            hiss(4, 3700, .64, 87, .11, 14);
          } else if (phase === 1) {
            slide(0, 71, .91);
            ring(76, 104, 350, 32, 45, .14);
          } else {
            ring(0, 62, 440, 102, 93, .13);
            ring(7, 95, 660, 114, 76, .09);
            hiss(137, 5100, 2, 18, .15);
          }
          break;
        default: { // Pistol, SMG, carbine and scoped rifle magazines.
          const travel = { 1: 42, 3: 65, 4: 84, 7: 102 }[id] * jitter();
          if (phase === 0) {
            clack(0, 1.25, .62);
            slide(23, travel, .54);
          } else if (phase === 1) {
            slide(0, travel, .91);
            clack(travel + 29, .52, .79);
          } else {
            clack(0, 1.42, .69);
            slide(11, travel * .64, 1.03);
            if (id === 7) clack(148, .69, .92);
          }
        }
      }
    }
    return buffer;
  }

  const takes = new Map();
  function weapon(id, phase) {
    if (timer === null || !mainLevel || !fxLevel || !Number.isInteger(id) || !reports[id]) return;
    const index = 4 * id + phase + 1;
    if (!takes.has(index)) takes.set(index, []);
    const bank = takes.get(index);
    const count = phase === -1 ? 4 : 2;
    if (bank.length < count) bank.push(weaponTake(id, phase));
    const source = ctx.createBufferSource();
    source.buffer = bank[bank.length - 1];
    if (bank.length === count) bank.unshift(bank.pop());
    source.playbackRate.value = .966 + Math.random() * .068;
    const level = phase === -1 ? reports[id][5] : .83;
    source.connect(gain(weaponBus, level * (.92 + Math.random() * .12)));
    source.start();
  }

  function shot(id) { weapon(id, -1); }
  function reload(id, phase) {
    if (phase === 0 || phase === 1 || phase === 2) weapon(id, phase);
  }

  window.DepotAudio = { start, set, intensity, suspend, tone, shot, reload };
})();
