import * as THREE from 'three';

const TREE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntroProgress;
  uniform float uNebulaMix;
  uniform float uPixelRatio;
  uniform float uSizeScale;

  attribute vec3 aIntroPos;
  attribute vec3 aTreePos;
  attribute vec3 aNebulaPos;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 0 = foliage/ribbon, 1 = ornament/bokeh, 2 = galaxy disc
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  // Smooth cubic ease out
  float easeOutCubic(float t) {
    float f = 1.0 - clamp(t, 0.0, 1.0);
    return 1.0 - f * f * f;
  }

  void main() {
    // Stagger intro rise by height (bottom rises first, top forms last)
    float heightDelay = clamp(aTreePos.y / 17.5, 0.0, 1.0) * 0.45;
    float localIntro = easeOutCubic((uIntroProgress - heightDelay) / (1.0 - heightDelay));

    // Spiral swirl during intro rise
    vec3 introToTree = mix(aIntroPos, aTreePos, localIntro);
    float swirlAngle = (1.0 - localIntro) * 2.8 * (1.0 - clamp(aTreePos.y / 18.0, 0.0, 1.0));
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    introToTree.xz = mat2(cs, -sn, sn, cs) * introToTree.xz;

    // Blend into nebula cloud when uNebulaMix > 0
    vec3 pos = mix(introToTree, aNebulaPos, uNebulaMix);

    // Gentle living drift & shimmer
    if (aKind > 1.5) {
      // Swirling galaxy disc rotation
      float discAngle = uTime * 0.14;
      float dc = cos(discAngle);
      float ds = sin(discAngle);
      pos.xz = mat2(dc, -ds, ds, dc) * pos.xz;
      pos.y += sin(uTime * 1.1 + aPhase) * 0.12;
    } else {
      float breathe = sin(uTime * 1.6 + aPhase + pos.y * 0.35) * 0.06;
      pos.x += breathe * (1.0 + uNebulaMix * 4.5);
      pos.z += cos(uTime * 1.4 + aPhase) * 0.06 * (1.0 + uNebulaMix * 4.5);
      pos.y += sin(uTime * 1.2 + aPhase) * (0.04 + uNebulaMix * 0.25);
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + aKind * 1.5) + aPhase * 6.2831);
    float sizeFactor = aSize * (0.85 + 0.35 * twinkle) * uSizeScale;
    if (aKind > 0.5 && aKind < 1.5) {
      sizeFactor *= 1.35; // Ornaments pop slightly brighter
    }

    gl_PointSize = clamp((sizeFactor * 78.0 * uPixelRatio) / max(-mvPosition.z, 1.0), 1.2, 26.0);

    vColor = aColor * (0.68 + 0.28 * twinkle);
    float baseAlpha = aKind > 1.5 ? 0.44 : (aKind > 0.5 ? 0.82 : 0.36);
    vAlpha = baseAlpha * (0.72 + 0.28 * twinkle);
  }
`;

const TREE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uSprite;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 tex = texture2D(uSprite, gl_PointCoord);
    float alpha = tex.a * vAlpha;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(vColor * tex.rgb, alpha);
  }
`;

export class GalaxyParticleTree {
  constructor(glowTexture, starFlareTexture, theme, quality) {
    this.glowTexture = glowTexture;
    this.starFlareTexture = starFlareTexture;
    this.theme = theme;
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.name = 'GalaxyChristmasTree';

    this.introProgress = 0;
    this.nebulaTarget = 0;
    this.nebulaMix = 0;
    this.totalParticles = 0;

    // 3D Star Topper + 3D Baubles + Base Core Light
    this.buildStarTopper();
    this.build3DOrnaments();
    this.buildBaseGlow();
    this.buildParticles(quality);

    // Floating 3D Sky Text / Countdown Particle Morph Layer
    this.skyTextGroup = new THREE.Group();
    this.group.add(this.skyTextGroup);
    this.skyTextPoints = null;
    this.skyTextTimer = 0;
    this.skyTextDuration = 0;
  }

  buildStarTopper() {
    // 3D extruded 5-pointed star
    const starShape = new THREE.Shape();
    const outerR = 1.08;
    const innerR = 0.44;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / 5 + Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.1,
      bevelSegments: 2,
    });
    extrudeGeo.center();

    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: new THREE.Color(this.theme.starColor),
      emissiveIntensity: 1.8,
      roughness: 0.18,
      metalness: 0.75,
    });

    this.starMesh = new THREE.Mesh(extrudeGeo, this.starMat);
    this.starMesh.position.set(0, 17.55, 0);
    this.group.add(this.starMesh);

    // Radiant starburst flare sprite behind star
    const flareMat = new THREE.SpriteMaterial({
      map: this.starFlareTexture,
      color: this.theme.starColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starFlare = new THREE.Sprite(flareMat);
    this.starFlare.position.set(0, 17.55, 0);
    this.starFlare.scale.set(5.4, 5.4, 1);
    this.group.add(this.starFlare);

    this.topLight = new THREE.PointLight(this.theme.starColor, 2.8, 24, 1.6);
    this.topLight.position.set(0, 17.6, 0);
    this.group.add(this.topLight);
  }

  build3DOrnaments() {
    // 3D glossy festive baubles embedded along the spiral tree silhouette (Style A fusion!)
    this.ornamentsGroup = new THREE.Group();
    const baubleGeo = new THREE.SphereGeometry(0.26, 16, 16);
    const palette = [0xff4d5a, 0xffd166, 0x45e095, 0x76dfff, 0xff9ad5, 0xfff3c4];

    const count = 48;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const y = 1.6 + t * 14.2;
      const coneR = (1 - t) * 5.65 + 0.45;
      const angle = t * Math.PI * 12 + (i % 3) * 0.7;

      const colorHex = palette[i % palette.length];
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.75,
        metalness: 0.65,
        roughness: 0.18,
      });

      const bauble = new THREE.Mesh(baubleGeo, mat);
      const scale = 0.72 + (1 - t) * 0.52;
      bauble.scale.setScalar(scale);
      bauble.position.set(Math.cos(angle) * coneR, y, Math.sin(angle) * coneR);
      bauble.userData = {
        basePos: bauble.position.clone(),
        phase: Math.random() * Math.PI * 2,
      };
      this.ornamentsGroup.add(bauble);
    }
    this.group.add(this.ornamentsGroup);
  }

  buildBaseGlow() {
    const coreMat = new THREE.SpriteMaterial({
      map: this.glowTexture,
      color: this.theme.treeSecondary,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.baseGlow = new THREE.Sprite(coreMat);
    this.baseGlow.position.set(0, 1.4, 0);
    this.baseGlow.scale.set(5.2, 3.6, 1);
    this.group.add(this.baseGlow);

    this.treeInnerLight = new THREE.PointLight(this.theme.treeSecondary, 2.1, 20, 1.7);
    this.treeInnerLight.position.set(0, 6.2, 0);
    this.group.add(this.treeInnerLight);
  }

  buildParticles(quality) {
    if (this.points) {
      this.group.remove(this.points);
      this.points.geometry.dispose();
      this.points.material.dispose();
    }

    this.quality = quality;
    const treeCount = quality.treeParticles;
    const galaxyCount = quality.galaxyParticles;
    const total = treeCount + galaxyCount;
    this.totalParticles = total;

    const positions = new Float32Array(total * 3);
    const introPos = new Float32Array(total * 3);
    const treePos = new Float32Array(total * 3);
    const nebulaPos = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);
    const kinds = new Float32Array(total);
    const colors = new Float32Array(total * 3);

    const cPrimary = new THREE.Color(this.theme.treePrimary);
    const cSecondary = new THREE.Color(this.theme.treeSecondary);
    const cAccent = new THREE.Color(this.theme.treeAccent);
    const cGalaxyA = new THREE.Color(this.theme.galaxyColorA);
    const cGalaxyB = new THREE.Color(this.theme.galaxyColorB);
    const cWhite = new THREE.Color(0xfff9eb);
    const tmpColor = new THREE.Color();

    // 1. Tree Particles (Spiral ribbons + lush conifer silhouette + glowing bokeh ornaments)
    for (let i = 0; i < treeCount; i++) {
      const i3 = i * 3;
      const roll = Math.random();
      let x, y, z, size, kind;

      if (roll < 0.44) {
        // Dense luminous spiral garland ribbons wrapping around the cone
        const ribbonIndex = i % 3;
        const t = Math.pow(Math.random(), 0.92); // 0 bottom -> 1 top
        y = 0.65 + t * 16.4;
        const coneR = (1 - t) * 5.95 + 0.12;
        const turns = 5.6;
        const baseAngle = t * Math.PI * 2 * turns + (ribbonIndex * Math.PI * 2) / 3;
        const spreadR = (Math.random() - 0.5) * (0.85 * (1 - t * 0.65));
        const spreadY = (Math.random() - 0.5) * 0.45;
        const r = Math.max(0.08, coneR + spreadR);
        x = Math.cos(baseAngle) * r;
        z = Math.sin(baseAngle) * r;
        y += spreadY;
        size = 0.24 + Math.random() * 0.42;
        kind = 0;

        // Ribbon glows brighter gold/white along the ridge
        tmpColor.copy(cSecondary).lerp(cWhite, Math.random() * 0.45);
        if (Math.random() < 0.28) tmpColor.lerp(cPrimary, 0.55);
      } else if (roll < 0.9) {
        // Volumetric evergreen boughs with tiered pine layer undulations
        const t = Math.pow(Math.random(), 0.85);
        y = 0.75 + t * 16.3;
        const tierWave = 1.0 + 0.14 * Math.sin(t * Math.PI * 14);
        const maxR = ((1 - t) * 5.75 + 0.1) * tierWave;
        // Concentrate slightly more toward outer needles, with airy interior
        const radialFill = Math.pow(Math.random(), 0.45);
        const r = maxR * radialFill;
        const angle = Math.random() * Math.PI * 2;
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        size = 0.22 + Math.random() * 0.36;
        kind = 0;

        tmpColor.copy(cPrimary).lerp(cSecondary, Math.random() * 0.48);
        if (radialFill > 0.85 && Math.random() < 0.3) {
          tmpColor.lerp(cWhite, 0.4);
        }
      } else {
        // Larger festive bokeh ornament sparks embedded across surface
        const t = Math.pow(Math.random(), 0.9);
        y = 1.0 + t * 15.6;
        const r = ((1 - t) * 5.8 + 0.25) * (0.88 + Math.random() * 0.18);
        const angle = Math.random() * Math.PI * 2;
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        size = 0.55 + Math.random() * 0.75;
        kind = 1;

        const cPick = Math.random();
        if (cPick < 0.42) tmpColor.copy(cSecondary);
        else if (cPick < 0.75) tmpColor.copy(cAccent);
        else tmpColor.copy(cWhite);
      }

      treePos[i3] = x;
      treePos[i3 + 1] = y;
      treePos[i3 + 2] = z;

      // Intro start: compressed into swirling galaxy disc at the base
      const introR = 0.8 + Math.random() * 14.5;
      const introA = Math.random() * Math.PI * 2;
      introPos[i3] = Math.cos(introA) * introR;
      introPos[i3 + 1] = 0.2 + (Math.random() - 0.5) * 0.9;
      introPos[i3 + 2] = Math.sin(introA) * introR;

      // Nebula expanded cloud position
      const nebR = 7 + Math.pow(Math.random(), 0.65) * 24;
      const nebTheta = Math.random() * Math.PI * 2;
      const nebPhi = Math.acos(2 * Math.random() - 1);
      nebulaPos[i3] = nebR * Math.sin(nebPhi) * Math.cos(nebTheta);
      nebulaPos[i3 + 1] = 10.5 + nebR * Math.cos(nebPhi) * 0.62;
      nebulaPos[i3 + 2] = nebR * Math.sin(nebPhi) * Math.sin(nebTheta);

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      sizes[i] = size;
      phases[i] = Math.random();
      kinds[i] = kind;

      colors[i3] = tmpColor.r;
      colors[i3 + 1] = tmpColor.g;
      colors[i3 + 2] = tmpColor.b;
    }

    // 2. Swirling Galaxy Base Ring Particles
    for (let j = 0; j < galaxyCount; j++) {
      const i = treeCount + j;
      const i3 = i * 3;
      const arm = j % 4;
      const dist = 2.4 + Math.pow(Math.random(), 0.72) * 22.0;
      const spin = dist * 0.34;
      const baseAngle = (arm * Math.PI) / 2 + spin + (Math.random() - 0.5) * (1.25 + dist * 0.03);

      const x = Math.cos(baseAngle) * dist;
      const z = Math.sin(baseAngle) * dist;
      const y = 0.25 + Math.exp(-dist * 0.14) * 1.1 + (Math.random() - 0.5) * 0.65;

      treePos[i3] = x;
      treePos[i3 + 1] = y;
      treePos[i3 + 2] = z;

      introPos[i3] = x * 0.85;
      introPos[i3 + 1] = y * 0.4;
      introPos[i3 + 2] = z * 0.85;

      nebulaPos[i3] = x * 1.45;
      nebulaPos[i3 + 1] = 4.0 + (Math.random() - 0.3) * 18.0;
      nebulaPos[i3 + 2] = z * 1.45;

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      sizes[i] = 0.18 + Math.random() * 0.42;
      phases[i] = Math.random();
      kinds[i] = 2;

      const mixT = Math.min(1, dist / 18);
      tmpColor.copy(cGalaxyB).lerp(cGalaxyA, mixT * 0.85 + Math.random() * 0.15);
      if (Math.random() < 0.12) tmpColor.lerp(cWhite, 0.65);

      colors[i3] = tmpColor.r;
      colors[i3 + 1] = tmpColor.g;
      colors[i3 + 2] = tmpColor.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aIntroPos', new THREE.BufferAttribute(introPos, 3));
    geometry.setAttribute('aTreePos', new THREE.BufferAttribute(treePos, 3));
    geometry.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPos, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntroProgress: { value: this.introProgress },
        uNebulaMix: { value: this.nebulaMix },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uSizeScale: { value: 1.0 },
        uSprite: { value: this.glowTexture },
      },
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.group.add(this.points);
  }

  replayIntro() {
    this.introProgress = 0;
    this.nebulaTarget = 0;
  }

  setNebulaMode(enabled) {
    this.nebulaTarget = enabled ? 1 : 0;
  }

  setTheme(theme) {
    this.theme = theme;
    this.starMat.emissive.setHex(theme.starColor);
    this.starFlare.material.color.setHex(theme.starColor);
    this.topLight.color.setHex(theme.starColor);
    this.baseGlow.material.color.setHex(theme.treeSecondary);
    this.treeInnerLight.color.setHex(theme.treeSecondary);

    // Recolor existing particles smoothly without recreating geometry
    const colorAttr = this.points.geometry.getAttribute('aColor');
    const kindAttr = this.points.geometry.getAttribute('aKind');
    const treePosAttr = this.points.geometry.getAttribute('aTreePos');

    const cPrimary = new THREE.Color(theme.treePrimary);
    const cSecondary = new THREE.Color(theme.treeSecondary);
    const cAccent = new THREE.Color(theme.treeAccent);
    const cGalaxyA = new THREE.Color(theme.galaxyColorA);
    const cGalaxyB = new THREE.Color(theme.galaxyColorB);
    const cWhite = new THREE.Color(0xfff9eb);
    const tmp = new THREE.Color();

    for (let i = 0; i < colorAttr.count; i++) {
      const k = kindAttr.getX(i);
      if (k > 1.5) {
        const x = treePosAttr.getX(i);
        const z = treePosAttr.getZ(i);
        const dist = Math.hypot(x, z);
        tmp.copy(cGalaxyB).lerp(cGalaxyA, Math.min(1, dist / 18));
        if (i % 9 === 0) tmp.lerp(cWhite, 0.55);
      } else if (k > 0.5) {
        const mod = i % 3;
        tmp.copy(mod === 0 ? cSecondary : mod === 1 ? cAccent : cWhite);
      } else {
        const ratio = (i * 0.6180339) % 1;
        tmp.copy(cPrimary).lerp(cSecondary, ratio * 0.72);
        if (i % 7 === 0) tmp.lerp(cWhite, 0.35);
      }
      colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    colorAttr.needsUpdate = true;
  }

  /**
   * Displays glowing 3D particle text (countdown digits or custom fireworks text) in the sky!
   */
  showSkyText(text, duration = 4.2, yCenter = 20.5, scale = 0.055) {
    if (this.skyTextPoints) {
      this.skyTextGroup.remove(this.skyTextPoints);
      this.skyTextPoints.geometry.dispose();
      this.skyTextPoints.material.dispose();
      this.skyTextPoints = null;
    }
    if (!text || !text.trim()) return;

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 224;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const fontSize = text.length <= 2 ? 168 : text.length <= 8 ? 112 : 84;
    ctx.font = `700 ${fontSize}px "Noto Serif SC", "PingFang SC", "Cinzel", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pts = [];
    const step = text.length <= 2 ? 4 : 3;
    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        const alpha = imgData[(y * canvas.width + x) * 4 + 3];
        if (alpha > 128) {
          pts.push(
            (x - canvas.width / 2) * scale + (Math.random() - 0.5) * 0.08,
            (canvas.height / 2 - y) * scale + yCenter + (Math.random() - 0.5) * 0.08,
            (Math.random() - 0.5) * 0.55
          );
        }
      }
    }

    if (!pts.length) return;
    const geo = new THREE.BufferGeometry();
    const targetArr = new Float32Array(pts);
    const currentArr = new Float32Array(pts.length);
    const colorsArr = new Float32Array(pts.length);
    const c1 = new THREE.Color(this.theme.starColor);
    const c2 = new THREE.Color(this.theme.accentSecondary || this.theme.treeSecondary);

    for (let i = 0; i < pts.length; i += 3) {
      currentArr[i] = targetArr[i] * 0.15 + (Math.random() - 0.5) * 6;
      currentArr[i + 1] = yCenter - 5 + (Math.random() - 0.5) * 4;
      currentArr[i + 2] = (Math.random() - 0.5) * 6;

      const mix = Math.random();
      const c = c1.clone().lerp(c2, mix * 0.45);
      colorsArr[i] = c.r;
      colorsArr[i + 1] = c.g;
      colorsArr[i + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(currentArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colorsArr, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.skyTextPoints = new THREE.Points(geo, mat);
    this.skyTextPoints.userData = { targetArr, currentArr };
    this.skyTextGroup.add(this.skyTextPoints);
    this.skyTextTimer = 0;
    this.skyTextDuration = duration;
  }

  update(dt, elapsed) {
    // Advance intro rise smoothly over ~3.4 seconds
    if (this.introProgress < 1) {
      this.introProgress = Math.min(1, this.introProgress + dt * 0.34);
    }

    // Smooth nebula morph transition
    this.nebulaMix += (this.nebulaTarget - this.nebulaMix) * Math.min(1, dt * 2.6);

    if (this.material) {
      this.material.uniforms.uTime.value = elapsed;
      this.material.uniforms.uIntroProgress.value = this.introProgress;
      this.material.uniforms.uNebulaMix.value = this.nebulaMix;
      this.material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
    }

    // Star topper animation (scale in after intro reaches 65%, pulse softly)
    const starAppear = THREE.MathUtils.smoothstep(this.introProgress, 0.55, 1.0);
    const pulse = 1 + Math.sin(elapsed * 2.6) * 0.08;
    this.starMesh.scale.setScalar(Math.max(0.001, starAppear * pulse));
    this.starMesh.rotation.y = elapsed * 0.9;
    this.starFlare.scale.setScalar(Math.max(0.001, starAppear * (5.2 + Math.sin(elapsed * 3.1) * 0.45)));
    this.starFlare.material.rotation = elapsed * 0.2;

    // 3D baubles smoothly fade & float outward when in nebula mode
    const ornamentScale = Math.max(0.001, starAppear * (1 - this.nebulaMix * 0.92));
    this.ornamentsGroup.visible = ornamentScale > 0.04;
    if (this.ornamentsGroup.visible) {
      this.ornamentsGroup.children.forEach((b) => {
        const bob = Math.sin(elapsed * 2.1 + b.userData.phase) * 0.06;
        b.position.y = b.userData.basePos.y + bob;
        b.material.emissiveIntensity = 0.65 + 0.35 * Math.sin(elapsed * 2.8 + b.userData.phase);
      });
      this.ornamentsGroup.scale.setScalar(ornamentScale);
    }

    // Update sky text particle morph
    if (this.skyTextPoints) {
      this.skyTextTimer += dt;
      const { targetArr, currentArr } = this.skyTextPoints.userData;
      const posAttr = this.skyTextPoints.geometry.getAttribute('position');
      const fadeStart = this.skyTextDuration - 0.9;

      if (this.skyTextTimer < fadeStart) {
        const lerpSpeed = Math.min(1, dt * 6.0);
        for (let i = 0; i < targetArr.length; i += 3) {
          currentArr[i] += (targetArr[i] - currentArr[i]) * lerpSpeed;
          currentArr[i + 1] += (targetArr[i + 1] + Math.sin(elapsed * 2.5 + i) * 0.05 - currentArr[i + 1]) * lerpSpeed;
          currentArr[i + 2] += (targetArr[i + 2] - currentArr[i + 2]) * lerpSpeed;
        }
        this.skyTextPoints.material.opacity = Math.min(0.95, this.skyTextTimer * 3.0);
      } else {
        // Gently disperse into stardust
        for (let i = 0; i < targetArr.length; i += 3) {
          currentArr[i] += Math.sin(i * 1.3) * dt * 2.2;
          currentArr[i + 1] += dt * 1.4;
          currentArr[i + 2] += Math.cos(i * 1.7) * dt * 2.2;
        }
        const rem = Math.max(0, (this.skyTextDuration - this.skyTextTimer) / 0.9);
        this.skyTextPoints.material.opacity = rem * 0.95;
      }

      posAttr.needsUpdate = true;

      if (this.skyTextTimer >= this.skyTextDuration) {
        this.skyTextGroup.remove(this.skyTextPoints);
        this.skyTextPoints.geometry.dispose();
        this.skyTextPoints.material.dispose();
        this.skyTextPoints = null;
      }
    }
  }
}
