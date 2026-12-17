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

  window.DepotAudio = { start, set, intensity, suspend, tone };
})();
