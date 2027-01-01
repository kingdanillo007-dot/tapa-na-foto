// Módulo de Áudio com Web Audio API e Fallback Sintetizado (file:// safe)
const AudioManager = {
  ctx: null,
  buffers: {},
  customBuffers: {},
  unlocked: false,

  init() {
    if (this.unlocked) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      this.ctx = new AudioContextClass();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.unlocked = true;
      this.loadDefaultAssets();
    } catch (e) {
      console.warn('Web Audio API não suportada ou bloqueada:', e);
    }
  },

  async loadDefaultAssets() {
    if (!window.CONFIG_PADRAO || !window.CONFIG_PADRAO.audios) return;
    const audios = window.CONFIG_PADRAO.audios;

    for (const [name, url] of Object.entries(audios)) {
      try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
        this.buffers[name] = audioBuffer;
      } catch (e) {
        // Fallback silencioso: se arquivo faltar ou falhar via file://, usa síntese procedural
        console.debug(`Áudio padrão '${name}' (${url}) usará sintetizador de fallback.`);
      }
    }
  },

  async loadCustomAudioFile(key, file) {
    if (!this.ctx) this.init();
    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.customBuffers[key] = audioBuffer;
      return true;
    } catch (e) {
      console.error('Erro ao carregar áudio customizado:', e);
      alert('Não foi possível carregar o arquivo de áudio.');
      return false;
    }
  },

  async loadCustomAudioFromDataUrl(key, dataUrl) {
    if (!this.ctx) this.init();
    try {
      const response = await fetch(dataUrl);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.customBuffers[key] = audioBuffer;
      return true;
    } catch (e) {
      console.warn('Erro ao decodificar áudio customizado salvo:', e);
      return false;
    }
  },

  play(soundName) {
    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(e => console.warn('Erro ao resumir AudioContext:', e));
    }

    // Verificar se há buffer customizado ou padrão carregado
    const buffer = this.customBuffers[soundName] || this.buffers[soundName];
    if (buffer) {
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start(0);
        return;
      } catch (e) {
        console.warn('Erro ao reproduzir buffer de áudio, usando sintetizador:', e);
      }
    }

    // Fallback Sintetizado (file:// safe & offline)
    this.synthesizeSound(soundName);
  },

  synthesizeSound(name) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    switch (name) {
      case 'tapa': {
        // Ruído branco filtrado (estalo de tapa)
        const bufferSize = this.ctx.sampleRate * 0.12; // 120ms
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.Q.setValueAtTime(1, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(now);
        break;
      }

      case 'buzina': {
        // Duas frequências em acorde de buzina
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(261.63, now); // C4
        osc2.frequency.setValueAtTime(329.63, now); // E4

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.3);
        osc2.stop(now + 0.3);
        break;
      }

      case 'boing': {
        // Pitch bend ascendente para boing de mola
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.25);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.25);
        break;
      }

      case 'grito': {
        // Oscilador com modulação descendente dramática
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(250, now + 0.4);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.4);
        break;
      }

      case 'explosao': {
        // Ruído branco grave com decaimento longo
        const bufferSize = this.ctx.sampleRate * 0.5;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(now);
        break;
      }

      default: {
        // Som padrão genérico (beep curto)
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      }
    }
  }
};

// Inicialização ao primeiro clique/toque/pointer na página
['click', 'touchstart', 'pointerdown', 'keydown'].forEach(evt => {
  window.addEventListener(evt, () => {
    AudioManager.init();
  }, { once: true });
});
