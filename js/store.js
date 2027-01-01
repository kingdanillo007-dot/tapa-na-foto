// Módulo de Estado, Persistência e Loja — Tapa na Foto
const Store = {
  STORAGE_KEY: 'tapa_na_foto_state_v1',

  defaultState: {
    coins: 50, // Bônus inicial para teste da loja
    level: 1,
    hp: 100,
    maxHp: 100,
    photos: [], // Carregado de CONFIG_PADRAO inicialmente
    currentPhotoIndex: 0,
    equippedWeapon: 'bionica',
    equippedSticker: 'turn-down',
    equippedSound: 'tapa',
    inventory: {
      weapons: ['bionica', 'chinelo'],
      stickers: ['turn-down', 'nariz'],
      sounds: ['tapa', 'buzina']
    },
    customAudios: {} // id -> url (objectURL)
  },

  state: null,

  catalog: {
    weapons: [
      { id: 'bionica', name: 'Mão Biônica', damage: 1, price: 0, desc: 'Padrão arcade de alta precisão.' },
      { id: 'chinelo', name: 'Chinelo Turbo', damage: 2, price: 0, desc: 'A clássica arma ancestral correta.' },
      { id: 'luva', name: 'Luva Gigante', damage: 5, price: 100, desc: 'Tapa com impacto de desenho animado.' },
      { id: 'martelo', name: 'Martelo Sônico', damage: 10, price: 300, desc: 'Gerador de ondas de choque estelares.' },
      { id: 'frigideira', name: 'Frigideira Espacial', damage: 20, price: 750, desc: 'Som metálico estridente e doloroso.' },
      { id: 'meteoro', name: 'Soco Meteoro', damage: 50, price: 2000, desc: 'Devasta o alvo em segundos.' }
    ],
    stickers: [
      { id: 'turn-down', name: 'Óculos Turn Down', price: 0, desc: 'Estilo inabalável.' },
      { id: 'nariz', name: 'Nariz de Palhaço', price: 0, desc: 'Honra o circo cósmico.' },
      { id: 'coroa', name: 'Coroa Imperial', price: 150, desc: 'Para majestades abaladas.' },
      { id: 'antenas', name: 'Antenas Alien', price: 350, desc: 'Sinais extraterrestres.' },
      { id: 'esbugalhados', name: 'Olhos Esbugalhados', price: 600, desc: 'Choque perpétuo.' },
      { id: 'estrelinhas', name: 'Estrelas Tontas', price: 1200, desc: 'Passarinhos voando ao redor.' }
    ],
    sounds: [
      { id: 'tapa', name: 'Tapa Clássico', price: 0, desc: 'O estalar tradicional.' },
      { id: 'buzina', name: 'Buzina Cômica', price: 0, desc: 'Honk honk hilário.' },
      { id: 'boing', name: 'Boing Mola', price: 80, desc: 'Salto elástico divertido.' },
      { id: 'grito', name: 'Grito Estridente', price: 200, desc: 'Expressão vocal intensa.' },
      { id: 'explosao', name: 'Explosão Neon', price: 500, desc: 'Impacto sônico destrutivo.' }
    ]
  },

  init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    let loadedState = null;

    if (saved) {
      try {
        loadedState = JSON.parse(saved);
      } catch (e) {
        console.error('Erro ao carregar estado do localStorage:', e);
      }
    }

    // Inicializar fotos padrão de CONFIG_PADRAO se necessário
    const defaultPhotos = (window.CONFIG_PADRAO && window.CONFIG_PADRAO.fotos) ? 
      window.CONFIG_PADRAO.fotos.map(f => ({ ...f, isObjectUrl: false })) : [];

    if (!loadedState) {
      this.state = {
        ...this.defaultState,
        photos: defaultPhotos
      };
    } else {
      this.state = {
        ...this.defaultState,
        ...loadedState,
        inventory: {
          ...this.defaultState.inventory,
          ...(loadedState.inventory || {})
        }
      };
      // Garantir que sempre há fotos (se state.photos estiver vazio)
      if (!this.state.photos || this.state.photos.length === 0) {
        this.state.photos = defaultPhotos;
      }
    }

    // Filtrar e remover blob: URLs antigas que quebram após recarregar (localStorage antigo)
    if (this.state.photos) {
      this.state.photos = this.state.photos.filter(p => !p.src || !p.src.startsWith('blob:'));
      if (this.state.photos.length === 0) {
        this.state.photos = defaultPhotos;
      }
    }

    // Validar limite máximo de 5 fotos no estado
    if (this.state.photos.length > 5) {
      this.state.photos = this.state.photos.slice(0, 5);
    }

    if (this.state.currentPhotoIndex >= this.state.photos.length) {
      this.state.currentPhotoIndex = 0;
    }

    // Manter apenas áudios customizados que possuem dados salvos em customAudios
    if (this.state.customAudios) {
      this.state.inventory.sounds = this.state.inventory.sounds.filter(id => !id.startsWith('custom_') || this.state.customAudios[id]);
      if (String(this.state.equippedSound).startsWith('custom_') && !this.state.customAudios[this.state.equippedSound]) {
        this.state.equippedSound = 'tapa';
      }
    }

    // Calcular HP máximo baseado no nível atual
    this.updateMaxHp();
    this.save();
  },

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error('Erro ao salvar estado:', e);
    }
  },

  updateMaxHp() {
    // HP cresce com o nível: 100, 250, 500, 900, 1500...
    const hpTable = [100, 250, 500, 900, 1500, 2500, 4000, 6000];
    const idx = Math.min(this.state.level - 1, hpTable.length - 1);
    this.state.maxHp = hpTable[idx] + (Math.max(0, this.state.level - hpTable.length) * 2000);
    if (this.state.hp > this.state.maxHp || this.state.hp <= 0) {
      this.state.hp = this.state.maxHp;
    }
  },

  addCoins(amount) {
    this.state.coins += amount;
    this.save();
    return this.state.coins;
  },

  spendCoins(amount) {
    // Validação rígida: compra não pode deixar saldo negativo
    if (this.state.coins < amount) {
      return false;
    }
    this.state.coins -= amount;
    this.save();
    return true;
  },

  getCurrentPhoto() {
    if (!this.state.photos || this.state.photos.length === 0) {
      return { id: 'fallback', nome: 'Alvo Padrão', src: '', isObjectUrl: false };
    }
    if (this.state.currentPhotoIndex >= this.state.photos.length) {
      this.state.currentPhotoIndex = 0;
    }
    return this.state.photos[this.state.currentPhotoIndex];
  },

  addPhotos(newPhotosList) {
    // Limite rígido de 5 fotos validado no estado
    const maxFotos = (window.CONFIG_PADRAO && window.CONFIG_PADRAO.maxFotos) || 5;
    const currentCount = this.state.photos.length;
    const availableSlots = maxFotos - currentCount;

    if (availableSlots <= 0) {
      alert(`Limite máximo de ${maxFotos} fotos atingido! Remova alguma foto antes de adicionar novas.`);
      return false;
    }

    const photosToAdd = newPhotosList.slice(0, availableSlots);
    for (const p of photosToAdd) {
      this.state.photos.push(p);
    }

    // Validação final de segurança no estado
    if (this.state.photos.length > maxFotos) {
      this.state.photos = this.state.photos.slice(0, maxFotos);
    }

    this.save();
    return true;
  },

  removePhoto(index) {
    if (this.state.photos.length <= 1) {
      alert('Você precisa manter pelo menos 1 foto na rotação!');
      return false;
    }

    if (index < 0 || index >= this.state.photos.length) return false;

    const photoToRemove = this.state.photos[index];
    
    // Revogação de ObjectURL se aplicável
    if (photoToRemove.isObjectUrl && photoToRemove.src && photoToRemove.src.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(photoToRemove.src);
      } catch (e) {
        console.error('Erro ao revogar ObjectURL:', e);
      }
    }

    this.state.photos.splice(index, 1);

    if (this.state.currentPhotoIndex >= this.state.photos.length) {
      this.state.currentPhotoIndex = 0;
    }

    this.save();
    return true;
  },

  buyItem(type, id, price) {
    // type: 'weapons', 'stickers', 'sounds'
    if (!this.state.inventory[type]) {
      this.state.inventory[type] = [];
    }

    if (this.state.inventory[type].includes(id)) {
      return true; // Já possui
    }

    // Validação de saldo (não pode ficar negativo)
    if (this.state.coins < price) {
      alert('TapaCoins insuficientes!');
      return false;
    }

    const success = this.spendCoins(price);
    if (!success) {
      alert('Saldo insuficiente!');
      return false;
    }

    this.state.inventory[type].push(id);
    this.save();
    return true;
  },

  equipItem(type, id) {
    // type: 'weapon', 'sticker', 'sound'
    const invKey = type === 'weapon' ? 'weapons' : type === 'sticker' ? 'stickers' : 'sounds';
    
    if (id && !this.state.inventory[invKey]?.includes(id)) {
      alert('Você ainda não possui este item!');
      return false;
    }

    if (type === 'weapon') this.state.equippedWeapon = id;
    if (type === 'sticker') this.state.equippedSticker = id;
    if (type === 'sound') this.state.equippedSound = id;

    this.save();
    return true;
  },

  nextPhoto() {
    // Avança para a próxima foto da fila
    this.state.currentPhotoIndex = (this.state.currentPhotoIndex + 1) % this.state.photos.length;
    this.state.level += 1;
    this.updateMaxHp();
    this.state.hp = this.state.maxHp;

    // Bônus de TapaCoins por subir de nível / zerar HP
    const bonus = this.state.level * 25;
    this.addCoins(bonus);
    this.save();
    return bonus;
  }
};
