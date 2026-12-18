import * as THREE from 'three';

/**
 * Generates a crisp soft-glowing heart sprite texture for romantic floating particles.
 */
function createHeartSpriteTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(size / 2, size / 2 + 8);
  ctx.shadowColor = 'rgba(255, 130, 185, 0.9)';
  ctx.shadowBlur = 18;

  const grad = ctx.createRadialGradient(0, -14, 4, 0, -4, 48);
  grad.addColorStop(0, '#fff7fb');
  grad.addColorStop(0.42, '#ffb4d6');
  grad.addColorStop(0.82, '#ff6da8');
  grad.addColorStop(1, 'rgba(255, 109, 168, 0.25)');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.bezierCurveTo(-48, 2, -52, -38, -22, -40);
  ctx.bezierCurveTo(-6, -42, 0, -24, 0, -18);
  ctx.bezierCurveTo(0, -24, 6, -42, 22, -40);
  ctx.bezierCurveTo(52, -38, 48, 2, 0, 32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a warm translucent paper lantern texture with delicate golden glow.
 */
function createLanternBodyTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#c84b31');
  g.addColorStop(0.38, '#f08a4b');
  g.addColorStop(0.75, '#ffd479');
  g.addColorStop(1, '#fff7d6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle vertical ribs
  ctx.strokeStyle = 'rgba(130, 42, 18, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 16; x < 128; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Romantic 3D Atmosphere System:
 * - Warm glowing floating Wish Sky Lanterns (许愿天灯) drifting upward into the starry night
 * - Spiraling rose-gold glowing heart particles rising gently around the Christmas tree
 * - On-demand Romantic Celebration Surge (releases extra sky lanterns & swirling heart fountain!)
 */
export class RomanticEffects {
  constructor(glowTexture) {
    this.glowTexture = glowTexture;
    this.heartTexture = createHeartSpriteTexture();
    this.lanternTexture = createLanternBodyTexture();

    this.group = new THREE.Group();
    this.group.name = 'RomanticEffects';

    this.lanterns = [];
    this.surgeTimer = 0;

    this.buildSkyLanterns(26);
    this.buildHeartParticles(130);
  }

  buildSkyLanterns(count) {
    const bodyGeo = new THREE.CylinderGeometry(0.32, 0.2, 0.56, 10, 1, true);
    const topGeo = new THREE.CircleGeometry(0.32, 10);
    topGeo.rotateX(-Math.PI / 2);
    const flameGeo = new THREE.SphereGeometry(0.08, 8, 8);

    const bodyMat = new THREE.MeshBasicMaterial({
      map: this.lanternTexture,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const topMat = new THREE.MeshBasicMaterial({
      color: 0xd95d39,
      transparent: true,
      opacity: 0.85,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });

    for (let i = 0; i < count; i++) {
      const lantern = new THREE.Group();

      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.28;
      lantern.add(body);

      const cap = new THREE.Mesh(topGeo, topMat);
      cap.position.y = 0.56;
      lantern.add(cap);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = 0.1;
      lantern.add(flame);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xffc66d,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.y = 0.22;
      halo.scale.set(2.1, 2.1, 1);
      lantern.add(halo);

      const scale = 0.72 + Math.random() * 0.55;
      lantern.scale.setScalar(scale);

      const data = this.createLanternParams(true);
      lantern.position.set(data.x, data.y, data.z);
      lantern.userData = data;
      lantern.userData.halo = halo;

      this.group.add(lantern);
      this.lanterns.push(lantern);
    }
  }

  createLanternParams(initialRandomHeight = false) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 10.5 + Math.random() * 20;
    return {
      baseAngle: angle,
      radius,
      x: Math.cos(angle) * radius,
      y: initialRandomHeight ? 2.5 + Math.random() * 32 : 1.8 + Math.random() * 2.5,
      z: Math.sin(angle) * radius,
      riseSpeed: 0.55 + Math.random() * 0.55,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.45 + Math.random() * 0.65,
      orbitSpeed: (Math.random() < 0.5 ? 1 : -1) * (0.015 + Math.random() * 0.025),
    };
  }

  buildHeartParticles(count) {
    this.heartCount = count;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.heartMeta = [];

    const palette = [0xff8ec4, 0xffb3d9, 0xffd28a, 0xff6b9d, 0xffe6f2];
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 3.2 + Math.random() * 11.5;
      const y = 1.2 + Math.random() * 20;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      tmp.setHex(palette[i % palette.length]);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;

      this.heartMeta.push({
        angle,
        radius,
        y,
        speedY: 0.45 + Math.random() * 0.65,
        orbitSpeed: 0.14 + Math.random() * 0.18,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.92,
      map: this.heartTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.heartPoints = new THREE.Points(geo, mat);
    this.heartPoints.frustumCulled = false;
    this.group.add(this.heartPoints);
  }

  /**
   * Triggers a Romantic Surge: lanterns rise faster & glow warmer, and hearts swirl brightly!
   */
  triggerRomanticSurge() {
    this.surgeTimer = 8.0;
    // Reset a handful of lanterns near the ground so they visibly lift off together!
    for (let i = 0; i < Math.min(10, this.lanterns.length); i++) {
      const d = this.lanterns[i].userData;
      d.y = 1.5 + Math.random() * 4.5;
      d.radius = 8.5 + Math.random() * 10;
    }
  }

  update(dt, elapsed) {
    if (!this.group.visible) return;

    const isSurge = this.surgeTimer > 0;
    if (this.surgeTimer > 0) this.surgeTimer = Math.max(0, this.surgeTimer - dt);
    const speedBoost = isSurge ? 1.85 : 1.0;

    // 1. Drift Wish Sky Lanterns gently upward & softly flickering
    this.lanterns.forEach((lantern) => {
      const d = lantern.userData;
      d.y += d.riseSpeed * speedBoost * dt;
      d.baseAngle += d.orbitSpeed * dt;

      if (d.y > 36) {
        d.y = 1.6 + Math.random() * 2.0;
        d.baseAngle = Math.random() * Math.PI * 2;
      }

      const swayX = Math.sin(elapsed * 0.9 + d.swayPhase) * d.swayAmp;
      const swayZ = Math.cos(elapsed * 0.8 + d.swayPhase) * d.swayAmp;
      lantern.position.set(
        Math.cos(d.baseAngle) * d.radius + swayX,
        d.y,
        Math.sin(d.baseAngle) * d.radius + swayZ
      );
      lantern.rotation.z = Math.sin(elapsed * 1.1 + d.swayPhase) * 0.08;
      lantern.rotation.x = Math.cos(elapsed * 0.95 + d.swayPhase) * 0.06;

      if (d.halo) {
        const flicker = (isSurge ? 2.5 : 2.0) + Math.sin(elapsed * 6.5 + d.swayPhase) * 0.25;
        d.halo.scale.set(flicker, flicker, 1);
      }
    });

    // 2. Spiraling floating heart particles around the tree
    const posAttr = this.heartPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.heartCount; i++) {
      const m = this.heartMeta[i];
      m.y += m.speedY * speedBoost * dt;
      m.angle += m.orbitSpeed * (isSurge ? 1.6 : 1.0) * dt;
      if (m.y > 22.5) {
        m.y = 1.2 + Math.random() * 1.5;
      }
      const r = m.radius + Math.sin(elapsed * 1.2 + m.phase) * 0.6;
      posAttr.setXYZ(i, Math.cos(m.angle) * r, m.y, Math.sin(m.angle) * r);
    }
    posAttr.needsUpdate = true;
    this.heartPoints.material.size = isSurge ? 1.22 : 0.88;
    this.heartPoints.material.opacity = isSurge ? 0.95 : 0.78;
  }
}
