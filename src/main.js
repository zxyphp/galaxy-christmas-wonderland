import './styles/main.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { THEMES, QUALITY_PRESETS, CAMERA_PRESETS } from './config/themes.js';
import {
  createGlowParticleTexture,
  createSnowflakeTexture,
  createStarFlareTexture,
  createWarmWindowTexture,
  createCandyCaneTexture,
  createBuiltInPhotoCards,
} from './scene/textures.js';
import { GalaxyParticleTree } from './scene/particleTree.js';
import { SantaSleighSystem } from './scene/sleighAndSanta.js';
import { WinterVillage } from './scene/winterVillage.js';
import { SkyEffects } from './scene/skyEffects.js';
import { PhotoOrnamentsSystem } from './scene/photoOrnaments.js';
import { ChristmasAudio } from './audio/christmasAudio.js';
import { HudController } from './ui/hud.js';
import { registerExpectedModels, onModelsLoadProgress } from './scene/modelLoader.js';

class GalaxyChristmasApp {
  constructor() {
    this.currentThemeId = 'classicEmerald';
    this.currentQualityId = 'medium';
    this.isNebula = false;
    this.autoRotate = true;
    this.followSleigh = false;
    this.fireworkSkyText = 'MERRY XMAS';
    this.countdownTimers = [];

    // Smooth camera lerp target
    this.camTransition = null;

    this.initLoadingOverlay();
    this.initRendererAndScene();
    this.initTexturesAndModules();
    this.initInteractions();

    this.audio = new ChristmasAudio();
    this.sky.onFireworkSound = (kind) => this.audio.playFireworkSound(kind);

    this.hud = new HudController(this);
    this.applyTheme(this.currentThemeId);

    // Pre-load 6 built-in festive Polaroid ornaments so the 3D scene immediately looks rich & story-filled
    const defaultCards = createBuiltInPhotoCards();
    defaultCards.forEach((card) => this.photos.addPhoto(card.dataUrl, card.name));
    this.hud.renderPhotoGrid();

    // FPS tracking & loop
    this.clock = new THREE.Clock();
    this.fpsFrames = 0;
    this.fpsLast = performance.now();
    this.fpsValue = 60;

    window.addEventListener('resize', () => this.onResize());
    this.animate();
  }

  initLoadingOverlay() {
    const overlay = document.getElementById('loading-overlay');
    const barFill = document.getElementById('loading-bar-fill');
    const percentEl = document.getElementById('loading-percent');
    const statusEl = document.getElementById('loading-status');
    if (!overlay) return;

    let finished = false;
    const finishLoading = () => {
      if (finished) return;
      finished = true;
      if (barFill) barFill.style.width = '100%';
      if (percentEl) percentEl.textContent = '100%';
      if (statusEl) statusEl.textContent = '✨ 星河奇境已点亮，欢迎进入！';
      setTimeout(() => overlay.classList.add('done'), 260);
    };

    registerExpectedModels([
      'santa-sleigh',
      'snowman',
      'reindeer-ground',
      'reindeer-fawn',
      'pine-tree',
      'cabin',
    ]);

    onModelsLoadProgress(({ ratio, doneCount, totalCount, allDone }) => {
      const pct = Math.max(5, Math.min(100, Math.round(ratio * 100)));
      if (barFill) barFill.style.width = `${pct}%`;
      if (percentEl) percentEl.textContent = `${pct}%`;
      if (statusEl && !allDone) {
        statusEl.textContent = `正在加载 3D 圣诞模型 (${doneCount} / ${totalCount})...`;
      }
      if (allDone) finishLoading();
    });

    // Safety fallback so loading screen never stays stuck on slow/offline networks
    setTimeout(finishLoading, 18000);
  }

  initRendererAndScene() {
    const canvas = document.getElementById('scene');
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true, // Needed for instant PNG Greeting Card snapshot export
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    const theme = THEMES[this.currentThemeId];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(theme.skyTop);
    this.scene.fog = new THREE.FogExp2(theme.fogColor, 0.0115);

    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.2, 260);
    const startCam = CAMERA_PRESETS.overview;
    this.camera.position.set(...startCam.pos);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.48;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 68;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.set(...startCam.target);
    this.controls.update();

    // Cancel auto-transition when user drags manually
    this.controls.addEventListener('start', () => {
      this.camTransition = null;
      if (this.followSleigh) {
        this.followSleigh = false;
        this.hud?.syncCameraChips('');
      }
    });

    // Cinematic Night Lighting for Style A 3D Models + Particle Glow
    this.ambientLight = new THREE.AmbientLight(theme.ambientLight, 0.92);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x8ec5ff, 0x101428, 0.62);
    this.scene.add(this.hemiLight);

    this.moonDirLight = new THREE.DirectionalLight(0xffe6bd, 0.95);
    this.moonDirLight.position.set(22, 28, -26);
    this.scene.add(this.moonDirLight);

    this.rimLight = new THREE.DirectionalLight(theme.rimLight, 0.52);
    this.rimLight.position.set(-20, 12, 24);
    this.scene.add(this.rimLight);

    // Post-processing Bloom Pipeline tuned so emissives glow dreamily while snow & 3D meshes stay crisp
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42, // strength
      0.46, // radius
      0.78 // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  initTexturesAndModules() {
    this.glowTexture = createGlowParticleTexture();
    this.snowflakeTexture = createSnowflakeTexture();
    this.starFlareTexture = createStarFlareTexture();
    this.windowTexture = createWarmWindowTexture();
    this.candyTexture = createCandyCaneTexture();

    const theme = THEMES[this.currentThemeId];
    const quality = QUALITY_PRESETS[this.currentQualityId];

    // 1. Hero Galaxy Particle Christmas Tree
    this.tree = new GalaxyParticleTree(this.glowTexture, this.starFlareTexture, theme, quality);
    this.scene.add(this.tree.group);

    // 2. Flying Santa & 4-Reindeer Sleigh with Stardust Trail & Gift Drops
    this.sleigh = new SantaSleighSystem(this.glowTexture);
    this.scene.add(this.sleigh.group);

    // 3. Winter Wonderland Village, Cozy Cabin, Snowman, Ground Deer & Gifts
    this.village = new WinterVillage(this.glowTexture, this.windowTexture, this.candyTexture);
    this.scene.add(this.village.group);

    // 4. Night Sky: Aurora Borealis, Crescent Moon, Dual Snowfall, Meteors & 3D Fireworks
    this.sky = new SkyEffects(this.glowTexture, this.snowflakeTexture, this.starFlareTexture, theme, quality);
    this.scene.add(this.sky.group);

    // 5. Floating 3D Photo Ornaments orbiting the tree
    this.photos = new PhotoOrnamentsSystem();
    this.scene.add(this.photos.group);
  }

  initInteractions() {
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    const canvas = this.renderer.domElement;

    const getInteractiveObjects = () => {
      const list = [];
      if (this.sleigh.group.visible) list.push(this.sleigh.rig);
      if (this.village.villageGroup.visible) list.push(this.village.cabin);
      if (this.village.charactersGroup.visible) list.push(this.village.charactersGroup);
      if (this.photos.group.visible) list.push(this.photos.group);
      return list;
    };

    canvas.addEventListener('pointermove', (e) => {
      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(getInteractiveObjects(), true);
      const hit = hits.find((h) => h.object.userData?.interactiveType);

      if (hit) {
        canvas.style.cursor = 'pointer';
        this.hud.showTooltip(e.clientX, e.clientY, hit.object.userData.interactiveLabel);
      } else {
        canvas.style.cursor = 'grab';
        this.hud.hideTooltip();
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved > 6) return; // Ignore camera orbit drags

      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hits = this.raycaster.intersectObjects(getInteractiveObjects(), true);
      const hit = hits.find((h) => h.object.userData?.interactiveType);
      if (!hit) return;

      const { interactiveType, interactiveIndex, photoId } = hit.object.userData;
      this.handleInteractiveClick(interactiveType, interactiveIndex, photoId);
    });
  }

  handleInteractiveClick(type, index, photoId) {
    if (type === 'sleigh') {
      this.triggerGiftDrop();
      this.hud.showToast('🛷 Ho Ho Ho! 鲁道夫加速领航，圣诞老人空投了一份惊喜礼盒！');
    } else if (type === 'gift') {
      this.village.triggerGiftOpen(index);
      this.audio.playSparkleChime();
      this.hud.openRandomGiftWish();
    } else if (type === 'snowman') {
      this.village.triggerSnowmanBounce();
      this.audio.playSparkleChime();
      this.hud.showToast('⛄ 发光小雪人开心地转了个圈，向你道一声圣诞快乐！');
    } else if (type === 'deer') {
      this.village.triggerDeerHop(index);
      this.audio.playSleighBells();
      this.hud.showToast('🦌 森林小鹿欢快地跃起，铃铛叮当作响！');
    } else if (type === 'cabin') {
      this.village.triggerCabinGlow();
      this.audio.playWishHarp();
      this.sky.launchFirework({ x: -9.6, y: 15, z: -5.6 });
      this.hud.showToast('🏠 童话雪屋壁炉燃起暖光，烟囱升起了许愿星烟！');
    } else if (type === 'photo') {
      this.focusPhotoOrnament(photoId);
    }
  }

  // --- App Actions invoked by HUD ---

  applyTheme(themeId) {
    const theme = THEMES[themeId];
    if (!theme) return;
    this.currentThemeId = themeId;

    this.scene.background.setHex(theme.skyTop);
    this.scene.fog.color.setHex(theme.fogColor);
    this.ambientLight.color.setHex(theme.ambientLight);
    this.rimLight.color.setHex(theme.rimLight);

    this.tree.setTheme(theme);
    this.sky.setTheme(theme);
    this.hud.applyThemeCss(theme);
  }

  setQuality(qualityId) {
    const q = QUALITY_PRESETS[qualityId];
    if (!q) return;
    this.currentQualityId = qualityId;
    this.tree.buildParticles(q);
    this.sky.buildSnowfall(q);
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
    this.controls.autoRotate = this.autoRotate && !this.followSleigh;
    return this.autoRotate;
  }

  replayIntro() {
    this.isNebula = false;
    this.tree.replayIntro();
    this.audio.playWishHarp();
  }

  toggleNebulaMode() {
    this.isNebula = !this.isNebula;
    this.tree.setNebulaMode(this.isNebula);
    this.audio.playSparkleChime();
    return this.isNebula;
  }

  toggleFireworksShow() {
    if (this.sky.fireworksActive || this.countdownTimers.length > 0) {
      // Stop fireworks and clear countdown
      this.countdownTimers.forEach((id) => clearTimeout(id));
      this.countdownTimers = [];
      this.sky.fireworksActive = false;
      this.hud.showToast('🎆 烟花秀已结束');
      return false;
    }

    // Dramatic 3-2-1 3D particle countdown before launching fireworks & custom sky text!
    this.hud.showToast('🎆 圣诞星河烟花倒计时开始！');
    const digits = ['3', '2', '1'];
    digits.forEach((digit, idx) => {
      const tid = setTimeout(() => {
        this.tree.showSkyText(digit, 0.95, 20.5, 0.068);
        this.audio.playSparkleChime();
      }, idx * 1000);
      this.countdownTimers.push(tid);
    });

    const launchId = setTimeout(() => {
      this.countdownTimers = [];
      this.sky.fireworksActive = true;
      this.tree.showSkyText(this.fireworkSkyText, 5.4, 21.0, 0.052);
      // Opening salvo of 3 simultaneous fireworks!
      this.sky.launchFirework({ x: -10, y: 19, z: -10 });
      this.sky.launchFirework({ x: 0, y: 23, z: -12 });
      this.sky.launchFirework({ x: 10, y: 19, z: -10 });
    }, 3050);
    this.countdownTimers.push(launchId);
    return true;
  }

  triggerGiftDrop() {
    this.sleigh.triggerBoostAndDrop();
    this.audio.playSleighBells();
  }

  triggerWishMeteors() {
    this.sky.spawnWishMeteorShower(8);
    this.audio.playWishHarp();
  }

  setCameraPreset(key) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;

    if (preset.followSleigh) {
      this.followSleigh = true;
      this.camTransition = null;
      this.controls.autoRotate = false;
      this.sleigh.group.visible = true;
      return;
    }

    this.followSleigh = false;
    this.controls.autoRotate = this.autoRotate;
    this.camTransition = {
      targetPos: new THREE.Vector3(...preset.pos),
      targetLook: new THREE.Vector3(...preset.target),
    };
  }

  focusPhotoOrnament(photoId) {
    const pose = this.photos.getFocusCameraPose(photoId);
    if (!pose) return;
    this.followSleigh = false;
    this.controls.autoRotate = false;
    this.camTransition = {
      targetPos: pose.camPos,
      targetLook: pose.target,
    };
    this.audio.playSparkleChime();
    this.hud.syncCameraChips('');
  }

  exportGreetingCardPng() {
    // Render crisp current frame & composite elegant greeting title onto exported PNG
    this.composer.render();
    const srcCanvas = this.renderer.domElement;
    const out = document.createElement('canvas');
    out.width = srcCanvas.width;
    out.height = srcCanvas.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(srcCanvas, 0, 0);

    // Paint greeting title & subtle card border
    const title = document.getElementById('greeting')?.textContent?.trim() || 'Merry Christmas';
    ctx.save();
    ctx.font = `400 ${Math.round(out.width * 0.048)}px "Great Vibes", serif`;
    ctx.fillStyle = '#fdf2d6';
    ctx.shadowColor = 'rgba(248, 212, 123, 0.85)';
    ctx.shadowBlur = 24;
    ctx.fillText(title, Math.round(out.width * 0.04), Math.round(out.height * 0.12));

    ctx.font = `500 ${Math.round(out.width * 0.012)}px "Cinzel", serif`;
    ctx.fillStyle = 'rgba(248, 212, 123, 0.75)';
    ctx.textAlign = 'right';
    ctx.fillText('✧ Galaxy Christmas Wonderland ✧', out.width - 36, out.height - 28);
    ctx.restore();

    const link = document.createElement('a');
    link.download = `galaxy-christmas-card-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(w, h);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    this.tree.update(dt, elapsed);
    this.sleigh.update(dt, elapsed, this.camera);
    this.village.update(dt, elapsed, this.camera);
    this.sky.update(dt, elapsed);
    this.photos.update(dt, elapsed);

    // Camera modes: Follow Sleigh or Smooth Preset Transition
    if (this.followSleigh && this.sleigh.group.visible) {
      const { camPos, target } = this.sleigh.getFollowCameraPose();
      this.camera.position.lerp(camPos, Math.min(1, dt * 3.2));
      this.controls.target.lerp(target, Math.min(1, dt * 4.5));
    } else if (this.camTransition) {
      this.camera.position.lerp(this.camTransition.targetPos, Math.min(1, dt * 3.8));
      this.controls.target.lerp(this.camTransition.targetLook, Math.min(1, dt * 3.8));
      if (
        this.camera.position.distanceTo(this.camTransition.targetPos) < 0.08 &&
        this.controls.target.distanceTo(this.camTransition.targetLook) < 0.08
      ) {
        this.camTransition = null;
      }
    }

    this.controls.update();
    this.composer.render();

    // Update live HUD status every ~0.5s
    this.fpsFrames++;
    const now = performance.now();
    if (now - this.fpsLast >= 500) {
      this.fpsValue = Math.round((this.fpsFrames * 1000) / (now - this.fpsLast));
      this.fpsFrames = 0;
      this.fpsLast = now;

      const themeName = THEMES[this.currentThemeId].name;
      const modeLabel = this.followSleigh ? '雪橇视角' : this.isNebula ? '星云形态' : '奇境圣树';
      this.hud.updateStatus(this.tree.totalParticles, themeName, modeLabel, this.fpsValue);
    }
  }
}

new GalaxyChristmasApp();
