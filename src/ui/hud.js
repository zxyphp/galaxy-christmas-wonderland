import { THEMES, GIFT_WISHES } from '../config/themes.js';
import { createBuiltInPhotoCards, createPolaroidFromImage } from '../scene/textures.js';

export class HudController {
  constructor(app) {
    this.app = app;
    this.toastTimer = null;
    this.wishIndex = 0;

    this.initThemeDots();
    this.bindToolbarButtons();
    this.bindCameraPresets();
    this.bindModals();
    this.bindLayerControls();
    this.bindPhotoManager();
    this.bindBlessingEditor();
    this.bindKeyboardShortcuts();
    this.startChristmasCountdown();
  }

  initThemeDots() {
    const picker = document.getElementById('theme-picker');
    picker.innerHTML = '';
    Object.values(THEMES).forEach((theme) => {
      const btn = document.createElement('button');
      btn.className = 'theme-dot' + (theme.id === this.app.currentThemeId ? ' active' : '');
      btn.style.background = theme.dotGradient;
      btn.title = `切换配色：${theme.name}`;
      btn.dataset.themeId = theme.id;
      btn.addEventListener('click', () => {
        this.app.applyTheme(theme.id);
        picker.querySelectorAll('.theme-dot').forEach((d) => d.classList.toggle('active', d.dataset.themeId === theme.id));
        this.showToast(`✨ 已切换至「${theme.name}」主题`);
      });
      picker.appendChild(btn);
    });
  }

  applyThemeCss(theme) {
    const root = document.documentElement.style;
    root.setProperty('--accent', theme.accent);
    root.setProperty('--accent-secondary', theme.accentSecondary);
    root.setProperty('--accent-soft', theme.accentSoft);
    root.setProperty('--greeting-color', theme.greetingColor);
    root.setProperty('--greeting-shadow', theme.greetingShadow);
  }

  bindToolbarButtons() {
    const btnPlay = document.getElementById('btn-play');
    btnPlay.addEventListener('click', () => {
      const rotating = this.app.toggleAutoRotate();
      btnPlay.textContent = rotating ? '❚❚' : '▶';
      btnPlay.classList.toggle('active', !rotating);
      this.showToast(rotating ? '▶️ 已恢复星河漫游旋转' : '⏸️ 已暂停自动旋转');
    });

    document.getElementById('btn-intro').addEventListener('click', () => {
      this.app.replayIntro();
      this.syncNebulaButton(false);
      this.showToast('✦ 正在重播星河聚合成树开场动画');
    });

    document.getElementById('btn-love-show').addEventListener('click', () => {
      this.app.triggerLoveCelebration();
    });

    const btnNebula = document.getElementById('btn-nebula');
    btnNebula.addEventListener('click', () => {
      const active = this.app.toggleNebulaMode();
      this.syncNebulaButton(active);
      this.showToast(active ? '🌌 粒子已绽放为璀璨星云' : '🎄 粒子正在重新聚合成圣诞树');
    });

    const btnFireworks = document.getElementById('btn-fireworks');
    btnFireworks.addEventListener('click', () => {
      const running = this.app.toggleFireworksShow();
      this.syncFireworksButton(running);
    });

    document.getElementById('btn-drop-gift').addEventListener('click', () => {
      this.app.triggerGiftDrop();
      this.showToast('🎁 圣诞老人加速空投了一枚发光礼盒！');
    });

    document.getElementById('btn-wish-meteor').addEventListener('click', () => {
      this.app.triggerWishMeteors();
      this.showToast('☄️ 许愿流星雨划过夜空，快许个圣诞愿望吧！');
    });

    document.getElementById('btn-snapshot').addEventListener('click', () => {
      this.app.exportGreetingCardPng();
      this.showToast('📸 已导出高清圣诞贺卡图片！');
    });

    const btnSound = document.getElementById('btn-sound');
    btnSound.classList.add('muted');
    let userTouchedSound = false;

    btnSound.addEventListener('click', () => {
      userTouchedSound = true;
      const playing = this.app.audio.toggle();
      this.syncSoundButton(playing);
      this.showToast(playing ? `🎵 正在播放：${this.app.audio.getCurrentSongName()}` : '🔇 已暂停圣诞音乐');
    });

    // Auto-start festive music softly on the visitor's very first interaction anywhere on the page
    const autoStartMusic = (e) => {
      if (userTouchedSound || this.app.audio.isPlaying) return;
      if (e.target?.closest?.('#btn-sound')) return;
      userTouchedSound = true;
      this.app.audio.start();
      this.syncSoundButton(true);
      this.showToast(`🎵 圣诞音乐已自动开启：${this.app.audio.getCurrentSongName()}`);
    };
    window.addEventListener('pointerdown', autoStartMusic, { once: true, capture: true });
    window.addEventListener('keydown', autoStartMusic, { once: true, capture: true });

    document.getElementById('btn-next-song').addEventListener('click', () => {
      userTouchedSound = true;
      const songName = this.app.audio.nextSong();
      this.syncSoundButton(true);
      this.showToast(`🎵 切换乐曲：${songName}`);
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      this.app.setCameraPreset('overview');
      this.syncCameraChips('overview');
      this.showToast('🔄 已重置为全景奇境视角');
    });

    document.getElementById('btn-fullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    const toolbar = document.getElementById('toolbar');
    const btnShow = document.getElementById('btn-toolbar-show');
    document.getElementById('btn-toolbar-hide').addEventListener('click', () => {
      toolbar.classList.add('collapsed');
      btnShow.classList.remove('hidden');
    });
    btnShow.addEventListener('click', () => {
      toolbar.classList.remove('collapsed');
      btnShow.classList.add('hidden');
    });
  }

  syncNebulaButton(isNebula) {
    const btn = document.getElementById('btn-nebula');
    btn.textContent = isNebula ? '聚合成树' : '星云散开';
    btn.classList.toggle('active', isNebula);
    document.getElementById('hero-header').classList.toggle('nebula-dim', isNebula);
  }

  syncFireworksButton(isRunning) {
    const btn = document.getElementById('btn-fireworks');
    btn.textContent = isRunning ? '⏹ 停止烟花' : '🎆 烟花秀';
    btn.classList.toggle('active', isRunning);
  }

  syncSoundButton(isPlaying) {
    const btn = document.getElementById('btn-sound');
    btn.classList.toggle('playing', isPlaying);
    btn.classList.toggle('muted', !isPlaying);
  }

  bindCameraPresets() {
    const container = document.getElementById('camera-presets');
    container.querySelectorAll('.cam-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.cam;
        this.app.setCameraPreset(key);
        this.syncCameraChips(key);
        this.showToast(`🎥 视角已切换：${chip.textContent}`);
      });
    });
  }

  syncCameraChips(activeKey) {
    document.querySelectorAll('#camera-presets .cam-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.cam === activeKey);
    });
  }

  bindModals() {
    const openModal = (id) => document.getElementById(id).classList.remove('hidden');
    const closeModal = (id) => document.getElementById(id).classList.add('hidden');

    document.getElementById('btn-layers').addEventListener('click', () => openModal('modal-layers'));
    document.getElementById('btn-photos').addEventListener('click', () => openModal('modal-photos'));
    document.getElementById('btn-blessing').addEventListener('click', () => openModal('modal-blessing'));
    document.getElementById('btn-shortcuts').addEventListener('click', () => openModal('modal-shortcuts'));

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    document.getElementById('btn-close-gift-popup').addEventListener('click', () => {
      closeModal('gift-popup');
    });

    document.getElementById('btn-close-blessing-display').addEventListener('click', () => {
      document.getElementById('blessing-display').classList.add('hidden');
    });
  }

  bindLayerControls() {
    // Quality buttons
    const qWrap = document.getElementById('quality-control');
    qWrap.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.quality;
        qWrap.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
        this.app.setQuality(q);
        this.showToast(`✨ 已切换画质档位：${btn.textContent}`);
      });
    });

    // Element visibility checkboxes
    const bindToggle = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('change', () => fn(el.checked));
    };

    bindToggle('toggle-sleigh', (v) => (this.app.sleigh.group.visible = v));
    bindToggle('toggle-village', (v) => (this.app.village.villageGroup.visible = v));
    bindToggle('toggle-characters', (v) => (this.app.village.charactersGroup.visible = v));
    bindToggle('toggle-aurora', (v) => (this.app.sky.auroraGroup.visible = v));
    bindToggle('toggle-snow', (v) => (this.app.sky.snowGroup.visible = v));
    bindToggle('toggle-romantic', (v) => (this.app.romantic.group.visible = v));
    bindToggle('toggle-photos', (v) => (this.app.photos.group.visible = v));

    // Sliders
    const bindSlider = (id, valId, fmt, fn) => {
      const input = document.getElementById(id);
      const out = document.getElementById(valId);
      input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        out.textContent = fmt(v);
        fn(v);
      });
    };

    bindSlider('slider-bloom', 'val-bloom', (v) => v.toFixed(2), (v) => {
      this.app.bloomPass.strength = v;
    });
    bindSlider('slider-snow', 'val-snow', (v) => `${v.toFixed(1)}x`, (v) => {
      this.app.sky.snowSpeedMult = v;
    });
    bindSlider('slider-sleigh', 'val-sleigh', (v) => `${v.toFixed(1)}x`, (v) => {
      this.app.sleigh.speedMultiplier = v;
    });
    bindSlider('slider-volume', 'val-volume', (v) => `${Math.round(v * 100)}%`, (v) => {
      this.app.audio.setVolume(v);
    });
  }

  bindPhotoManager() {
    const input = document.getElementById('input-photo-upload');
    input.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      files.forEach((file) => {
        if (this.app.photos.items.length >= 25) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 14) || '我们的圣诞记忆';
          try {
            const framed = await createPolaroidFromImage(reader.result, cleanName, 'For 琼 & Amy');
            this.app.photos.addPhoto(framed, cleanName);
          } catch {
            this.app.photos.addPhoto(reader.result, cleanName);
          }
          this.renderPhotoGrid();
        };
        reader.readAsDataURL(file);
      });
      input.value = '';
      this.showToast(`🖼️ 已将 ${files.length} 张专属照片装裱成发光拍立得挂上星河树！`);
    });

    document.getElementById('btn-load-sample-photos').addEventListener('click', () => {
      const cards = createBuiltInPhotoCards();
      let added = 0;
      cards.forEach((c) => {
        if (this.app.photos.items.length < 25) {
          this.app.photos.addPhoto(c.dataUrl, c.name);
          added++;
        }
      });
      this.renderPhotoGrid();
      this.showToast(`✨ 已载入 ${added} 张内置星河圣诞插画挂件`);
    });

    document.getElementById('btn-clear-photos').addEventListener('click', () => {
      this.app.photos.clearAll();
      this.renderPhotoGrid();
      this.showToast('🗑️ 已清空所有照片挂件');
    });

    this.renderPhotoGrid();
  }

  renderPhotoGrid() {
    const grid = document.getElementById('photo-grid');
    const countEl = document.getElementById('photo-count');
    const items = this.app.photos.items;
    countEl.textContent = items.length;
    grid.innerHTML = '';

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'photo-thumb';

      const img = document.createElement('img');
      img.src = item.dataUrl;
      img.alt = item.name;
      card.appendChild(img);

      const rm = document.createElement('button');
      rm.className = 'photo-remove';
      rm.textContent = '✕';
      rm.title = '移除';
      rm.addEventListener('click', () => {
        this.app.photos.removePhoto(item.id);
        this.renderPhotoGrid();
      });
      card.appendChild(rm);

      const focus = document.createElement('button');
      focus.className = 'photo-focus';
      focus.textContent = `查看 · ${item.name}`;
      focus.addEventListener('click', () => {
        document.getElementById('modal-photos').classList.add('hidden');
        this.app.focusPhotoOrnament(item.id);
      });
      card.appendChild(focus);

      grid.appendChild(card);
    });
  }

  bindBlessingEditor() {
    const toEl = document.getElementById('input-blessing-to');
    const linesEl = document.getElementById('input-blessing-lines');
    const fromEl = document.getElementById('input-blessing-from');
    const fwTextEl = document.getElementById('input-firework-text');

    document.getElementById('btn-save-blessing').addEventListener('click', () => {
      this.app.fireworkSkyText = fwTextEl.value.trim() || 'MERRY XMAS';
      this.showBlessingOverlay(toEl.value, linesEl.value, fromEl.value);
      document.getElementById('modal-blessing').classList.add('hidden');
      this.app.audio.playSparkleChime();
    });

    document.getElementById('btn-preview-sky-text').addEventListener('click', () => {
      const txt = fwTextEl.value.trim() || 'MERRY XMAS';
      this.app.fireworkSkyText = txt;
      document.getElementById('modal-blessing').classList.add('hidden');
      this.app.tree.showSkyText(txt, 5.2, 20.5, 0.052);
      this.app.sky.launchFirework({ x: -8, y: 20, z: -8 });
      this.app.sky.launchFirework({ x: 8, y: 21, z: -8 });
      this.showToast(`🎆 星空粒子文字「${txt}」已绽放！`);
    });

    document.getElementById('btn-reset-blessing').addEventListener('click', () => {
      toEl.value = 'TO: 最爱的 琼 & 宝贝 Amy';
      linesEl.value =
        '亲爱的琼，谢谢你把日子点亮成温柔童话，\n宝贝 Amy，愿你永远带着笑声与奇遇长大，\n今夜满天星河、极光与许愿天灯，\n只为我最爱的你们闪耀，圣诞快乐！';
      fromEl.value = '—— 永远爱你们的专属圣诞守望者';
      fwTextEl.value = 'LOVE 琼 & AMY';
      this.showToast('已恢复致 琼 & Amy 的专属冬日情书');
    });
  }

  showBlessingOverlay(to, body, from) {
    const wrap = document.getElementById('blessing-display');
    document.getElementById('blessing-to').textContent = to;
    document.getElementById('blessing-from').textContent = from;

    const linesWrap = document.getElementById('blessing-lines');
    linesWrap.innerHTML = '';
    const lines = body
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    lines.forEach((line, idx) => {
      const div = document.createElement('div');
      div.className = 'blessing-line';
      div.style.animationDelay = `${idx * 0.45}s`;
      div.textContent = line;
      linesWrap.appendChild(div);
    });

    wrap.classList.remove('hidden');
  }

  openRandomGiftWish() {
    const wish = GIFT_WISHES[this.wishIndex % GIFT_WISHES.length];
    this.wishIndex++;
    document.getElementById('gift-popup-title').textContent = wish.title;
    document.getElementById('gift-popup-body').textContent = wish.body;
    document.getElementById('gift-popup').classList.remove('hidden');
  }

  bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;

      const key = e.key.toLowerCase();
      if (key === ' ') {
        e.preventDefault();
        document.getElementById('btn-play').click();
      } else if (key === 'l') {
        document.getElementById('btn-love-show').click();
      } else if (key === 'n') {
        document.getElementById('btn-nebula').click();
      } else if (key === 'f') {
        document.getElementById('btn-fireworks').click();
      } else if (key === 'd') {
        document.getElementById('btn-drop-gift').click();
      } else if (key === 'w') {
        document.getElementById('btn-wish-meteor').click();
      } else if (key === 'm') {
        document.getElementById('btn-sound').click();
      } else if (key === 'c') {
        document.getElementById('btn-next-song').click();
      } else if (key === 'i') {
        document.getElementById('btn-intro').click();
      } else if (key === 'r') {
        document.getElementById('btn-reset').click();
      } else if (key === 'g') {
        document.getElementById('btn-photos').click();
      } else if (key === '?' || key === '/') {
        document.getElementById('btn-shortcuts').click();
      } else if (key >= '1' && key <= '5') {
        const keys = ['overview', 'tree', 'sleigh', 'village', 'aurora'];
        const preset = keys[parseInt(key, 10) - 1];
        this.app.setCameraPreset(preset);
        this.syncCameraChips(preset);
      } else if (key === 'escape') {
        document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
      }
    });
  }

  startChristmasCountdown() {
    const out = document.getElementById('countdown-text');
    const tick = () => {
      const now = new Date();
      let target = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
      const isChristmasDay = now.getMonth() === 11 && now.getDate() === 25;
      if (isChristmasDay) {
        out.textContent = '🎄 圣诞快乐！愿今日所有星光为你闪耀';
        return;
      }
      if (now > target) {
        target = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
      }
      const diff = Math.max(0, target - now);
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      out.textContent = `距离圣诞节还有 ${d} 天 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  updateStatus(particleCount, themeName, modeLabel, fps) {
    const el = document.getElementById('status-text');
    if (el) {
      el.textContent = `${particleCount.toLocaleString()} 粒子 · ${themeName} · ${modeLabel} · ${fps} FPS`;
    }
  }

  showTooltip(x, y, text) {
    const tip = document.getElementById('hover-tooltip');
    tip.textContent = text;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    tip.classList.remove('hidden');
  }

  hideTooltip() {
    document.getElementById('hover-tooltip').classList.add('hidden');
  }

  showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2800);
  }
}
