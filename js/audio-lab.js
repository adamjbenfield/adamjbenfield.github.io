(() => {
  const root = document.querySelector('.audio-lab');
  if (!root) return;
  root.innerHTML = `
    <div class="lab-top"><div><small>INTERACTIVE DEMO</small><h3>Listen to the signal</h3></div>
      <button class="lab-play" aria-pressed="false">▶ Play</button></div>
    <div class="lab-source"><label>Source <select aria-label="Sound source"><option>Music</option><option>Test tones</option></select></label><span></span></div>
    <div class="lab-modes" role="group" aria-label="Signal stage">
      <button>Preamp</button><button>Mixer</button><button>Clipping</button>
    </div>
    <div class="lab-layout">
      <div class="lab-scope">
        <div class="lab-key"></div>
        <canvas role="img"></canvas>
        <div class="lab-scale"><span></span><span>1 ms / div</span></div>
      </div>
      <div class="lab-panel">
        <div class="lab-controls"></div>
        <div class="lab-note" aria-live="polite"></div>
      </div>
    </div>
    <div class="lab-info">Illustrative snapshot · Drive boosts are compensated after clipping. Start with your volume low. Playback loops until you press Stop.</div>`;
  const find = selector => root.querySelector(selector);
  const modes = [...root.querySelectorAll('.lab-modes button')];
  const canvas = find('canvas'), play = find('.lab-play');
  const blue = '#87baff', mint = '#6ee2c5', amber = '#ffbc73';
  let music = true, mode = 1, preamp = 109, mic = 70, aux = 70, drive = 100;
  let origin = 0, context, voice, playing = false;

  // Four bars at 128 BPM. Render the two parts once, locally.
  const rate = 32000, beat = 60/128, length = rate * beat * 16;
  const melody = new Float32Array(length), rhythm = new Float32Array(length);
  const tau = 2*Math.PI, sine = Math.sin;
  let seed = 19;
  function noise() {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  function note(track, at, duration, fn) {
    const start = Math.round(at * beat * rate), n = Math.round(duration * beat * rate);
    for (let i=0; i<n; i++) {
      track[(start+i)%length] += fn(i/rate) * Math.min(1,i/100,(n-i)/400);
    }
  }
  const hz = midi => 440 * 2**((midi-69)/12);
  const chords = [[38,57,60,64,65],[34,53,57,60,62],[41,57,60,64,67],[36,55,60,62,64]];
  const phrase = [[69,72,76,74,69,65],[65,69,72,74,72,69],[69,72,76,79,76,72],[67,72,74,76,72,64]];
  chords.forEach(([bass,...chord],bar) => {
    const pos = bar*4;
    chord.forEach(m => note(melody,pos,4,t=>{
      const p=tau*hz(m)*t;
      return 0.065*(1-Math.exp(-12*t))*Math.exp(-0.95*t)*(sine(p)+sine(p*1.003));
    }));
    phrase[bar].forEach((m,j) => {
      const start=pos+[0,0.75,1.5,2,2.75,3.5][j];
      for (let echo=0;echo<3;echo++) note(melody,start+echo*0.75,1.5,t=>{
        const p=tau*hz(m)*t;
        return 0.45*(0.26**echo)*Math.exp(-6*t)*(sine(p)+0.32*sine(2*p)*Math.exp(-12*t)+0.14*sine(3*p));
      });
    });
    for (let k=0;k<4;k++) {
      const at=pos+k;
      note(rhythm,at,0.85,t=>-0.93*sine(tau*(49*t+2.6*(1-Math.exp(-50*t))))*Math.exp(-12*t));
      note(rhythm,at+0.13,0.84,t=>{
        const p=tau*hz(bass+(k===3?12:0))*t;
        return 0.46*(1-Math.exp(-55*t))*Math.exp(-3*t)*(sine(p)+0.36*sine(2*p)+0.12*sine(3*p));
      });
      if(k%2) note(rhythm,at,0.45,t=>0.26*noise()*Math.exp(-23*t)+0.24*sine(tau*187*t)*Math.exp(-32*t));
      for (const off of [0.25,0.5,0.75]) {
        let prev=0;
        note(rhythm,at+off,0.22,t=>{
          const v=noise(), diff=v-prev; prev=v;
          return (off===0.5?0.12:0.042)*diff*Math.exp(-44*t);
        });
      }
    }
  });
  // Set a fixed reference using both channels at full level.
  let trough=0, min=0, max=0;
  for(let i=0;i<length;i++) {
    if(melody[i]+rhythm[i]<melody[trough]+rhythm[trough]) trough=i;
    min=Math.min(min,melody[i]); max=Math.max(max,melody[i]);
  }
  const normalise=-1/(melody[trough]+rhythm[trough]);
  // Find the largest negative excursion for the current balance. Centre
  // the scope on that sample so the picture agrees with the clipping status.
  let deepest = 0;
  function measureMix() {
    if (!music) {
      deepest = (mic + aux) / 200;
      return;
    }
    deepest = 0;
    trough = 0;
    for (let i=0; i<length; i++) {
      const depth = -(melody[i]*mic + rhythm[i]*aux) * normalise / 100;
      if (depth > deepest) { deepest = depth; trough = i; }
    }
  }

  function channels(a, b) {
    const left = a * mic / 100, right = b * aux / 100;
    const mix = left + right;
    if (mode === 1) return [left, right, mix];
    const driven = mix * drive / 100;
    return [driven, Math.max(-0.75, driven)];
  }

  function musicSignals(i) {
    if(mode===0) {
      const v=preamp*melody[i]/(max-min);
      return [v,-4.68*v];
    }
    return channels(melody[i]*normalise, rhythm[i]*normalise);
  }

  // The scope and audio share one signal model. Time is in seconds.
  // The preamp uses mV. The mix and cutoff examples use relative levels.
  function signals(t) {
    const a = -Math.cos(2 * Math.PI * 1000 * t);
    const b = -Math.cos(2 * Math.PI * 180 * t);
    if (mode === 0) {
      const input = preamp * a / 2;
      return [input, -4.68 * input];
    }
    return channels(a/2,b/2);
  }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    const range = mode === 0 ? 400 : mode === 2 ? Math.max(1.2, 1.3*deepest*drive/100) : 1.2;
    const y = v => h * (1 - v / range) / 2;
    const line = (x1,y1,x2,y2,colour) => {
      ctx.strokeStyle = colour;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    };
    for (let i=0; i<=8; i++) {
      const colour = i === 4 ? '#39516a' : '#1d2c3d';
      line(w*i/8,0,w*i/8,h,colour);
      line(0,h*i/8,w,h*i/8,colour);
    }
    if (mode === 2) {
      ctx.setLineDash([4,5]);
      line(0,y(-0.75),w,y(-0.75),'#a5784b');
    }
    const colours = mode === 1 ? [blue, amber, mint] : [blue, mint];
    colours.forEach((colour,j) => {
      const last = j === colours.length - 1;
      ctx.lineWidth = last ? 2.4 : 1.5;
      ctx.strokeStyle = colour;
      ctx.setLineDash(mode === 2 && !last ? [4,3] : []);
      ctx.beginPath();
      for (let i=0; i<=1200; i++) {
        const offset = i/1200 - 0.5;
        const index = (trough + Math.round(offset*0.04*rate) + length) % length;
        const v = music ? musicSignals(index)[j] : signals(offset*0.008)[j];
        ctx.lineTo(i*w/1200,y(v));
      }
      ctx.stroke();
    });
  }

  function fadeOut() {
    if (!voice) return;
    const {gain, source} = voice;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.004);
    source.stop(now + 0.03);
    voice = null;
  }

  function sound() {
    if (!playing || !context || context.state !== 'running') return;
    // A 50 ms loop fits 50 cycles at 1 kHz and 9 at 180 Hz.
    const buffer = music ? context.createBuffer(1,length,rate)
                         : context.createBuffer(1, Math.round(context.sampleRate/20), context.sampleRate);
    const data = buffer.getChannelData(0);
    let mean = 0;
    for (let i=0; i<data.length; i++) {
      const samples = music ? musicSignals(i) : signals(i / data.length / 20);
      data[i] = samples[samples.length-1] / (mode === 0 ? 400 : 1);
      mean += data[i] / data.length;
    }
    for (let i=0; i<data.length; i++) data[i] -= mean;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(context.destination);
    // Keep successive slider updates in phase during the crossfade.
    fadeOut();
    const start = context.currentTime;
    source.start(start, (start-origin) % buffer.duration);
    // Compensate boosts after clipping so comparisons stay at similar levels.
    const trim = mode === 2 ? Math.max(1,drive/100) : 1;
    gain.gain.setTargetAtTime((music ? 0.18 : 0.055)/trim,start,0.005);
    voice = {source,gain};
  }

  function stop() {
    playing = false;
    fadeOut();
    play.textContent = '▶ Play';
    play.setAttribute('aria-pressed','false');
  }
  play.onclick = async () => {
    if (playing) return stop();
    try {
      context ||= new AudioContext();
      playing = true;
      play.textContent = '■ Stop';
      play.setAttribute('aria-pressed','true');
      await context.resume();
      if (!playing) return;
      origin = context.currentTime;
      sound();
    } catch {
      stop();
      find('.lab-info').textContent = 'Audio unavailable in this browser. You can still explore the waveforms.';
    }
  };
  window.addEventListener('pagehide',stop);
  function update() {
    const clipped = deepest * drive / 100 > 0.7500001;
    const muted = !mic && !aux;
    const hint = muted ? 'Raise a channel in Mixer to hear it here.'
      : drive === 0 ? 'Raise the drive to hear your mix.'
      : clipped ? 'Negative peaks flatten at the amber line. Lower the drive to hear the difference.'
      : deepest * 4 <= 0.75 ? 'Raise a channel in Mixer to reach the clipping limit.'
      : 'Increase drive past ' + Math.floor(75 / deepest + 1e-6) + '% to clip this mix. The amber line is the model limit.';
    const notes = [
      ['−4.68 V/V', 'The output is inverted. At ' + preamp + ' mV peak-to-peak, the model gives ' + Math.round(preamp*4.68) + ' mV peak-to-peak using my measured gain with a 20 kΩ load.'],
      [mic || aux ? 'Two inputs, one output' : 'Both inputs muted', 'The green trace adds the two tones. Pull either slider to zero to hear the other channel on its own.'],
      [muted ? 'Both inputs muted' : !drive ? 'Drive muted' : clipped ? 'Clipping' : 'Clean output', hint]
    ];
    if (music) {
      notes[1][1] = 'Bring either slider down to zero to hear the other part on its own. The green trace shows the mix.';

    }
    const [title, text] = notes[mode];
    find('.lab-note').innerHTML = `<strong style="color:${mode===2 && clipped ? amber : mint}">${title}</strong>${text}`;
    canvas.setAttribute('aria-label',modes[mode].textContent + ' waveform. ' + title + '. ' + text);
    draw();
    sound();
  }

  function select(i) {
    mode = i;
    find('.lab-source span').textContent = music ? 'Original loop · 128 BPM' : 'Sine waves';
    find('.lab-scale span:last-child').textContent = music ? '5 ms / div' : '1 ms / div';
    modes.forEach((b,j) => b.setAttribute('aria-pressed', i===j));
    const keys = [
      [['Input',blue],['Output',mint]],
      [[music?'Keys':'Mic',blue],[music?'Beat':'Aux',amber],['Mix',mint]],
      [['Unclipped mix',blue],['Output',mint]]
    ][i];
    find('.lab-key').innerHTML = keys.map(([name,c]) => `<span style="color:${c}">${name}</span>`).join('');
    find('.lab-scale span').textContent = i === 0 ? '100 mV / div' : 'Relative level';
    const controls = find('.lab-controls');
    controls.replaceChildren();
    function slider(name,value,max,unit,change) {
      const label = document.createElement('label');
      label.innerHTML = `<span>${name}</span><output></output><input type="range" aria-label="${name}" min="0" max="${max}" value="${value}">`;
      controls.append(label);
      const input = label.querySelector('input');
      const read = () => {
        label.querySelector('output').textContent = input.value + unit;
        input.setAttribute('aria-valuetext',input.value + unit);
      };
      read();
      input.oninput = () => { change(+input.value); if (mode === 1) measureMix(); read(); update(); };
      return input;
    }
    if (i === 0) slider(music?'Keys input':'Input · 1 kHz',preamp,150,' mV p-p',v => preamp=v);
    if (i === 1) {
      slider(music?'Keys':'Mic · 1 kHz',mic,100,'%',v => mic=v);
      slider(music?'Beat + bass':'Aux · 180 Hz',aux,100,'%',v => aux=v);
    }
    if (i === 2) {
      const balance = document.createElement('div');
      balance.className = 'lab-balance';
      balance.textContent = (music ? 'Keys ' : 'Mic ') + mic + '%  ·  ' +
        (music ? 'Beat + bass ' : 'Aux ') + aux + '%';
      controls.append(balance);
      const input = slider('Drive',drive,400,'%',v => drive=v);
      const presets = document.createElement('div');
      presets.className = 'lab-presets';
      for (const value of [70,100,400]) {
        const button = document.createElement('button');
        button.textContent = value + '%';
        button.onclick = () => { input.value = value; input.oninput(); };
        presets.append(button);
      }
      controls.append(presets);
    }
    update();
  }
  modes.forEach((b,i) => b.onclick = () => select(i));
  find('select').onchange = e => {
    music = e.target.selectedIndex === 0;
    measureMix();
    select(mode);
  };
  measureMix();
  root.hidden = false;
  select(mode);
  new ResizeObserver(draw).observe(canvas);
})();

