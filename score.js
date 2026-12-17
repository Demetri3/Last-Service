// Last Service | Night shift. Everything, including the room, is generated locally.
(() => {
  'use strict';
  const unit = value => Math.max(0, Math.min(1, Number(value) || 0));
  const random = Math.random;
  const tau = 2 * Math.PI;
  // Reuse noise from independent random offsets for short grains and tails.
  const turbulence = Float32Array.from({length:65536}, () => random() * 2 - 1);
  const sine = Float32Array.from({length:4096}, (_,i) => Math.sin(tau*i/4096));
  function allocate(channels, length, sampleRate) {
    if (ctx) return ctx.createBuffer(channels, length, sampleRate);
    return new AudioBuffer({numberOfChannels:channels, length, sampleRate});
  }
  let ctx, master, music, effects, noise, weaponBus, rain, glass, engine, pressure;
  let active = false, mainLevel = 1, musicLevel = 1, fxLevel = 1;
  let tension = 0, wet = 1, aboard = false;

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
  function filter(output, type, hz, q) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    node.connect(output);
    return node;
  }
  function drift(param, speed, depth) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = speed;
    lfo.connect(gain(param, depth));
    lfo.start();
  }
  function loop(buffer, output, speed = 1) {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.playbackRate.value = speed;
    node.connect(output);
    node.start(0, random() * buffer.duration);
    return node;
  }
  function white(channels, seconds) {
    const buffer = ctx.createBuffer(channels, Math.round(seconds * 24000), 24000);
    for (let c = 0; c < channels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    }
    return buffer;
  }

  // Puddles, sheet metal and glass. Each grain has a contact transient,
  // scattered spray and a different cavity resonance. Wrap tails across the
  // seam. Audio-rate playback avoids a timer or an audio node per drop.
  function shower(seconds, near) {
    const rate = 24000;
    const buffer = allocate(2, Math.round(seconds * rate), rate);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    const count = Math.round(seconds * (near ? 18 : 520));
    for (let n = 0; n < count; n++) {
      const at = Math.floor(random() * left.length), angle = random() * 1.55;
      const tin = random() < .24, size = random() ** 3;
      const amplitude = near ? .013 + .068 * size : .004 + .018 * size;
      const l = Math.cos(angle) * amplitude, r = Math.sin(angle) * amplitude;
      const freq = (tin ? 970 : 1570) + random() * 3100 - 490 * size;
      const base = 4096 * freq / rate;
      let step = base * (tin ? 1 : .68), phase = 0, water = 0;
      const life = rate * (.002 + .005 * size + (near ? .006 : 0));
      const decay = Math.exp(-1 / life), air = Math.exp(-2.7 / life);
      let body = tin ? .36 : .22, spray = 1;
      let j = at, offset = Math.floor(random() * 65536);
      for (let i = 0; i < 5 * life; i++) {
        const x = turbulence[offset++ & 65535];
        water += .61 * (x - water);
        phase += step;
        step += .009 * (base - step);
        const sample = sine[phase & 4095] * body + (x - water * .72) * spray;
        left[j] += l * sample;
        right[j] += r * sample;
        if (++j === left.length) j = 0;
        body *= decay;
        spray *= air;
      }
    }
    return buffer;
  }

  // Interleaved, slowly drifting loops keep the weather running on the audio
  // clock, independent of the game's frame rate. Rain belongs to effects.
  function soundscape() {
    glass = filter(effects, 'lowpass', aboard ? 1550 : 10500, -4);
    rain = gain(glass, 0);
    engine = gain(effects, 0);
    const atmosphere = gain(music, .56);
    pressure = gain(atmosphere, .42 + .58 * tension);
    const air = white(2, 5.21);
    const wash = gain(rain, .033);
    const wind = loop(air, filter(wash, 'bandpass', 1540, .64), .94);
    drift(wash.gain, .071, .006);
    drift(wind.playbackRate, .047, .046);
    const patter = loop(patterBed || shower(4.93, false), gain(rain, .96));
    drift(patter.playbackRate, .039, .08);
    const drops = dropsBed || shower(11.63, true);
    patterBed = dropsBed = null;
    loop(drops, rain);
    loop(drops, gain(rain, .66), .717);
    loop(noise, filter(gain(rain, .067), 'bandpass', 360, .87), .72);

    // Non-melodic wind through the depot. Offset narrow noise bands swell
    // independently. No score attacks, pitched sequence or bar-line restart.
    function airBand(out, hz, q, level, speed, wander, rate) {
      const swell = gain(out, level);
      const band = filter(swell, 'bandpass', hz, q);
      drift(band.frequency, speed, wander);
      drift(swell.gain, speed * .71, level * .45);
      loop(air, band, rate);
    }
    airBand(atmosphere, 68, 2.3, .235, .034, 12, .64);
    airBand(atmosphere, 148, 11, .16, .019, 14, .81);
    airBand(pressure, 103, 5, .165, .053, 18, .93);
    airBand(pressure, 426, 28, .054, .029, 74, 1.05);
    airBand(pressure, 1280, 1.8, .008, .063, 340, .73);

    // A slightly uneven motor and tyre noise behind the window filter.
    const motor = ctx.createOscillator();
    motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(9),
      new Float32Array([0,.78,1,.39,.13,.3,.09,.17,.1])));
    motor.frequency.value = 42;
    drift(motor.frequency, .21, 3);
    drift(motor.frequency, 3.7, .39);
    motor.connect(gain(engine, .032));
    motor.start();
    airBand(engine, 245, .87, .098, .143, 58, .76);
    rain.gain.setTargetAtTime(wet * (aboard ? .54 : 1), ctx.currentTime, .21);
    engine.gain.setTargetAtTime(aboard ? 1 : 0, ctx.currentTime, .26);
  }

  function weather(rainLevel, riding) {
    const level = Math.round(unit(rainLevel) * 256) / 256;
    const bus = Boolean(riding);
    if (level === wet && bus === aboard) return;
    const changed = bus !== aboard;
    wet = level;
    aboard = bus;
    if (!ctx) return;
    const now = ctx.currentTime;
    rain.gain.setTargetAtTime(wet * (bus ? .54 : 1), now, .11);
    if (changed) {
      glass.frequency.setTargetAtTime(bus ? 1550 : 10500, now, .095);
      engine.gain.setTargetAtTime(bus ? 1 : 0, now, .23);
    }
  }
  function intensity(value) {
    const next = unit(value);
    if (next === tension) return;
    tension = next;
    if (ctx) pressure.gain.setTargetAtTime(.42 + .58 * tension, ctx.currentTime, 1.15);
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

  // The current pause menu calls start again when a preference changes.
  // Observe its visibility so that adjusting a slider cannot restart the world.
  const menu = window.document?.getElementById('menu');
  if (menu) {
    new MutationObserver(() => {
      if (!menu.hidden) suspend();
    }).observe(menu, {attributes:true, attributeFilter:['hidden']});
  }
  function start() {
    if (menu && !menu.hidden) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      master = gain(ctx.destination, mainLevel);
      music = gain(master, musicLevel);
      const safety = ctx.createWaveShaper();
      const curve = new Float32Array(2049);
      for (let i = 0; i < curve.length; i++) {
        const x = i / 1024 - 1;
        curve[i] = Math.abs(x) < .55 ? x : Math.sign(x) * (.55 + .33 * Math.tanh((Math.abs(x)-.55)/.33));
      }
      safety.curve = curve;
      safety.connect(master);
      effects = gain(safety, fxLevel);
      noise = white(1, 2.83);
      setupWeapons();
      soundscape();
    }
    active = true;
    return ctx.resume();
  }
  function suspend() {
    if (!ctx || !active) return;
    active = false;
    return ctx.suspend();
  }

  // Same sine and low-pass noise sweeps as game.js, on the dry effects bus.
  function tone(freq, end, duration, vol, delay = 0, useNoise = false) {
    if (!active || duration <= 0 || vol <= 0 || !fxLevel || !mainLevel) return;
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
    shape.gain.setValueAtTime(0, t);
    shape.gain.linearRampToValueAtTime(vol, t + Math.min(.001, duration / 4));
    shape.gain.exponentialRampToValueAtTime(.0001, t + duration);
    sweep.connect(shape);
    if (useNoise) source.start(t, random() * noise.duration);
    else source.start(t);
    source.stop(t + duration);
  }

  // A short stereo return for the depot yard. Independent early taps off
  // the shutters and bus glass, then a progressively darker diffuse field.
  function yard(input) {
    const rate = ctx.sampleRate;
    const ir = ctx.createBuffer(2, Math.round(rate * .91), rate);
    for (let side = 0; side < 2; side++) {
      const data = ir.getChannelData(side);
      let low = 0, mid = 0;
      for (let i = Math.round(.046 * rate); i < data.length; i++) {
        const t = i / rate, x = random() * 2 - 1;
        mid += .42 * (x - mid);
        low += .12 * (mid - low);
        data[i] = (low * Math.exp(-5.4*t) + (mid-low)*Math.exp(-12*t)) * Math.sqrt(84/rate);
      }
      const taps = side ? [.029,.063,.109,.177] : [.017,.042,.132,.221];
      taps.forEach((t,i) => data[Math.round(t*rate)] += [.24,-.16,.11,.055][i]);
    }
    const room = ctx.createConvolver();
    room.normalize = false;
    room.buffer = ir;
    room.connect(gain(effects,.39));
    input.connect(filter(room,'highpass',135,-4));
  }

  // Dry attack straight to the effects bus. Give the walls different distances
  // and bandwidths, then catch coincident peaks without compressor lookahead.

  function setupWeapons() {
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      curve[i] = .59 * Math.tanh(2.65 * (i / 1024 - 1));
    }
    ceiling.curve = curve;
    ceiling.connect(effects);
    weaponBus = gain(ceiling, .64);
    yard(ceiling);
    for (const [seconds, cutoff, side, level] of [
      [.012, 4800, -.68, .18], [.036, 3400, .72, .15], [.092, 1850, -.25, .086]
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
    [56,  325,  6600, 112, 1560,  .71]  // Aurora
  ];

  // Shared offline sound palette. Times and decay constants are milliseconds.
  function paint(duration, metal, recipe) {
    const rate = 32000, ms = rate / 1000, radians = tau / rate;
    const buffer = allocate(1, Math.ceil(duration * ms), rate);
    const data = buffer.getChannelData(0);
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
      const w = Math.min(13400, center) * radians, alpha = Math.sin(w) / (2 * q);
      const a = 2 * Math.cos(w) / (1 + alpha), b = (1 - alpha) / (1 + alpha);
      const drive = Math.sqrt(alpha / (1 + alpha));
      const fade = Math.exp(-1 / (life * ms)), rise = Math.exp(-1 / (attack * ms));
      const end = Math.min(data.length, (at + life * 6) * ms);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, edge = 1;
      let offset = Math.floor(random() * 65536);
      for (let i = Math.round(at * ms); i < end; i++) {
        const x = turbulence[offset++ & 65535];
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
      hiss(at + 1.1, 207, 1.5, 14, .115 * power);
      hiss(at + 2, 780, 2.1, 9, .079 * power);
      ring(at + .6, f * 1.63, f * 1.63, 1, 19, .032 * power);
    }
    function slide(at, length, power) {
      hiss(at, metal * .72, 1.4, length * .58, .16 * power, length * .17);
      hiss(at, 4300, .64, length * .47, .08 * power, 4);
      // Rough sliding stock, several teeth catching before the hard stop.
      for (let i = 1; i < 7; i++) {
        const t = at + length * (1 - (1 - i/7) ** 1.42);
        hiss(t, metal * jitter(), 1.35, 3, power * (.04 + random() * .065));
      }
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

    function glove(at, level) {
      hiss(at, 450, .92, 38, level * .072, 9);
      hiss(at + 6, 2540, .56, 31, level * .056, 8);
      hiss(at + 31, 5800, .83, 23, level * .024, 6);
    }
    function slap(at, level) {
      hiss(at, 158, .72, 21, .31 * level);
      hiss(at + .7, 1150, .64, 8, .19 * level);
      ring(at, 260, 96, 8, 12, .21 * level);
      clack(at + 5, .61, .61 * level);
      clack(at + 32, 1.27, .29 * level);
    }
    recipe({ring, hiss, clack, slide, brass, glove, slap, jitter});
    for (let i = 0; i < 480; i++) data[data.length-1-i] *= i / 480;
    return buffer;
  }

  function weaponTake(id, phase) {
    const [bass, body, crack, decay, metal] = reports[id];
    const firing = phase === -1;
    return paint(firing ? 1010 : 430, metal, ({ring,hiss,clack,slide,brass,glove,slap,jitter}) => {
      if (firing) {
        const d = decay * jitter();
        // Fast bipolar pressure front, followed by the wider gas plume.
        // Two delayed, spectrally different returns separate the shot from
        // the action. Reduce the wash on high-cadence weapons.
        const heavy = id === 0 || id === 7 || id === 8;
        const fast = id === 3 || id === 4 || id === 6 || id === 9;
        const life = fast ? 58 : heavy ? 142 : 97;
        const edge = heavy ? .88 : .68;
        hiss(.12, 9700 * jitter(), .85, 1.8, edge * .7);
        hiss(1.7, body * 1.72, 1.36, 13, edge * .6);
        hiss(3.1, 185 * jitter(), .83, life * .26, .56);
        hiss(6.4, body * 4.81, .73, life * .13, .31);
        hiss(7.7, bass * 1.38, 1.15, life * .43, .31, 2.1);
        hiss(22 * jitter(), 1110, .93, life * .34, .19, .5);
        hiss(68 * jitter(), 465, .79, life * .64, .096, 4);
        hiss(128 * jitter(), 216, 1.15, life * 1.02, fast ? .031 : .073, 7);
        hiss(178 * jitter(), 875, 1.12, life * .78, fast ? .018 : .037, 3);
        // Primer, muzzle crack, chest impact and a slower, darker depot tail.
        hiss(0, crack * jitter(), .62, 3.7, .82);
        hiss(.7, body * 3.8, .74, d * .22, .43);
        hiss(1, body * jitter(), .91, d * .44, .56);
        ring(.5, bass * 4.6, bass, d * .065, d * .28, .39);
        hiss(15, 720, .68, d * .91, .14, 14);
        hiss(34, 184, 1.25, d * 1.12, .12, 27);
        const cycle = jitter();
        switch (id) {
          case 0: // Pump back, hull out, fore-end locks forward.
            hiss(5, 1600, .47, 36, .34);
            slide(245 * cycle, 76, .93);
            hiss(375, 780, .84, 24, .096);
            hiss(589, 640, 2, 17, .091);
            brass(589, .27);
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
            brass(248 * cycle, .28);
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
            brass(663 * cycle, .61);
            break;
          case 8:
            hiss(8, 850, .48, 55, .55);
            ring(10, 165, 62, 19, 58, .41);
            clack(52, 1.25, .64);
            break;
          case 9: // Detuned ion discharge and branching arcs.
            ring(0, 2480, 94, 26, 83, .19);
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
        // Cloth movement and soft contact between glove and stock.
        if (phase === 0) glove(0,.87);
        if (phase === 2) glove(21,.67);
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
          default: { // Detachable magazines. Phase numbers above 2 are internal.
            const travel = { 1: 42, 3: 65, 4: 84, 7: 102 }[id] * jitter();
            switch (phase) {
              case 0: // Offhand breaks contact with the support.
                hiss(13, 320, .91, 22, .097, 4);
                clack(39, .79, .22);
                break;
              case 3: // Catch, spring, magazine falling clear, then a gap.
                clack(0, 1.46, .79);
                clack(19, .83, .88);
                hiss(23, metal, 1.13, travel * .47, .19, 3);
                hiss(41, 3960, .75, 35, .066, 6);
                break;
              case 1: // Retrieve from the pouch.
                glove(0, 1.2);
                hiss(34, 650, .86, 38, .114, 8);
                clack(49, 1.17, .23);
                break;
              case 4: // Seat against the spring.
                clack(0, .64, 1.09);
                ring(1, 410, 169, 7, 13, .14);
                clack(13, 1.71, .58);
                break;
              case 5: slap(0, id === 1 ? .82 : 1.04); break;
              case 6: // Return to battery and regrip.
                slide(0, travel * .51, .91);
                if (id === 7) clack(82, .69, .82);
                glove(38, .89);
                break;
              case 2: hiss(0, 215, .96, 15, .094); break;
            }
          }
        }
      }
    });
  }

  const takes = new Map();
  let patterBed, dropsBed;
  // Idle preparation can run while the title screen is open. No device is
  // requested until start(). All paths also work on an immediate first click.
  if (menu && window.requestIdleCallback && window.AudioBuffer) {
    const tasks = [
      () => { patterBed = shower(4.93, false); },
      () => { dropsBed = shower(11.63, true); },
      ...reports.map((_,id) => () => takes.set(id*8, [weaponTake(id, -1)]))
    ];
    function prime() {
      if (ctx || !tasks.length) return;
      tasks.shift()();
      if (tasks.length) window.requestIdleCallback(prime);
    }
    window.requestIdleCallback(prime);
  }
  const enabled = () => active && mainLevel && fxLevel;
  function play(buffer, level, side, delay = 0, speed = 1, dest = weaponBus) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(gain(side ? pan(dest, side) : dest, level));
    source.start(ctx.currentTime + delay);
    return source;
  }

  function weapon(id, phase, delay = 0, side = 0) {
    if (!enabled() || !Number.isInteger(id) || !reports[id]) return;
    const index = 8 * id + phase + 1;
    if (!takes.has(index)) takes.set(index, []);
    const bank = takes.get(index);
    const count = phase === -1 ? 4 : 2;
    if (!bank.length) bank.push(weaponTake(id, phase));
    const buffer = bank.shift();
    bank.push(buffer);
    if (bank.length < count) {
      const add = () => {
        if (bank.length < count) bank.push(weaponTake(id, phase));
      };
      if (window.requestIdleCallback) window.requestIdleCallback(add);
      else add();
    }
    const level = phase === -1 ? reports[id][5] : .84;
    return play(buffer, level * (.93 + random() * .11), side, delay, .973 + random() * .054);
  }

  const magazines = {1:1.22, 3:1.46, 4:1.68, 7:2.12};
  let gestures = [];
  function cancelGestures() {
    for (const source of gestures) source.stop();
    gestures = [];
  }
  function shot(id) {
    if (!Number.isInteger(id) || !reports[id]) return;
    cancelGestures();
    weapon(id, -1);
  }
  function reload(id, phase, duration) {
    if (!Number.isInteger(id) || !reports[id] || ![0,1,2].includes(phase)) return;
    if (phase === 0) cancelGestures();
    if (!enabled()) return;
    if (!magazines[id]) {
      weapon(id, phase, 0, phase === 1 ? -.22 : .11);
      return;
    }
    // Existing calls supply id and phase. Use the game's actual upgraded
    // duration when present. Standalone callers may supply seconds directly.
    const cycle = duration || (typeof magTime === 'number' && magTime) || magazines[id];
    const at = (fraction, part, side) => {
      gestures.push(weapon(id, part, cycle * (fraction - phase * .5), side));
    };
    if (phase === 0) {
      at(0, 0, -.21);
      at(.22, 3, -.32);
    } else if (phase === 1) {
      at(.5, 1, -.43);
      at(.62, 4, -.18);
      at(.76, 5, -.08);
      at(.9, 6, .13);
    } else {
      weapon(id, 2, 0, .09);
      gestures = [];
    }
  }

  // Short physical signatures. Leave the loudest transients for combat.
  const cues = {
    slide: [840, 770, .87, ({hiss,glove,slap}) => {
      glove(0, 1.4);
      slap(26, .44);
      hiss(26, 238, .74, 192, .14, 18);
      hiss(53, 1760, .77, 216, .108, 14);
      hiss(88, 4640, .74, 158, .077, 23);
      for (let i = 0; i < 30; i++) {
        hiss(38 + random()*415, 1300+random()*3700, 1.3, 4, .057);
      }
      glove(456, .89);
      hiss(510, 235, 1, 39, .127);
    }],
    upgrade: [780, 1420, .77, ({clack,ring,hiss,slap}) => {
      clack(0, 1, .8);
      clack(36, .73, .62);
      hiss(82, 1680, .92, 115, .17, 58);
      slap(186, .65);
      ring(191, 1200, 1180, 3, 132, .072);
      ring(193, 1860, 1830, 7, 83, .034);
    }],
    door: [1270, 485, .83, ({clack,hiss,slap,ring}) => {
      clack(0, 1.89, .98);
      clack(53, .67, 1.04);
      hiss(86, 188, .9, 400, .19, 53);
      hiss(121, 1780, 2.3, 271, .076, 40);
      for (let i = 0; i < 11; i++) {
        clack(122 + 53*i, .92 + .12*random(), .42);
      }
      slap(754, 1.03);
      ring(757, 155, 52, 18, 65, .15);
      clack(834, 1.37, .49);
    }],
    bus: [1550, 455, .86, ({clack,hiss,ring,slap}) => {
      hiss(0, 2700, .63, 111, .19, 7);
      clack(128, 1.27, .66);
      slap(266, .73);
      for (let i=0; i<17; i++) {
        const t = 287 + i*48 - i*i*.72;
        ring(t, 124, 44 + i, 11, 37, .13 - .004*i);
        hiss(t, 175, .89, 23, .083);
      }
    }],
    board: [582, 840, .81, ({hiss,clack,ring}) => {
      hiss(0, 730, 1.8, 74, .16, 4);
      for (const t of [69,259]) {
        hiss(t, 890, .83, 13, .28);
        ring(t, 228, 162, 9, 27, .23);
        ring(t, 439, 392, 3, 17, .092);
        clack(t+4, 2.35, .58);
      }
    }],
    points: [240, 1760, .48, ({ring,clack}) => {
      clack(0, .87, .41);
      ring(4, 1640, 1640, 1, 39, .083);
      ring(7, 2480, 2480, 1, 21, .035);
    }],
    locker: [1550, 1240, .74, ({clack,slide,hiss,slap,ring}) => {
      slide(0, 79, .87);
      hiss(88, 492, 1.1, 502, .12, 46);
      for (let i=0; i<15; i++) clack(120 + 34*i + 3*i*i, .92+.27*random(), .62);
      slap(1305, .97);
      ring(1313, 853, 845, 8, 58, .073);
    }],
    deny: [344, 600, .66, ({clack,hiss,ring}) => {
      for (const t of [0,116]) {
        clack(t, .89, .59);
        hiss(t, 319, 2.1, 29, .13);
        ring(t, 162, 103, 9, 26, .093);
      }
    }],
    reforge: [1600, 895, .84, ({hiss,clack,slap,ring}) => {
      slap(0, .87);
      hiss(113, 431, .74, 373, .19, 50);
      hiss(146, 4150, .95, 284, .14, 64);
      for (let i=0; i<46; i++) hiss(182 + random()*610, 3800+random()*4300, 1, 4, .14);
      clack(855, .94, .88);
      slap(1017, 1.11);
      hiss(1043, 2560, .84, 107, .15, 13);
      ring(1020, 832, 822, 15, 126, .083);
      ring(1023, 1341, 1338, 9, 106, .046);
    }],
    arrive: [1510, 530, .78, ({hiss,ring,slap,clack}) => {
      hiss(0, 172, .71, 309, .19, 24);
      ring(37, 1175, 756, 127, 110, .033);
      hiss(205, 3510, .77, 132, .17, 6);
      hiss(288, 1710, .9, 216, .12, 23);
      slap(545, .65);
      clack(692, 1.57, .65);
      ring(711, 907, 902, 7, 159, .072);
      ring(712, 1410, 1401, 12, 113, .037);
    }]
  };
  const lastCue = new Map();
  function cue(name) {
    if (!enabled() || !Object.prototype.hasOwnProperty.call(cues, name)) return;
    const now = ctx.currentTime;
    if (now - (lastCue.get(name) ?? -1) < (name === 'points' ? .095 : .075)) return;
    lastCue.set(name, now);
    if (name === 'locker' || name === 'reforge') cancelGestures();
    const [time, metal, level, recipe] = cues[name];
    if (!takes.has(name)) takes.set(name, paint(time, metal, recipe));
    play(takes.get(name), level, name === 'points' ? .25 : 0, 0, .975 + .05 * random());
  }

  window.DepotAudio = { start, set, intensity, suspend, tone, shot, reload, cue, weather };
})();
