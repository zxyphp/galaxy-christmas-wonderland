import * as THREE from 'three';

const AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z += sin(uv.x * 10.0 + uTime * 0.45) * 3.8 + cos(uv.x * 5.0 - uTime * 0.3) * 2.2;
    pos.y += sin(uv.x * 7.0 + uTime * 0.35) * 1.4;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  float wave(vec2 uv, float freq, float speed, float shift) {
    return 0.5 + 0.5 * sin(uv.x * freq + uTime * speed + shift + sin(uv.x * freq * 0.4 - uTime * 0.25) * 2.0);
  }

  void main() {
    float band1 = wave(vUv, 14.0, 0.55, 0.0);
    float band2 = wave(vUv, 26.0, -0.35, 1.8);
    float streak = pow(band1 * 0.6 + band2 * 0.45, 2.5);

    // Wide smooth vertical & horizontal feathering so no mesh edges ever appear
    float vertMask = smoothstep(0.0, 0.34, vUv.y) * pow(smoothstep(1.0, 0.18, vUv.y), 1.6);
    float edgeMask = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);

    vec3 col = mix(uColorA, uColorB, smoothstep(0.18, 0.68, vUv.y));
    col = mix(col, uColorC, 0.45 * sin(vUv.x * 6.0 + uTime * 0.2) + 0.45);

    float alpha = streak * vertMask * edgeMask * 0.42;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col * 1.1, alpha);
  }
`;

export class SkyEffects {
  constructor(glowTexture, snowflakeTexture, starFlareTexture, theme, quality) {
    this.glowTexture = glowTexture;
    this.snowflakeTexture = snowflakeTexture;
    this.starFlareTexture = starFlareTexture;
    this.theme = theme;
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.name = 'SkyEffects';

    this.auroraGroup = new THREE.Group();
    this.snowGroup = new THREE.Group();
    this.fireworksGroup = new THREE.Group();
    this.meteorsGroup = new THREE.Group();

    this.group.add(this.auroraGroup, this.snowGroup, this.fireworksGroup, this.meteorsGroup);

    this.snowSpeedMult = 1.0;
    this.fireworksActive = false;
    this.fireworkCooldown = 0;
    this.rockets = [];
    this.explosions = [];
    this.meteors = [];
    this.naturalMeteorTimer = 4.0;
    this.onFireworkSound = null;

    this.buildStarfield();
    this.buildAuroraAndMoon();
    this.buildSnowfall(quality);
  }

  buildStarfield() {
    const count = 2200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [0xffffff, 0xfff3d4, 0xd4ecff, 0xffd6ec, 0xffe49e];
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r = 68 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.05 + Math.random() * 0.95); // upper hemisphere
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) - 2;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      tmp.setHex(palette[i % palette.length]);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.95,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.starfield = new THREE.Points(geo, mat);
    this.group.add(this.starfield);
  }

  buildAuroraAndMoon() {
    // 2 layered curved aurora ribbons sweeping across the northern night sky
    this.auroraMaterials = [];
    const configs = [
      { radius: 52, height: 22, y: 24, rotY: Math.PI * 0.95, phase: 0 },
      { radius: 60, height: 18, y: 27, rotY: Math.PI * 1.15, phase: 2.4 },
    ];

    configs.forEach((cfg) => {
      const geo = new THREE.PlaneGeometry(88, cfg.height, 72, 12);
      // Bend plane into an arc around the back horizon
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const angle = (x / 88) * Math.PI * 1.1;
        pos.setX(i, Math.sin(angle) * cfg.radius);
        pos.setZ(i, -Math.cos(angle) * cfg.radius);
      }
      geo.computeVertexNormals();

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: cfg.phase },
          uColorA: { value: new THREE.Vector3(...this.theme.auroraA) },
          uColorB: { value: new THREE.Vector3(...this.theme.auroraB) },
          uColorC: { value: new THREE.Vector3(...this.theme.auroraC) },
        },
        vertexShader: AURORA_VERTEX,
        fragmentShader: AURORA_FRAGMENT,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const ribbon = new THREE.Mesh(geo, mat);
      ribbon.position.y = cfg.y;
      ribbon.rotation.y = cfg.rotY - Math.PI;
      this.auroraGroup.add(ribbon);
      this.auroraMaterials.push(mat);
    });

    // Luminous Crescent Moon (constructed via shape extrude + soft halo sprite)
    const moonGroup = new THREE.Group();
    const crescentShape = new THREE.Shape();
    crescentShape.absarc(0, 0, 2.5, -Math.PI * 0.42, Math.PI * 0.58, false);
    crescentShape.absarc(0.95, 0.35, 2.05, Math.PI * 0.54, -Math.PI * 0.46, true);

    const moonGeo = new THREE.ExtrudeGeometry(crescentShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelSize: 0.1,
      bevelThickness: 0.1,
    });
    moonGeo.center();

    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe49e,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonGroup.add(moonMesh);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.starFlareTexture,
        color: 0xffe7ad,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(10.5, 10.5, 1);
    moonGroup.add(halo);

    moonGroup.position.set(24, 28, -38);
    moonGroup.lookAt(0, 10, 0);
    this.moonGroup = moonGroup;
    this.auroraGroup.add(moonGroup);
  }

  buildSnowfall(quality) {
    while (this.snowGroup.children.length > 0) {
      const child = this.snowGroup.children[0];
      this.snowGroup.remove(child);
      child.geometry.dispose();
      child.material.dispose();
    }

    this.quality = quality;

    // Layer 1: Fine drifting snow dust
    const count1 = quality.snowCount;
    const pos1 = new Float32Array(count1 * 3);
    const vel1 = new Float32Array(count1 * 3);
    for (let i = 0; i < count1; i++) {
      pos1[i * 3] = (Math.random() - 0.5) * 66;
      pos1[i * 3 + 1] = Math.random() * 38;
      pos1[i * 3 + 2] = (Math.random() - 0.5) * 66;
      vel1[i * 3] = (Math.random() - 0.5) * 0.6;
      vel1[i * 3 + 1] = 0.9 + Math.random() * 1.4;
      vel1[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }
    const geo1 = new THREE.BufferGeometry();
    geo1.setAttribute('position', new THREE.BufferAttribute(pos1, 3));
    const mat1 = new THREE.PointsMaterial({
      size: 0.36,
      map: this.glowTexture,
      color: 0xf0f8ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.snowDust = new THREE.Points(geo1, mat1);
    this.snowDust.userData.vel = vel1;
    this.snowGroup.add(this.snowDust);

    // Layer 2: Larger crystalline 6-arm wireframe snowflakes (signature touch from original!)
    const count2 = quality.snowflakeSprites;
    const pos2 = new Float32Array(count2 * 3);
    const vel2 = new Float32Array(count2 * 3);
    for (let i = 0; i < count2; i++) {
      pos2[i * 3] = (Math.random() - 0.5) * 52;
      pos2[i * 3 + 1] = Math.random() * 34;
      pos2[i * 3 + 2] = (Math.random() - 0.5) * 52;
      vel2[i * 3] = (Math.random() - 0.5) * 0.45;
      vel2[i * 3 + 1] = 0.65 + Math.random() * 0.9;
      vel2[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
    }
    const geo2 = new THREE.BufferGeometry();
    geo2.setAttribute('position', new THREE.BufferAttribute(pos2, 3));
    const mat2 = new THREE.PointsMaterial({
      size: 1.45,
      map: this.snowflakeTexture,
      color: 0xdcf4ff,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.snowCrystals = new THREE.Points(geo2, mat2);
    this.snowCrystals.userData.vel = vel2;
    this.snowGroup.add(this.snowCrystals);
  }

  setTheme(theme) {
    this.theme = theme;
    this.auroraMaterials.forEach((mat) => {
      mat.uniforms.uColorA.value.set(...theme.auroraA);
      mat.uniforms.uColorB.value.set(...theme.auroraB);
      mat.uniforms.uColorC.value.set(...theme.auroraC);
    });
  }

  /**
   * Summons a Wish Meteor Shower across the sky!
   */
  spawnWishMeteorShower(count = 7) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => this.spawnMeteor(true), i * 240);
    }
  }

  spawnMeteor(isWish = false) {
    const startX = (Math.random() - 0.3) * 48;
    const startY = 24 + Math.random() * 14;
    const startZ = -18 - Math.random() * 26;

    const dir = new THREE.Vector3(
      -14 - Math.random() * 12,
      -7 - Math.random() * 5,
      (Math.random() - 0.5) * 8
    );

    const trailLen = 22;
    const positions = new Float32Array(trailLen * 3);
    const colors = new Float32Array(trailLen * 3);
    const headCol = new THREE.Color(isWish ? 0xfff2b2 : 0xdbf6ff);
    const tailCol = new THREE.Color(isWish ? this.theme.treeSecondary : 0x5d9bff);

    for (let i = 0; i < trailLen; i++) {
      positions[i * 3] = startX;
      positions[i * 3 + 1] = startY;
      positions[i * 3 + 2] = startZ;
      const c = headCol.clone().lerp(tailCol, i / trailLen);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: isWish ? 1.15 : 0.72,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pts = new THREE.Points(geo, mat);
    this.meteorsGroup.add(pts);
    this.meteors.push({
      pts,
      head: new THREE.Vector3(startX, startY, startZ),
      vel: dir,
      trailLen,
      life: 1.5,
      maxLife: 1.5,
    });
  }

  /**
   * Launches a single 3D firework rocket that rises and bursts into a colorful pattern.
   */
  launchFirework(customPos = null, forcedPattern = null, forcedColor = null) {
    const targetX = customPos ? customPos.x : (Math.random() - 0.5) * 32;
    const targetY = customPos ? customPos.y : 16 + Math.random() * 11;
    const targetZ = customPos ? customPos.z : -6 - Math.random() * 18;

    const startPos = new THREE.Vector3(targetX + (Math.random() - 0.5) * 3, 1.0, targetZ);
    const palette = [0xffd166, 0xff6b8b, 0x64f4ac, 0x76dfff, 0xc77dff, 0xff9f43, 0xfff5c0];
    const colorHex = forcedColor ?? palette[Math.floor(Math.random() * palette.length)];

    const spark = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: colorHex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    spark.scale.set(1.2, 1.2, 1);
    spark.position.copy(startPos);
    this.fireworksGroup.add(spark);

    if (this.onFireworkSound) this.onFireworkSound('lift');

    this.rockets.push({
      sprite: spark,
      pos: startPos,
      targetY,
      speed: 14 + Math.random() * 6,
      colorHex,
      pattern: forcedPattern || (Math.random() < 0.34 ? 'heart' : Math.random() < 0.58 ? 'ring' : 'sphere'),
    });
  }

  explodeFirework(origin, colorHex, pattern) {
    if (this.onFireworkSound) this.onFireworkSound('burst');

    const count = pattern === 'heart' ? 140 : 190;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = [];

    const mainCol = new THREE.Color(colorHex);
    const altCol = new THREE.Color(0xfff6d4);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      let vx, vy, vz;
      if (pattern === 'heart') {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const scale = 0.42 + Math.random() * 0.08;
        vx = hx * scale;
        vy = hy * scale;
        vz = (Math.random() - 0.5) * 1.4;
      } else if (pattern === 'ring') {
        const a = (i / count) * Math.PI * 2;
        const spd = 6.8 + (Math.random() - 0.5) * 1.2;
        vx = Math.cos(a) * spd;
        vy = (Math.random() - 0.5) * 1.5;
        vz = Math.sin(a) * spd;
      } else {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 3.5 + Math.random() * 6.5;
        vx = Math.sin(phi) * Math.cos(theta) * spd;
        vy = Math.cos(phi) * spd;
        vz = Math.sin(phi) * Math.sin(theta) * spd;
      }
      velocities.push(new THREE.Vector3(vx, vy, vz));

      const c = mainCol.clone().lerp(altCol, Math.random() * 0.42);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.72,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pts = new THREE.Points(geo, mat);
    this.fireworksGroup.add(pts);
    this.explosions.push({ pts, velocities, life: 2.0, maxLife: 2.0 });
  }

  update(dt, elapsed) {
    // 1. Aurora shimmer
    if (this.auroraGroup.visible) {
      this.auroraMaterials.forEach((mat, i) => {
        mat.uniforms.uTime.value = elapsed + i * 2.4;
      });
    }

    // 2. Snowfall layers
    if (this.snowGroup.visible) {
      const updateSnowLayer = (pts, swayAmp) => {
        const pos = pts.geometry.getAttribute('position');
        const vel = pts.userData.vel;
        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i) + (vel[i * 3] + Math.sin(elapsed * 0.8 + i) * swayAmp) * dt * this.snowSpeedMult;
          let y = pos.getY(i) - vel[i * 3 + 1] * dt * this.snowSpeedMult;
          let z = pos.getZ(i) + vel[i * 3 + 2] * dt * this.snowSpeedMult;
          if (y < -0.5) {
            y = 35;
            x = (Math.random() - 0.5) * 60;
            z = (Math.random() - 0.5) * 60;
          }
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      };
      updateSnowLayer(this.snowDust, 0.35);
      updateSnowLayer(this.snowCrystals, 0.55);
    }

    // 3. Natural shooting stars
    this.naturalMeteorTimer -= dt;
    if (this.naturalMeteorTimer <= 0) {
      this.naturalMeteorTimer = 6.5 + Math.random() * 8.0;
      this.spawnMeteor(false);
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.life -= dt;
      m.head.addScaledVector(m.vel, dt);
      const posAttr = m.pts.geometry.getAttribute('position');
      for (let k = m.trailLen - 1; k > 0; k--) {
        posAttr.setXYZ(k, posAttr.getX(k - 1), posAttr.getY(k - 1), posAttr.getZ(k - 1));
      }
      posAttr.setXYZ(0, m.head.x, m.head.y, m.head.z);
      posAttr.needsUpdate = true;
      m.pts.material.opacity = Math.max(0, m.life / m.maxLife);

      if (m.life <= 0) {
        this.meteorsGroup.remove(m.pts);
        m.pts.geometry.dispose();
        m.pts.material.dispose();
        this.meteors.splice(i, 1);
      }
    }

    // 4. Fireworks Show
    if (this.fireworksActive) {
      this.fireworkCooldown -= dt;
      if (this.fireworkCooldown <= 0) {
        this.fireworkCooldown = 0.55 + Math.random() * 0.65;
        this.launchFirework();
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.pos.y += r.speed * dt;
      r.sprite.position.copy(r.pos);
      if (r.pos.y >= r.targetY) {
        this.explodeFirework(r.pos, r.colorHex, r.pattern);
        this.fireworksGroup.remove(r.sprite);
        r.sprite.material.dispose();
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i];
      e.life -= dt;
      const posAttr = e.pts.geometry.getAttribute('position');
      const drag = Math.pow(0.45, dt);
      for (let k = 0; k < e.velocities.length; k++) {
        e.velocities[k].multiplyScalar(drag);
        e.velocities[k].y -= 2.8 * dt;
        posAttr.setXYZ(
          k,
          posAttr.getX(k) + e.velocities[k].x * dt,
          posAttr.getY(k) + e.velocities[k].y * dt,
          posAttr.getZ(k) + e.velocities[k].z * dt
        );
      }
      posAttr.needsUpdate = true;
      e.pts.material.opacity = Math.max(0, Math.pow(e.life / e.maxLife, 1.3));

      if (e.life <= 0) {
        this.fireworksGroup.remove(e.pts);
        e.pts.geometry.dispose();
        e.pts.material.dispose();
        this.explosions.splice(i, 1);
      }
    }
  }
}
