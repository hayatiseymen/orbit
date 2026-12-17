export type AmbientSound = 'off' | 'rain' | 'deep' | 'ambient';

class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stopFns: Array<() => void> = [];
  private volume = 0.45;

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.05);
    }
  }

  start(mode: AmbientSound) {
    this.stop();
    if (mode === 'off' || typeof window === 'undefined') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(this.volume * 0.35, ctx.currentTime + 0.6);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;

    if (mode === 'rain') {
      this.startRain(ctx, masterGain);
    } else if (mode === 'deep') {
      this.startDeepBrown(ctx, masterGain);
    } else if (mode === 'ambient') {
      this.startAmbientPad(ctx, masterGain);
    }
  }

  private createCrossfadedBuffer(
    ctx: AudioContext,
    seconds: number,
    generator: (channel: Float32Array) => void
  ) {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    const fadeSamples = Math.floor(ctx.sampleRate * 0.5);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      generator(data);
      // Döngü geçişindeki tıkırtıyı yok etmek için uçları harmanla
      for (let i = 0; i < fadeSamples; i++) {
        const ratio = i / fadeSamples;
        const endIdx = length - fadeSamples + i;
        data[endIdx] = data[endIdx] * (1 - ratio) + data[i] * ratio;
      }
    }
    return buffer;
  }

  private startRain(ctx: AudioContext, dest: AudioNode) {
    // Stereo pembe gürültü (Paul Kellet filtresi)
    const buffer = this.createCrossfadedBuffer(ctx, 6, (data) => {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    });

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 380;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2800;

    // Yağmurun doğal dalgalanması için yavaş LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 550;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    src.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(dest);

    src.start();
    lfo.start();
    this.stopFns.push(() => {
      src.stop();
      lfo.stop();
    });
  }

  private startDeepBrown(ctx: AudioContext, dest: AudioNode) {
    // Stereo sıcak bas uğultu (tiz parazit yok)
    const buffer = this.createCrossfadedBuffer(ctx, 6, (data) => {
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.0;
      }
    });

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 180;

    src.connect(lowpass);
    lowpass.connect(dest);
    src.start();
    this.stopFns.push(() => src.stop());
  }

  private startAmbientPad(ctx: AudioContext, dest: AudioNode) {
    // Yumuşak Cmaj9 ambient pad akoru (C3, G3, B3, D4)
    const freqs = [130.81, 196.0, 246.94, 293.66];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    filter.connect(dest);
    lfo.start();

    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4; // Hafif sıcak koro etkisi
      g.gain.value = idx === 0 ? 0.22 : 0.1;

      osc.connect(g);
      g.connect(filter);
      osc.start();
      oscs.push(osc);
    });

    this.stopFns.push(() => {
      lfo.stop();
      oscs.forEach((o) => o.stop());
    });
  }

  stop() {
    this.stopFns.forEach((fn) => {
      try {
        fn();
      } catch {
        // Zaten durdurulduysa yoksay
      }
    });
    this.stopFns = [];
    try {
      this.ctx?.close();
    } catch {
      // Yoksay
    }
    this.ctx = null;
    this.masterGain = null;
  }
}

export const focusAudio = new FocusAudioEngine();