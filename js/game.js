// Módulo Principal do Jogo e Pool de Partículas — Tapa na Foto

// Pool Fixo de Partículas para otimização de 60fps (sem GC excessivo)
class ParticlePool {
  constructor(size = 40) {
    this.size = size;
    this.particles = [];
    for (let i = 0; i < size; i++) {
      this.particles.push({
        active: false,
        element: null,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0
      });
    }
    this.container = null;
  }

  init(containerElement) {
    this.container = containerElement;
    for (let p of this.particles) {
      const el = document.createElement('div');
      el.className = 'floating-text';
      el.style.display = 'none';
      this.container.appendChild(el);
      p.element = el;
    }
  }

  spawn(x, y, text, color = '#ffee00') {
    const p = this.particles.find(item => !item.active);
    if (!p) return; // Pool esgotado temporariamente

    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 40;
    p.vy = -60 - Math.random() * 40;
    p.life = 0;
    p.maxLife = 0.8; // segundos

    const el = p.element;
    el.textContent = text;
    el.style.color = color;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.display = 'block';
    el.style.opacity = '1';
    el.style.transform = 'scale(0.8)';
  }

  update(dt) {
    for (let p of this.particles) {
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.element.style.display = 'none';
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const progress = p.life / p.maxLife;
      const el = p.element;
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.style.opacity = `${1 - progress}`;
      el.style.transform = `scale(${0.8 + progress * 0.6})`;
    }
  }
}

// Gerenciador Principal do Jogo
const Game = {
  particlePool: new ParticlePool(50),
  lastTime: performance.now(),
  combo: 0,
  comboTimer: null,
  isShaking: false,

  init() {
    Store.init();

    // Restaurar áudios customizados salvos em Base64
    if (Store.state.customAudios) {
      for (const [id, dataUrl] of Object.entries(Store.state.customAudios)) {
        AudioManager.loadCustomAudioFromDataUrl(id, dataUrl);
      }
    }

    const arena = document.getElementById('arena');
    if (arena) {
      arena.dataset.weapon = Store.state.equippedWeapon || 'bionica';
    }

    this.particlePool.init(arena);
    this.setupEventListeners();
    this.updateUI();
    this.renderPhoto();

    // Iniciar loop requestAnimationFrame (60fps constantes)
    requestAnimationFrame((t) => this.loop(t));
  },

  loop(currentTime) {
    const dt = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    // Atualizar pool de partículas
    this.particlePool.update(Math.min(dt, 0.1));

    requestAnimationFrame((t) => this.loop(t));
  },

  setupEventListeners() {
    const arena = document.getElementById('arena');
    
    // Toque / Clique principal para dar tapas
    arena.addEventListener('pointerdown', (e) => {
      // Evitar propagação se clicar em botões internos
      if (e.target.closest('button') || e.target.closest('.modal')) return;
      
      const rect = arena.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      this.hit(x, y);
    });

    // Botões de navegação e modais
    document.getElementById('btn-store').addEventListener('click', () => this.openModal('store-modal'));
    document.getElementById('btn-photos').addEventListener('click', () => this.openModal('photos-modal'));

    // Fechar modais
    document.querySelectorAll('.close-modal, .modal').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target === el || e.target.classList.contains('close-btn') || e.target.dataset.close) {
          this.closeAllModals();
        }
      });
    });

    // Abas da Loja
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const pane = document.getElementById(`tab-${tabName}`);
        if (pane) pane.classList.add('active');
      });
    });

    // Upload de Fotos Múltiplas (Base64 para persistência segura em localStorage sem quebrar ao recarregar)
    const uploadInput = document.getElementById('photo-upload-input');
    if (uploadInput) {
      uploadInput.addEventListener('change', (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const maxFotos = (window.CONFIG_PADRAO && window.CONFIG_PADRAO.maxFotos) || 5;
        const currentCount = Store.state.photos.length;
        const availableSlots = maxFotos - currentCount;

        if (availableSlots <= 0) {
          alert(`Limite máximo de ${maxFotos} fotos atingido! Remova alguma foto antes de adicionar novas.`);
          uploadInput.value = '';
          return;
        }

        const filesToProcess = Array.from(files).slice(0, availableSlots);
        let processedCount = 0;
        const newPhotos = [];

        filesToProcess.forEach((file, i) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            const img = new Image();
            img.onerror = () => alert(`Não consegui abrir a imagem ${file.name}.`);
            img.onload = () => {
            // Reduz a foto para caber no localStorage
            const escala = Math.min(1, 600 / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * escala);
            canvas.height = Math.round(img.height * escala);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            newPhotos.push({
              id: 'upload_' + Date.now() + '_' + i,
              nome: file.name.replace(/\.[^/.]+$/, '').replace(/[<>"'&]/g, ''),
              src: dataUrl,
              isObjectUrl: false
            });
            processedCount++;

            if (processedCount === filesToProcess.length) {
              const success = Store.addPhotos(newPhotos);
              if (success) {
                this.renderPhotosList();
                this.renderPhoto();
                alert(`${newPhotos.length} foto(s) adicionada(s) com sucesso!`);
              }
              uploadInput.value = '';
            }
            };
            img.src = event.target.result;
          };
          reader.readAsDataURL(file);
        });
      });
    }

    // Upload de Áudio Externo com Persistência em Base64
    const audioUploadInput = document.getElementById('audio-upload-input');
    if (audioUploadInput) {
      audioUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
          const dataUrl = event.target.result;
          const audioId = 'custom_' + Date.now();

          Store.state.customAudios[audioId] = dataUrl;
          const success = await AudioManager.loadCustomAudioFromDataUrl(audioId, dataUrl);
          if (success) {
            if (!Store.state.inventory.sounds.includes(audioId)) {
              Store.state.inventory.sounds.push(audioId);
            }
            Store.state.equippedSound = audioId;
            Store.save();
            alert('Áudio externo carregado e salvo com sucesso!');
            this.renderStore();
          } else {
            alert('Não foi possível carregar o arquivo de áudio.');
          }
          audioUploadInput.value = '';
        };
        reader.readAsDataURL(file);
      });
    }

    // Botão rápido "Limpar e colocar minhas fotos"
    const clearAndAddBtn = document.getElementById('btn-clear-and-add');
    if (clearAndAddBtn) {
      clearAndAddBtn.addEventListener('click', () => {
        if (confirm('Deseja limpar a rotação atual de fotos e enviar novas?')) {
          Store.state.photos = [];
          Store.state.currentPhotoIndex = 0;
          Store.save();
          document.getElementById('photo-upload-input').click();
        }
      });
    }

    // Renderizar itens da loja e fotos iniciais
    this.renderStore();
    this.renderPhotosList();
  },

  hit(x, y) {
    const arena = document.getElementById('arena');
    const weaponId = Store.state.equippedWeapon || 'bionica';
    if (arena) arena.dataset.weapon = weaponId;

    // Obter dano da arma equipada
    const weapon = Store.catalog.weapons.find(w => w.id === weaponId) || Store.catalog.weapons[0];
    const damage = weapon.damage * Math.min(3, Math.max(1, this.combo));

    // Reduzir HP
    Store.state.hp -= damage;
    Store.addCoins(weapon.damage); // Ganha TapaCoins por tapa

    // Gerenciar Combo
    this.combo++;
    if (this.comboTimer) clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => {
      this.combo = 0;
      this.updateUI();
    }, 1500);

    // Tocar Som Equipado
    const soundId = Store.state.equippedSound || 'tapa';
    AudioManager.play(soundId);

    // Efeitos visuais exclusivos por arma no impacto
    this.spawnWeaponImpactEffect(x, y, weaponId);

    // Partículas flutuantes de dano
    this.particlePool.spawn(x, y, `-${damage}`, '#ffee00');
    if (this.combo > 1) {
      this.particlePool.spawn(x, y - 25, `Combo x${Math.min(3, this.combo)}!`, '#ff007f');
    }

    // Efeito de tremor na arena
    const wrapper = document.getElementById('target-wrapper');
    if (wrapper) {
      wrapper.classList.remove('shake');
      void wrapper.offsetWidth; // reflow
      wrapper.classList.add('shake');
    }

    // Verificar se HP chegou a 0 (Zerar HP)
    if (Store.state.hp <= 0) {
      const bonus = Store.nextPhoto();
      AudioManager.play('explosao');
      this.particlePool.spawn(x, y - 50, `Nível vencido! +${bonus} TapaCoins`, '#00ffff');
      this.renderPhoto();
    }

    this.updateUI();
    this.updateDamageVisuals();
    Store.save();
  },

  spawnWeaponImpactEffect(x, y, weaponId) {
    const arena = document.getElementById('arena');
    if (!arena) return;

    let emoji = '🦾';
    if (weaponId === 'chinelo') emoji = '🩴';
    else if (weaponId === 'luva') emoji = '🥊';
    else if (weaponId === 'martelo') emoji = '🔨';
    else if (weaponId === 'frigideira') emoji = '🍳';
    else if (weaponId === 'meteoro') emoji = '☄️';

    const impactEl = document.createElement('div');
    impactEl.className = 'weapon-impact-effect';
    impactEl.textContent = emoji;
    impactEl.style.left = `${x - 20}px`;
    impactEl.style.top = `${y - 20}px`;
    arena.appendChild(impactEl);
    setTimeout(() => impactEl.remove(), 400);

    const ring = document.createElement('div');
    ring.className = 'shockwave-ring';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    arena.appendChild(ring);
    setTimeout(() => ring.remove(), 400);
  },

  updateUI() {
    // Atualizar moedas
    const coinsEl = document.getElementById('stat-coins');
    if (coinsEl) coinsEl.textContent = Store.state.coins;

    // Atualizar nível
    const levelEl = document.getElementById('stat-level');
    if (levelEl) levelEl.textContent = Store.state.level;

    // Atualizar dano por toque
    const weaponId = Store.state.equippedWeapon || 'bionica';
    const weapon = Store.catalog.weapons.find(w => w.id === weaponId) || Store.catalog.weapons[0];
    const damageEl = document.getElementById('stat-damage');
    if (damageEl) damageEl.textContent = weapon.damage;

    // Barra de HP
    const hpPercent = Math.max(0, (Store.state.hp / Store.state.maxHp) * 100);
    const hpFill = document.getElementById('hp-fill');
    const hpText = document.getElementById('hp-text');
    if (hpFill) hpFill.style.width = `${hpPercent}%`;
    if (hpText) hpText.textContent = `${Math.ceil(Store.state.hp)} / ${Store.state.maxHp}`;

    // Combo badge
    const comboBadge = document.getElementById('combo-badge');
    if (comboBadge) {
      if (this.combo > 1) {
        comboBadge.textContent = `COMBO x${Math.min(3, this.combo)}`;
        comboBadge.classList.add('active');
      } else {
        comboBadge.classList.remove('active');
      }
    }
  },

  renderPhoto() {
    const photo = Store.getCurrentPhoto();
    const container = document.getElementById('target-photo-container');
    if (!container) return;

    container.innerHTML = `
      <img src="${photo.src}" alt="${photo.nome}" class="target-photo" id="current-target-img" onerror="Game.handleImageError(this)">
      <div class="damage-overlay" id="damage-overlay"></div>
      <div id="stickers-container"></div>
    `;

    this.updateDamageVisuals();
  },

  handleImageError(imgElement) {
    // Fallback desenhado quando a foto padrão faltar
    const photo = Store.getCurrentPhoto();
    const parent = imgElement.parentElement;
    if (!parent) return;

    parent.innerHTML = `
      <div class="fallback-target">
        <div class="avatar-icon">🤖</div>
        <div class="avatar-name">${photo.nome || 'Alvo Padrão'}</div>
        <p style="font-size:0.75rem; margin-top:8px; opacity:0.8;">(Foto padrão indisponível — Fallback Ativo)</p>
      </div>
      <div class="damage-overlay" id="damage-overlay"></div>
      <div id="stickers-container"></div>
    `;
    this.updateDamageVisuals();
  },

  updateDamageVisuals() {
    const hpPercent = (Store.state.hp / Store.state.maxHp) * 100;
    const overlay = document.getElementById('damage-overlay');
    const stickersContainer = document.getElementById('stickers-container');
    const wrapper = document.getElementById('target-wrapper');

    if (!overlay || !stickersContainer || !wrapper) return;

    let overlayClass = 'damage-overlay';
    let stickersHtml = '';

    // Adesivo equipado atual com animações contínuas em CSS
    const stickerId = Store.state.equippedSticker;
    if (stickerId) {
      if (stickerId === 'turn-down') {
        stickersHtml += `<div class="sticker sticker-turn-down" style="top: 22%; left: 20%; font-size: 2.5rem;">🕶️</div>`;
      } else if (stickerId === 'nariz') {
        stickersHtml += `<div class="sticker sticker-pulse" style="top: 42%; left: 42%; font-size: 2rem;">🔴</div>`;
      } else if (stickerId === 'coroa') {
        stickersHtml += `<div class="sticker sticker-pulse" style="top: 4%; left: 32%; font-size: 2.5rem;">👑</div>`;
      } else if (stickerId === 'antenas') {
        stickersHtml += `<div class="sticker sticker-sway" style="top: 2%; left: 32%; font-size: 2.5rem;">👽🛸</div>`;
      } else if (stickerId === 'esbugalhados') {
        stickersHtml += `<div class="sticker sticker-spin" style="top: 24%; left: 25%; font-size: 2.5rem;">👀</div>`;
      } else if (stickerId === 'estrelinhas') {
        stickersHtml += `<div class="sticker sticker-orbit" style="top: 18%; left: 28%; font-size: 2rem;">💫</div>`;
      }
    }

    // Danos progressivos abaixo de 60% e 30% HP (Galos animados e curativos)
    if (hpPercent <= 60 && hpPercent > 30) {
      overlayClass += ' visible red';
      stickersHtml += `<div class="sticker sticker-bump" style="top: 14%; right: 25%; font-size: 1.8rem;">🥚</div>`;
      stickersHtml += `<div class="sticker" style="top: 35%; left: 16%; font-size: 1.5rem;">🩹</div>`;
    } else if (hpPercent <= 30) {
      overlayClass += ' visible red';
      stickersHtml += `<div class="sticker sticker-bump" style="top: 12%; left: 25%; font-size: 2rem;">🥚</div>`;
      stickersHtml += `<div class="sticker sticker-bump" style="top: 10%; right: 25%; font-size: 2rem;">🥚</div>`;
      stickersHtml += `<div class="sticker sticker-orbit" style="top: 25%; left: 35%; font-size: 2.2rem;">💫🌀</div>`;
      stickersHtml += `<div class="sticker" style="bottom: 22%; left: 28%; font-size: 1.8rem;">🩹</div>`;
      stickersHtml += `<div class="sticker" style="bottom: 28%; right: 25%; font-size: 1.8rem;">🩹</div>`;
    }

    overlay.className = overlayClass;
    stickersContainer.innerHTML = stickersHtml;
  },

  openModal(modalId) {
    document.querySelectorAll('.modal').forEach(m => m.classList.remove('open'));
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('open');

    if (modalId === 'store-modal') {
      this.renderStore();
    } else if (modalId === 'photos-modal') {
      this.renderPhotosList();
    }
  },

  closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.remove('open'));
  },

  renderStore() {
    // Renderizar Armas
    const weaponsContainer = document.getElementById('weapons-list');
    if (weaponsContainer) {
      weaponsContainer.innerHTML = Store.catalog.weapons.map(w => {
        const owned = Store.state.inventory.weapons.includes(w.id);
        const equipped = Store.state.equippedWeapon === w.id;
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>${w.name} (+${w.damage} Dano)</h4>
              <p>${w.desc}</p>
            </div>
            <div class="item-action">
              <span class="price-tag">${w.price === 0 ? 'GRÁTIS' : w.price + ' TapaCoins'}</span>
              ${equipped ? 
                '<button class="btn btn-cyan" disabled>Equipado</button>' : 
                (owned ? 
                  `<button class="btn" onclick="Game.equip('weapon', '${w.id}')">Equipar</button>` : 
                  `<button class="btn btn-yellow" onclick="Game.buy('weapons', '${w.id}', ${w.price})">Comprar</button>`
                )
              }
            </div>
          </div>
        `;
      }).join('');
    }

    // Renderizar Adesivos
    const stickersContainer = document.getElementById('stickers-list');
    if (stickersContainer) {
      stickersContainer.innerHTML = Store.catalog.stickers.map(s => {
        const owned = Store.state.inventory.stickers.includes(s.id);
        const equipped = Store.state.equippedSticker === s.id;
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>${s.name}</h4>
              <p>${s.desc}</p>
            </div>
            <div class="item-action">
              <span class="price-tag">${s.price === 0 ? 'GRÁTIS' : s.price + ' TapaCoins'}</span>
              ${equipped ? 
                '<button class="btn btn-cyan" disabled>Equipado</button>' : 
                (owned ? 
                  `<button class="btn" onclick="Game.equip('sticker', '${s.id}')">Equipar</button>` : 
                  `<button class="btn btn-yellow" onclick="Game.buy('stickers', '${s.id}', ${s.price})">Comprar</button>`
                )
              }
            </div>
          </div>
        `;
      }).join('');
    }

    // Renderizar Sons
    const soundsContainer = document.getElementById('sounds-list');
    if (soundsContainer) {
      const standardSounds = Store.catalog.sounds;
      const customSoundIds = Store.state.inventory.sounds.filter(id => id.startsWith('custom_'));
      
      let html = standardSounds.map(snd => {
        const owned = Store.state.inventory.sounds.includes(snd.id);
        const equipped = Store.state.equippedSound === snd.id;
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>${snd.name}</h4>
              <p>${snd.desc}</p>
            </div>
            <div class="item-action">
              <span class="price-tag">${snd.price === 0 ? 'GRÁTIS' : snd.price + ' TapaCoins'}</span>
              ${equipped ? 
                '<button class="btn btn-cyan" disabled>Equipado</button>' : 
                (owned ? 
                  `<button class="btn" onclick="Game.equip('sound', '${snd.id}')">Equipar</button>` : 
                  `<button class="btn btn-yellow" onclick="Game.buy('sounds', '${snd.id}', ${snd.price})">Comprar</button>`
                )
              }
            </div>
          </div>
        `;
      }).join('');

      // Sons customizados carregados pelo usuário
      for (const customId of customSoundIds) {
        const equipped = Store.state.equippedSound === customId;
        html += `
          <div class="item-card">
            <div class="item-info">
              <h4>Áudio Externo (${customId})</h4>
              <p>Arquivo de som carregado pelo usuário.</p>
            </div>
            <div class="item-action">
              <span class="price-tag">PERSONALIZADO</span>
              ${equipped ? 
                '<button class="btn btn-cyan" disabled>Equipado</button>' : 
                `<button class="btn" onclick="Game.equip('sound', '${customId}')">Equipar</button>`
              }
            </div>
          </div>
        `;
      }

      soundsContainer.innerHTML = html;
    }
  },

  buy(type, id, price) {
    const success = Store.buyItem(type, id, price);
    if (success) {
      alert('Compra realizada com sucesso!');
      this.renderStore();
      this.updateUI();
    }
  },

  equip(type, id) {
    const success = Store.equipItem(type, id);
    if (success) {
      if (type === 'weapon') {
        const arena = document.getElementById('arena');
        if (arena) arena.dataset.weapon = id;
      }
      this.renderStore();
      this.updateUI();
    }
  },

  renderPhotosList() {
    const listContainer = document.getElementById('photos-rotation-list');
    const counterEl = document.getElementById('photos-counter');
    if (!listContainer) return;

    const photos = Store.state.photos;
    if (counterEl) {
      counterEl.textContent = `${photos.length} / 5`;
    }

    listContainer.innerHTML = photos.map((p, idx) => `
      <div class="photo-item">
        <img src="${p.src}" alt="${p.nome}" class="photo-thumb" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22><rect width=%2250%22 height=%2250%22 fill=%22%23444%22/><text x=%2225%22 y=%2230%22 font-size=%2220%22 text-anchor=%22middle%22 fill=%22%23fff%22>🤖</text></svg>'">
        <div class="photo-details">
          <h5>${p.nome} ${idx === Store.state.currentPhotoIndex ? '(Atual)' : ''}</h5>
          <span>${p.isObjectUrl ? 'Upload do Usuário' : 'Foto Padrão'}</span>
        </div>
        ${photos.length > 1 ? `<button class="btn btn-yellow" style="padding:6px 10px; font-size:0.8rem;" onclick="Game.removePhoto(${idx})">Remover</button>` : ''}
      </div>
    `).join('');
  },

  removePhoto(index) {
    const success = Store.removePhoto(index);
    if (success) {
      this.renderPhotosList();
      this.renderPhoto();
      alert('Foto removida com sucesso!');
    }
  }
};

// Iniciar o jogo quando o DOM carregar
document.addEventListener('DOMContentLoaded', () => {
  Game.init();
});
