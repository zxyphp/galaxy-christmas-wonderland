import * as THREE from 'three';
import { loadSpriteByBaseName } from './spriteLoader.js';
import { loadOptionalGlb } from './modelLoader.js';
import { attachDeerAnimator, attachSnowmanAnimator } from './characterAnimator.js';

function createSoftShadowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(3, 6, 16, 0.68)');
  g.addColorStop(0.55, 'rgba(4, 8, 20, 0.32)');
  g.addColorStop(1, 'rgba(4, 8, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a stylized Winter Wonderland ground with:
 * - Softly undulating snow hill disc & sparkle edge
 * - Cozy Snow Cabin with glowing windows, wreath, porch light & animated chimney smoke
 * - Interactive Snowman
 * - Ground Reindeer Family (stag, doe, fawn)
 * - Interactive Gift Mountain around tree base
 * - Candy Canes, Vintage Street Lamps, Mini Snowy Pines & North Pole Signpost
 */
export class WinterVillage {
  constructor(glowTexture, windowTexture, candyTexture) {
    this.glowTexture = glowTexture;
    this.windowTexture = windowTexture;
    this.candyTexture = candyTexture;

    this.group = new THREE.Group();
    this.group.name = 'WinterVillage';

    this.villageGroup = new THREE.Group();
    this.charactersGroup = new THREE.Group();
    this.group.add(this.villageGroup);
    this.group.add(this.charactersGroup);

    this.interactiveTimers = {
      snowmanJump: 0,
      deerHop: [0, 0, 0],
      cabinGlowBoost: 0,
    };

    this.gifts = [];
    this.groundDeer = [];
    this.pineTrees = [];
    this.chimneySmoke = null;
    this.snowmanSprite = null;
    this.snowmanAnimator = null;
    this.snowmanLanternHalo = null;
    this.cabinIsSprite = false;
    this.shadowTexture = createSoftShadowTexture();

    this.buildSnowTerrain();
    this.buildCozyCabin();
    this.buildMiniPineForest();
    this.buildCandyCanesAndLamps();
    this.buildNorthPoleSign();

    this.buildGiftMountain();
    this.buildSnowman();
    this.buildGroundDeerFamily();
    this.initHoofSparkles();

    // Automatically upgrade: 1st priority true 3D .glb in public/assets/models/, 2nd priority PNG sprites
    this.tryLoadCustomAssets();
  }

  initHoofSparkles() {
    this.hoofCount = 90;
    this.hoofPos = new Float32Array(this.hoofCount * 3);
    this.hoofLife = new Float32Array(this.hoofCount);
    this.hoofVel = [];
    this.hoofCursor = 0;
    for (let i = 0; i < this.hoofCount; i++) {
      this.hoofPos[i * 3 + 1] = -999;
      this.hoofVel.push(new THREE.Vector3());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.hoofPos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.glowTexture,
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.hoofSparkles = new THREE.Points(geo, mat);
    this.hoofSparkles.frustumCulled = false;
    this.charactersGroup.add(this.hoofSparkles);
  }

  emitHoofSparkle(x, y, z) {
    const idx = this.hoofCursor;
    this.hoofCursor = (this.hoofCursor + 1) % this.hoofCount;
    this.hoofPos[idx * 3] = x + (Math.random() - 0.5) * 0.45;
    this.hoofPos[idx * 3 + 1] = y + 0.12;
    this.hoofPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
    this.hoofLife[idx] = 1.0;
    this.hoofVel[idx].set(
      (Math.random() - 0.5) * 0.6,
      0.5 + Math.random() * 0.7,
      (Math.random() - 0.5) * 0.6
    );
  }

  addContactShadow(parent, radiusX, radiusZ = radiusX) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2),
      new THREE.MeshBasicMaterial({
        map: this.shadowTexture,
        transparent: true,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.06;
    parent.add(mesh);
    return mesh;
  }

  createGroundedSprite(loaded, height, flipX = false) {
    let map = loaded.texture;
    if (flipX) {
      map = loaded.texture.clone();
      map.wrapS = THREE.RepeatWrapping;
      map.repeat.x = -1;
      map.offset.x = 1;
      map.needsUpdate = true;
    }
    const mat = new THREE.SpriteMaterial({
      map,
      transparent: true,
      alphaTest: 0.22,
      depthWrite: true,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.center.set(0.5, Math.min(0.22, loaded.bottomPaddingRatio));
    sprite.scale.set(height * loaded.aspect, height, 1);
    return sprite;
  }

  async tryLoadCustomAssets() {
    // Load true 3D .glb models first so we skip all redundant PNG requests when .glb exists
    const [snowmanGlb, deerGlb, fawnGlb, pine1Glb, cabinGlb] = await Promise.all([
      loadOptionalGlb('snowman', 3.8, { warmGlow: 0.26 }),
      loadOptionalGlb('reindeer-ground', 3.2, { warmGlow: 0.28 }),
      loadOptionalGlb('reindeer-fawn', 2.2, { warmGlow: 0.28 }),
      loadOptionalGlb('pine-tree', 5.8, { warmGlow: 0.16 }),
      loadOptionalGlb('cabin', 5.8, { warmGlow: 0.24 }),
    ]);
    const pine2Glb = null;

    const [snowmanImg, deerImg, fawnImg, pine1Img, pine2Img, cabinImg] = await Promise.all([
      snowmanGlb ? null : loadSpriteByBaseName('snowman'),
      deerGlb ? null : loadSpriteByBaseName('reindeer-ground'),
      fawnGlb ? null : loadSpriteByBaseName('reindeer-fawn'),
      pine1Glb ? null : loadSpriteByBaseName('pine-tree'),
      pine1Glb ? null : loadSpriteByBaseName('pine-tree-2'),
      cabinGlb ? null : loadSpriteByBaseName('cabin', { trimTopRightSmoke: true }),
    ]);

    // 1. Snowman (prefer GLB, fallback to sprite)
    if (snowmanGlb && this.snowman) {
      this.snowman.children.forEach((c) => (c.visible = false));
      snowmanGlb.model.traverse((o) => {
        if (o.isMesh) {
          o.userData.interactiveType = 'snowman';
          o.userData.interactiveLabel = '⛄ 发光小雪人 · 点击让它开心跳跃转圈';
        }
      });
      this.snowman.add(snowmanGlb.model);
      this.snowmanAnimator = attachSnowmanAnimator(snowmanGlb.model);
      this.addContactShadow(this.snowman, 1.45);
      // Warm handheld lantern light next to the snowman so he & the nearby deer glow cozily
      const lanternLight = new THREE.PointLight(0xffd27a, 4.2, 11, 1.4);
      lanternLight.position.set(-1.1, 1.9, 0.8);
      this.snowman.add(lanternLight);
      const lanternHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      lanternHalo.scale.set(1.5, 1.5, 1);
      lanternHalo.position.set(-1.05, 1.75, 0.55);
      this.snowmanLanternHalo = lanternHalo;
      this.snowman.add(lanternHalo);
    } else if (snowmanImg && this.snowman) {
      this.snowman.children.forEach((c) => (c.visible = false));
      const sp = this.createGroundedSprite(snowmanImg, 4.1);
      sp.userData.interactiveType = 'snowman';
      sp.userData.interactiveLabel = '⛄ 发光小雪人 · 点击让它开心跳跃转圈';
      this.snowman.add(sp);
      this.addContactShadow(this.snowman, 1.45);
      this.snowmanSprite = sp;
    }

    // 2. Ground Reindeer Family (prefer GLB, fallback to sprites)
    if (this.groundDeer.length) {
      const heights = [3.6, 3.0, 2.35];
      const flips = [false, true, false];
      const deerLabels = [
        '🦌 守护小鹿 · 点击看它欢快跃起',
        '🦌 温柔鹿妈妈 (致 琼) · 点击触发星光跳跃',
        '🦌 调皮小幼鹿 (致 Amy) · 点击看小宝贝蹦跳',
      ];
      this.groundDeer.forEach((deer, idx) => {
        const chosenGlb = idx === 2 && fawnGlb ? fawnGlb : deerGlb || fawnGlb;
        const chosenImg = idx === 2 && fawnImg ? fawnImg : deerImg || fawnImg;
        const label = deerLabels[idx] || '🦌 雪地小鹿 · 点击看它轻盈跃起';

        if (chosenGlb) {
          deer.children.forEach((c) => (c.visible = false));
          deer.scale.setScalar(idx === 2 ? 0.88 : idx === 1 ? 0.92 : 1.08);
          const clone = chosenGlb.model.clone(true);
          clone.traverse((o) => {
            if (o.isMesh) {
              o.userData.interactiveType = 'deer';
              o.userData.interactiveIndex = idx;
              o.userData.interactiveLabel = label;
            }
          });
          deer.add(clone);
          this.addContactShadow(deer, 1.35);
          deer.userData.hasCustomModel = true;
          deer.userData.animator = attachDeerAnimator(clone, idx * 2.1);
        } else if (chosenImg) {
          deer.children.forEach((c) => (c.visible = false));
          deer.scale.setScalar(1);
          const sp = this.createGroundedSprite(chosenImg, heights[idx] || 3.0, flips[idx]);
          sp.userData.interactiveType = 'deer';
          sp.userData.interactiveIndex = idx;
          sp.userData.interactiveLabel = label;
          deer.add(sp);
          this.addContactShadow(deer, heights[idx] * 0.36);
          deer.userData.customSprite = sp;
        }
      });
    }

    // 3. Outer Snowy Pine Trees (prefer GLB, fallback to sprites)
    if (this.pineTrees.length) {
      this.pineTrees.forEach((pine, idx) => {
        const origScale = pine.userData.origScale || 1;
        const useAlt = idx % 2 === 1;
        const chosenGlb = useAlt && pine2Glb ? pine2Glb : pine1Glb || pine2Glb;
        const chosenImg = useAlt && pine2Img ? pine2Img : pine1Img || pine2Img;

        if (chosenGlb) {
          pine.children.forEach((c) => (c.visible = false));
          // With a single tree model, vary height and facing so the forest reads as natural
          const variety = chosenGlb === pine1Glb && pine1Glb === (pine2Glb || pine1Glb) ? [1, 0.9, 1.06, 0.95][idx % 4] : 1;
          pine.scale.setScalar(origScale * variety);
          const clone = chosenGlb.model.clone(true);
          clone.rotation.y = idx * 1.9;
          pine.add(clone);
          this.addContactShadow(pine, 2.2 * variety);
        } else if (chosenImg) {
          pine.children.forEach((c) => (c.visible = false));
          pine.scale.setScalar(1);
          const sp = this.createGroundedSprite(chosenImg, 6.4 * origScale, idx % 3 === 0);
          pine.add(sp);
          this.addContactShadow(pine, 2.2 * origScale);
        }
      });
    }

    // 4. Cozy Cabin (prefer GLB, fallback to sprite with aligned billowing chimney smoke!)
    if (cabinGlb && this.cabin) {
      this.cabin.children.forEach((c) => {
        if (c !== this.cabinLight) c.visible = false;
      });
      cabinGlb.model.traverse((o) => {
        if (o.isMesh) {
          o.userData.interactiveType = 'cabin';
          o.userData.interactiveLabel = '🏠 童话圣诞木屋 · 点击点亮温暖壁炉星烟';
        }
      });
      this.cabin.add(cabinGlb.model);
      this.addContactShadow(this.cabin, 3.8, 3.2);
      // Re-anchor the chimney smoke to the top of the textured model's chimney
      const size = cabinGlb.model.userData.size;
      this.cabin.updateMatrixWorld(true);
      this.chimneyWorldOrigin
        .set(size.x * 0.24, size.y * 0.84, -size.z * 0.22)
        .add(cabinGlb.model.position)
        .applyMatrix4(this.cabin.matrixWorld);
    } else if (cabinImg && this.cabin) {
      this.cabin.children.forEach((c) => {
        if (c !== this.cabinLight) c.visible = false;
      });
      const sp = this.createGroundedSprite(cabinImg, 7.2);
      sp.userData.interactiveType = 'cabin';
      sp.userData.interactiveLabel = '🏠 童话圣诞木屋 · 点击点亮温暖壁炉星烟';
      this.cabin.add(sp);
      this.addContactShadow(this.cabin, 4.1, 3.0);
      this.cabinIsSprite = true;
    }
  }

  getGroundHeight(x, z) {
    const r = Math.hypot(x, z);
    // Keep center under the tree relatively level, gentle snowy mounds around the rim
    const mound = Math.sin(x * 0.16) * Math.cos(z * 0.15) * 0.55;
    const outerSlope = THREE.MathUtils.smoothstep(r, 7.5, 22) * 0.75;
    const edgeDrop = THREE.MathUtils.smoothstep(r, 20, 29) * -2.2;
    return Math.max(-1.6, mound * THREE.MathUtils.smoothstep(r, 4.5, 11) + outerSlope + edgeDrop);
  }

  buildSnowTerrain() {
    const geo = new THREE.CircleGeometry(28.5, 72, 0, Math.PI * 2);
    geo.rotateX(-Math.PI / 2);

    // Subdivide radial rings via plane-like disc? Better: CylinderGeometry with radial segments for smooth undulations!
    geo.dispose();
    const terrainGeo = new THREE.PlaneGeometry(58, 58, 64, 64);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    const cCenter = new THREE.Color(0x0a1122);
    const cSnow = new THREE.Color(0x30486c);
    const cEdge = new THREE.Color(0x050814);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const y = this.getGroundHeight(x, z) - 0.15;
      pos.setY(i, y);

      if (r < 6.5) {
        // Dark cosmic mirror directly under the particle tree so galaxy disc & colorful gifts pop
        tmp.copy(cCenter).lerp(cSnow, THREE.MathUtils.smoothstep(r, 3.8, 6.5) * 0.82);
      } else if (r < 21.5) {
        tmp.copy(cSnow).lerp(new THREE.Color(0x203556), ((r - 6.5) / 15) * 0.42);
      } else {
        tmp.copy(new THREE.Color(0x203556)).lerp(cEdge, THREE.MathUtils.smoothstep(r, 20.5, 28.5));
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.08,
      transparent: false,
      depthWrite: true,
    });

    this.terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);
  }

  buildCozyCabin() {
    const cabin = new THREE.Group();
    const cx = -9.6;
    const cz = -5.6;
    const cy = this.getGroundHeight(cx, cz);
    cabin.position.set(cx, cy, cz);
    cabin.rotation.y = 0.62;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.85 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452414, roughness: 0.8 });
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xdbe9fa,
      emissive: 0x16243b,
      emissiveIntensity: 0.18,
      roughness: 0.78,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b2531, roughness: 0.65 });
    const windowMat = new THREE.MeshStandardMaterial({
      map: this.windowTexture,
      emissive: 0xffba49,
      emissiveMap: this.windowTexture,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    });

    // Main cabin walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 3.6), woodMat);
    walls.position.y = 1.4;
    cabin.add(walls);

    // Corner log trim beams
    [-2.2, 2.2].forEach((x) => {
      [-1.8, 1.8].forEach((z) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.9, 8), darkWoodMat);
        post.position.set(x, 1.45, z);
        cabin.add(post);
      });
    });

    // Pitched Roof (extruded triangle prism + thick snow blanket)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-2.75, 0);
    roofShape.lineTo(0, 2.15);
    roofShape.lineTo(2.75, 0);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 4.2, bevelEnabled: false });
    roofGeo.center();
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 3.72, 0);
    cabin.add(roof);

    // Thick snowy cap resting atop roof slopes
    const snowLeft = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.28, 4.35), snowMat);
    snowLeft.position.set(-1.32, 3.84, 0);
    snowLeft.rotation.z = 0.66;
    cabin.add(snowLeft);

    const snowRight = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.28, 4.35), snowMat);
    snowRight.position.set(1.32, 3.84, 0);
    snowRight.rotation.z = -0.66;
    cabin.add(snowRight);

    // Front Door + Christmas Wreath
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.75, 0.14), darkWoodMat);
    door.position.set(0, 0.9, 1.82);
    cabin.add(door);

    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.07, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0x2d9c5a, emissive: 0x103d22, roughness: 0.7 })
    );
    wreath.position.set(0, 1.25, 1.92);
    cabin.add(wreath);

    const wreathBow = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0x77111a })
    );
    wreathBow.position.set(0, 1.48, 1.95);
    cabin.add(wreathBow);

    // Glowing Windows (front x2, sides x2)
    [-1.28, 1.28].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), windowMat);
      win.position.set(wx, 1.55, 1.82);
      cabin.add(win);
    });
    [-1, 1].forEach((side) => {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.92), windowMat);
      sw.rotation.y = (side * Math.PI) / 2;
      sw.position.set(side * 2.22, 1.55, 0);
      cabin.add(sw);
    });

    // Warm Porch Light & Interior Radiance
    const porchLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffca57, emissiveIntensity: 3.0 })
    );
    porchLamp.position.set(0, 2.25, 2.02);
    cabin.add(porchLamp);

    this.cabinLight = new THREE.PointLight(0xffb854, 4.2, 16, 1.6);
    this.cabinLight.position.set(0, 2.0, 2.6);
    cabin.add(this.cabinLight);

    // Stone Chimney
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.8, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x6c6564, roughness: 0.9 })
    );
    chimney.position.set(1.25, 4.35, -0.75);
    cabin.add(chimney);

    const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), snowMat);
    chimneySnow.position.set(1.25, 5.26, -0.75);
    cabin.add(chimneySnow);

    // Tag cabin for click interaction
    cabin.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.interactiveType = 'cabin';
        obj.userData.interactiveLabel = '🏠 童话圣诞木屋 · 点击点亮温暖壁炉星烟';
      }
    });

    this.cabin = cabin;
    this.villageGroup.add(cabin);

    // Chimney Rising Billowing Warm Smoke Particles
    const smokeCount = 65;
    const smokePos = new Float32Array(smokeCount * 3);
    const smokeData = [];
    const chimneyWorld = new THREE.Vector3(1.25, 5.45, -0.75);
    cabin.updateMatrixWorld(true);
    chimneyWorld.applyMatrix4(cabin.matrixWorld);
    this.chimneyWorldOrigin = chimneyWorld;

    for (let i = 0; i < smokeCount; i++) {
      const life = Math.random();
      smokeData.push({
        life,
        driftX: 0.25 + (Math.random() - 0.35) * 0.55,
        driftZ: (Math.random() - 0.5) * 0.45,
        speed: 0.85 + Math.random() * 0.65,
      });
      smokePos[i * 3] = chimneyWorld.x;
      smokePos[i * 3 + 1] = chimneyWorld.y + life * 4.8;
      smokePos[i * 3 + 2] = chimneyWorld.z;
    }

    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
    const smokeMat = new THREE.PointsMaterial({
      size: 1.45,
      map: this.glowTexture,
      color: 0xffe8cc,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.chimneySmoke = new THREE.Points(smokeGeo, smokeMat);
    this.chimneySmoke.userData.smokeData = smokeData;
    this.villageGroup.add(this.chimneySmoke);
  }

  buildMiniPineForest() {
    const spots = [
      { x: -16.8, z: -1.5, s: 1.12 },
      { x: -14.8, z: -10.5, s: 1.28 },
      { x: -7.5, z: -15.2, s: 1.15 },
      { x: 6.2, z: -15.4, s: 1.25 },
      { x: 13.8, z: -10.5, s: 1.22 },
      { x: 16.5, z: -2.0, s: 1.1 },
      { x: 15.8, z: 6.8, s: 0.96 },
      { x: -15.5, z: 7.4, s: 0.98 },
    ];

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f2c19, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b5e40, roughness: 0.78 });
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: 0x1a2d44,
      emissiveIntensity: 0.18,
      roughness: 0.72,
    });

    spots.forEach((p) => {
      const pine = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.0, 7), trunkMat);
      trunk.position.y = 0.5;
      pine.add(trunk);

      for (let tier = 0; tier < 3; tier++) {
        const radius = 1.45 - tier * 0.34;
        const height = 1.85 - tier * 0.22;
        const y = 1.45 + tier * 1.1;

        const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 9), leafMat);
        cone.position.y = y;
        pine.add(cone);

        // Snow cap per tier
        const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.72, height * 0.45, 9), snowMat);
        cap.position.y = y + height * 0.3;
        pine.add(cap);
      }

      pine.scale.setScalar(p.s);
      pine.userData.origScale = p.s;
      pine.position.set(p.x, this.getGroundHeight(p.x, p.z) - 0.05, p.z);
      this.villageGroup.add(pine);
      this.pineTrees.push(pine);
    });
  }

  buildCandyCanesAndLamps() {
    // Vintage glowing street lamps casting warm inviting pools of light
    const lampSpots = [
      { x: -5.4, z: 4.8 },
      { x: 7.4, z: 5.2 },
      { x: -3.2, z: -7.5 },
    ];
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d222b, metalness: 0.75, roughness: 0.35 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffcf6e,
      emissiveIntensity: 2.8,
    });

    lampSpots.forEach((pt, idx) => {
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.6, 8), ironMat);
      pole.position.y = 1.8;
      lamp.add(pole);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), ironMat);
      cap.position.y = 3.85;
      lamp.add(cap);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6), bulbMat);
      glass.position.y = 3.56;
      lamp.add(glass);

      if (idx < 2) {
        const light = new THREE.PointLight(0xffcb69, 2.2, 11, 1.7);
        light.position.y = 3.5;
        lamp.add(light);
      }

      lamp.position.set(pt.x, this.getGroundHeight(pt.x, pt.z), pt.z);
      this.villageGroup.add(lamp);
    });

    // Candy Canes lining the snowy path
    const candyMat = new THREE.MeshStandardMaterial({
      map: this.candyTexture,
      roughness: 0.35,
      emissive: 0x2a0808,
      emissiveIntensity: 0.25,
    });
    const candySpots = [
      { x: -4.2, z: 7.2, ry: 0.4 },
      { x: 3.4, z: 7.8, ry: -0.5 },
      { x: -7.2, z: 1.8, ry: 1.1 },
      { x: 8.2, z: -2.8, ry: -1.2 },
    ];

    candySpots.forEach((pt) => {
      const cane = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 10), candyMat);
      stem.position.y = 0.75;
      cane.add(stem);

      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 8, 14, Math.PI), candyMat);
      hook.position.set(0.26, 1.5, 0);
      cane.add(hook);

      cane.position.set(pt.x, this.getGroundHeight(pt.x, pt.z), pt.z);
      cane.rotation.y = pt.ry;
      this.villageGroup.add(cane);
    });
  }

  buildNorthPoleSign() {
    const sign = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 2.4, 8),
      new THREE.MeshStandardMaterial({ map: this.candyTexture, roughness: 0.4 })
    );
    post.position.y = 1.2;
    sign.add(post);

    const boardMat = new THREE.MeshStandardMaterial({ color: 0x7c4526, roughness: 0.75 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.32, 0.08), boardMat);
    b1.position.set(0.32, 2.05, 0);
    b1.rotation.z = 0.08;
    sign.add(b1);

    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.08), boardMat);
    b2.position.set(-0.24, 1.65, 0.04);
    b2.rotation.z = -0.1;
    sign.add(b2);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb703, emissiveIntensity: 0.8 })
    );
    finial.position.y = 2.48;
    sign.add(finial);

    const sx = -2.4;
    const sz = 8.4;
    sign.position.set(sx, this.getGroundHeight(sx, sz), sz);
    sign.rotation.y = 0.35;
    this.villageGroup.add(sign);
  }

  buildGiftMountain() {
    const giftSpecs = [
      { x: 2.3, z: 3.4, size: [1.15, 0.95, 1.15], color: 0xe63946, ribbon: 0xffd166, ry: 0.3 },
      { x: -2.4, z: 3.1, size: [1.0, 1.15, 1.0], color: 0x2a9d6f, ribbon: 0xfff3d4, ry: -0.4 },
      { x: 0.8, z: 4.3, size: [0.88, 0.75, 0.88], color: 0x4ea8de, ribbon: 0xffd166, ry: 0.6 },
      { x: -1.1, z: 4.5, size: [0.76, 0.72, 0.76], color: 0xff92c2, ribbon: 0xfff5dc, ry: -0.2 },
      { x: 3.6, z: 1.6, size: [0.95, 0.85, 0.95], color: 0xf4a261, ribbon: 0xe63946, ry: 0.8 },
      { x: -3.5, z: 1.4, size: [0.9, 0.8, 0.9], color: 0x9b5de5, ribbon: 0xffd166, ry: -0.7 },
      { x: 2.6, z: -2.8, size: [1.05, 0.9, 1.05], color: 0xd92338, ribbon: 0xfff3d4, ry: 0.25 },
      { x: -2.6, z: -2.6, size: [0.92, 0.86, 0.92], color: 0x38b000, ribbon: 0xffd166, ry: -0.55 },
    ];

    giftSpecs.forEach((spec, idx) => {
      const g = new THREE.Group();
      const [w, h, d] = spec.size;

      const boxMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.color,
        emissiveIntensity: 0.24,
        roughness: 0.4,
      });
      const ribMat = new THREE.MeshStandardMaterial({
        color: spec.ribbon,
        emissive: spec.ribbon,
        emissiveIntensity: 0.35,
        metalness: 0.45,
        roughness: 0.25,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
      base.position.y = h / 2;
      g.add(base);

      const lid = new THREE.Group();
      lid.position.y = h;
      const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, 0.16, d * 1.06), boxMat);
      lidMesh.position.y = 0.04;
      lid.add(lidMesh);

      // Ribbons
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h + 0.1, 0.16), ribMat);
      r1.position.y = h / 2;
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, h + 0.1, d * 1.04), ribMat);
      r2.position.y = h / 2;
      g.add(r1, r2);

      // Bow loops on top of lid
      [-1, 1].forEach((side) => {
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.048, 8, 12), ribMat);
        bow.position.set(side * 0.16, 0.2, 0);
        bow.rotation.z = side * 0.45;
        lid.add(bow);
      });
      g.add(lid);

      const y = this.getGroundHeight(spec.x, spec.z);
      g.position.set(spec.x, y, spec.z);
      g.rotation.y = spec.ry;
      g.userData = {
        baseY: y,
        lid,
        bounceTimer: 0,
        giftIndex: idx,
      };

      g.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.interactiveType = 'gift';
          obj.userData.interactiveIndex = idx;
          obj.userData.interactiveLabel = '🎁 圣诞礼盒 · 点击拆开抽取冬日好运签';
        }
      });

      this.charactersGroup.add(g);
      this.gifts.push(g);
    });
  }

  buildSnowman() {
    const snowman = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xe3f0ff,
      emissive: 0x1a2e4a,
      emissiveIntensity: 0.22,
      roughness: 0.7,
    });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x18181f, roughness: 0.4 });
    const scarfMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0x450910,
      roughness: 0.65,
    });

    const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 16), snowMat);
    bottom.position.y = 0.72;
    snowman.add(bottom);

    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), snowMat);
    mid.position.y = 1.75;
    snowman.add(mid);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), snowMat);
    head.position.y = 2.55;
    snowman.add(head);

    // Coal buttons & eyes
    [1.55, 1.82, 2.05].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), coalMat);
      btn.position.set(0, by, 0.56);
      snowman.add(btn);
    });
    [-0.14, 0.14].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), coalMat);
      eye.position.set(ex, 2.64, 0.38);
      snowman.add(eye);
    });

    // Carrot nose
    const carrot = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: 0xff7b29, emissive: 0x5c2300, roughness: 0.5 })
    );
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 2.52, 0.56);
    snowman.add(carrot);

    // Scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.11, 8, 16), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.18;
    snowman.add(scarf);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.08), scarfMat);
    scarfTail.position.set(0.32, 1.86, 0.34);
    scarfTail.rotation.z = -0.25;
    snowman.add(scarfTail);

    // Classic Top Hat with gold band
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 16), coalMat);
    brim.position.y = 2.94;
    snowman.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.62, 16), coalMat);
    crown.position.y = 3.26;
    snowman.add(crown);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.375, 0.375, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0x500a10 })
    );
    band.position.y = 3.04;
    snowman.add(band);

    // Branch arms
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.9 });
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 6), stickMat);
      arm.position.set(side * 0.85, 1.98, 0.1);
      arm.rotation.z = -side * 1.1;
      snowman.add(arm);
    });

    const sx = 5.6;
    const sz = 6.2;
    const sy = this.getGroundHeight(sx, sz);
    snowman.position.set(sx, sy, sz);
    snowman.rotation.y = -0.58;
    snowman.userData.baseY = sy;

    snowman.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.interactiveType = 'snowman';
        obj.userData.interactiveLabel = '⛄ 发光小雪人 · 点击让它开心跳跃转圈';
      }
    });

    this.snowman = snowman;
    this.charactersGroup.add(snowman);
  }

  buildGroundDeerFamily() {
    // 3 gentle deer grazing/watching clearly visible in the right snowy meadow
    const configs = [
      { x: 9.2, z: 2.2, ry: -1.15, scale: 1.15, scarf: 0xe63946, hasAntlers: true },
      { x: 11.8, z: 4.6, ry: -1.65, scale: 0.96, scarf: 0x2a9d6f, hasAntlers: false },
      { x: 8.8, z: 6.4, ry: -0.95, scale: 0.72, scarf: 0xffd166, hasAntlers: false },
    ];

    configs.forEach((cfg, idx) => {
      const deer = new THREE.Group();
      const furMat = new THREE.MeshStandardMaterial({ color: idx === 2 ? 0xb87648 : 0x8f532f, roughness: 0.75 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe3c29d, roughness: 0.8 });
      const antlerMat = new THREE.MeshStandardMaterial({ color: 0xebd4b0, roughness: 0.6 });

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.76, 6, 12), furMat);
      body.rotation.x = Math.PI / 2;
      body.position.y = 0.86;
      deer.add(body);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.56, 10), furMat);
      neck.position.set(0, 1.24, 0.42);
      neck.rotation.x = 0.28;
      deer.add(neck);

      const scarf = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.058, 8, 14),
        new THREE.MeshStandardMaterial({ color: cfg.scarf, emissive: cfg.scarf, emissiveIntensity: 0.2 })
      );
      scarf.rotation.x = Math.PI / 2 - 0.25;
      scarf.position.set(0, 1.1, 0.37);
      deer.add(scarf);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.54, 0.56);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), furMat);
      head.scale.set(0.9, 0.88, 1.25);
      headGroup.add(head);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), bellyMat);
      snout.position.set(0, -0.04, 0.22);
      headGroup.add(snout);

      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 8, 8),
        new THREE.MeshStandardMaterial({
          color: idx === 2 ? 0xff4d5a : 0x261812,
          emissive: idx === 2 ? 0xff2233 : 0x000000,
          emissiveIntensity: idx === 2 ? 1.8 : 0,
        })
      );
      nose.position.set(0, -0.01, 0.33);
      headGroup.add(nose);

      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.19, 7), furMat);
        ear.position.set(side * 0.16, 0.14, -0.04);
        ear.rotation.z = -side * 0.65;
        headGroup.add(ear);

        if (cfg.hasAntlers) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.52, 6), antlerMat);
          ant.position.set(side * 0.12, 0.38, -0.03);
          ant.rotation.z = -side * 0.36;
          headGroup.add(ant);
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.24, 6), antlerMat);
          br.position.set(side * 0.2, 0.44, 0.06);
          br.rotation.z = -side * 0.8;
          br.rotation.x = 0.4;
          headGroup.add(br);
        }
      });

      deer.add(headGroup);

      // 4 legs
      [
        [-0.17, 0.36],
        [0.17, 0.36],
        [-0.17, -0.36],
        [0.17, -0.36],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.72, 7), furMat);
        leg.position.set(lx, 0.36, lz);
        deer.add(leg);
      });

      const y = this.getGroundHeight(cfg.x, cfg.z);
      deer.position.set(cfg.x, y, cfg.z);
      deer.rotation.y = cfg.ry;
      deer.scale.setScalar(cfg.scale);

      // Safe snowy meadow roaming bounds for each deer (keeps clear of tree, gifts, snowman & cabin)
      const zones = [
        { minX: 7.6, maxX: 12.2, minZ: -1.4, maxZ: 3.4 },
        { minX: 10.2, maxX: 13.8, minZ: 2.2, maxZ: 6.8 },
        { minX: 7.4, maxX: 10.8, minZ: 4.4, maxZ: 8.4 },
      ];
      const initialStates = ['walk', 'graze', 'idle_look'];
      const zBounds = zones[idx] || zones[0];

      deer.userData = {
        baseY: y,
        headGroup,
        phase: idx * 2.1,
        isFawn: idx === 2,
        ai: {
          state: initialStates[idx % initialStates.length],
          timer: 2.4 + idx * 1.4,
          targetX: cfg.x + (idx === 0 ? 1.6 : 0),
          targetZ: cfg.z + (idx === 0 ? 1.1 : 0),
          zone: zBounds,
          walkAmt: 0,
          walkPhase: idx * 1.9,
          grazeAmt: 0,
          headTurn: 0,
          targetHeadTurn: (idx % 2 === 0 ? 1 : -1) * 0.38,
          stepSparkleTimer: 0,
        },
      };

      deer.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.interactiveType = 'deer';
          obj.userData.interactiveIndex = idx;
          obj.userData.interactiveLabel = '🦌 雪地小鹿 · 点击看它轻盈跃起';
        }
      });

      this.charactersGroup.add(deer);
      this.groundDeer.push(deer);
    });
  }

  triggerSnowmanBounce() {
    this.interactiveTimers.snowmanJump = 1.6;
  }

  triggerDeerHop(idx = 0) {
    this.interactiveTimers.deerHop[idx] = 1.25;
  }

  triggerGiftOpen(idx = 0) {
    const g = this.gifts[idx];
    if (g) g.userData.bounceTimer = 1.4;
  }

  triggerCabinGlow() {
    this.interactiveTimers.cabinGlowBoost = 2.6;
  }

  update(dt, elapsed, camera = null) {
    // 1. Chimney smoke animation (tracks exact chimney mouth even when cabin is an illustrated sprite!)
    if (this.chimneySmoke && this.villageGroup.visible) {
      let originX = this.chimneyWorldOrigin.x;
      let originY = this.chimneyWorldOrigin.y;
      let originZ = this.chimneyWorldOrigin.z;

      if (this.cabinIsSprite && camera && this.cabin) {
        const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const emitPos = this.cabin.position
          .clone()
          .addScaledVector(camRight, 1.55)
          .add(new THREE.Vector3(0, 5.85, 0));
        originX = emitPos.x;
        originY = emitPos.y;
        originZ = emitPos.z;
      }

      const posAttr = this.chimneySmoke.geometry.getAttribute('position');
      const data = this.chimneySmoke.userData.smokeData;
      const boost = this.interactiveTimers.cabinGlowBoost > 0 ? 2.1 : 1.0;

      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        d.life += dt * 0.34 * d.speed * boost;
        if (d.life >= 1) d.life = 0;
        const h = d.life * 5.6;
        const swirl = Math.sin(elapsed * 1.9 + i * 0.7) * 0.42 * d.life;
        posAttr.setXYZ(
          i,
          originX + d.driftX * h + swirl,
          originY + h,
          originZ + d.driftZ * h
        );
      }
      posAttr.needsUpdate = true;

      if (this.interactiveTimers.cabinGlowBoost > 0) {
        this.interactiveTimers.cabinGlowBoost -= dt;
        this.cabinLight.intensity = 4.2 + Math.sin(elapsed * 12) * 1.8 + 2.8;
      } else {
        this.cabinLight.intensity = 4.0 + Math.sin(elapsed * 3.1) * 0.45;
      }
    }

    // 2. Snowman cheerful living sway, lantern arm bob + click jump/spin
    if (this.snowman && this.charactersGroup.visible) {
      const isJumping = this.interactiveTimers.snowmanJump > 0;
      if (this.snowmanAnimator) {
        this.snowmanAnimator.update(dt, elapsed, isJumping);
      }
      if (this.snowmanLanternHalo) {
        this.snowmanLanternHalo.position.y = 1.75 + Math.sin(elapsed * 3.1) * 0.08;
        const pulse = 1.45 + Math.sin(elapsed * 5.4) * 0.14;
        this.snowmanLanternHalo.scale.set(pulse, pulse, 1);
      }
      if (isJumping) {
        this.interactiveTimers.snowmanJump = Math.max(0, this.interactiveTimers.snowmanJump - dt);
        const t = 1 - this.interactiveTimers.snowmanJump / 1.6;
        const jump = Math.abs(Math.sin(t * Math.PI * 2)) * 1.35;
        this.snowman.position.y = this.snowman.userData.baseY + jump;
        if (this.snowmanSprite) {
          this.snowmanSprite.material.rotation = Math.sin(t * Math.PI * 4) * 0.24;
        } else {
          this.snowman.rotation.y = -0.58 + t * Math.PI * 2;
        }
      } else {
        this.snowman.position.y = this.snowman.userData.baseY;
        if (this.snowmanSprite) {
          this.snowmanSprite.material.rotation = Math.sin(elapsed * 1.7) * 0.04;
        } else if (!this.snowmanAnimator) {
          this.snowman.rotation.z = Math.sin(elapsed * 1.7) * 0.045;
        }
      }
    }

    // 3. Living Ground Deer Family: autonomous walking, snow grazing, head turning & playful fawn hops!
    if (this.charactersGroup.visible) {
      this.groundDeer.forEach((deer, idx) => {
        const ai = deer.userData.ai;
        const head = deer.userData.headGroup;
        if (head && !deer.userData.customSprite && !deer.userData.hasCustomModel) {
          head.rotation.y = Math.sin(elapsed * 0.9 + deer.userData.phase) * 0.35;
          head.rotation.x = Math.sin(elapsed * 0.65 + deer.userData.phase) * 0.14;
        }

        if (ai && deer.userData.hasCustomModel) {
          ai.timer -= dt;

          // State transitions for natural organic behavior
          if (ai.timer <= 0) {
            const r = Math.random();
            if (ai.state === 'walk') {
              ai.state = r < 0.52 ? 'graze' : 'idle_look';
              ai.timer = 3.2 + Math.random() * 3.4;
              ai.targetHeadTurn = (Math.random() - 0.5) * 0.85;
            } else if (ai.state === 'graze') {
              ai.state = r < 0.62 ? 'walk' : 'idle_look';
              ai.timer = ai.state === 'walk' ? 4.5 + Math.random() * 3.5 : 2.6 + Math.random() * 2.4;
              ai.targetHeadTurn = (Math.random() - 0.5) * 0.9;
              if (ai.state === 'walk') {
                ai.targetX = THREE.MathUtils.lerp(ai.zone.minX, ai.zone.maxX, Math.random());
                ai.targetZ = THREE.MathUtils.lerp(ai.zone.minZ, ai.zone.maxZ, Math.random());
              }
            } else {
              // From idle_look: either walk, graze, or (if fawn) do a cute playful hop!
              if (deer.userData.isFawn && r < 0.32 && this.interactiveTimers.deerHop[idx] <= 0) {
                this.interactiveTimers.deerHop[idx] = 1.05;
                ai.timer = 1.8;
              } else if (r < 0.68) {
                ai.state = 'walk';
                ai.timer = 4.2 + Math.random() * 3.5;
                ai.targetX = THREE.MathUtils.lerp(ai.zone.minX, ai.zone.maxX, Math.random());
                ai.targetZ = THREE.MathUtils.lerp(ai.zone.minZ, ai.zone.maxZ, Math.random());
              } else {
                ai.state = 'graze';
                ai.timer = 3.4 + Math.random() * 3.0;
              }
            }
          }

          let targetWalk = 0;
          let targetGraze = 0;

          if (ai.state === 'walk') {
            const dx = ai.targetX - deer.position.x;
            const dz = ai.targetZ - deer.position.z;
            const dist = Math.hypot(dx, dz);

            if (dist < 0.35) {
              ai.state = 'idle_look';
              ai.timer = 2.4 + Math.random() * 2.2;
              ai.targetHeadTurn = (Math.random() - 0.5) * 0.85;
            } else {
              // Smooth shortest-angle yaw toward walking target (+Z is deer nose direction)
              const desiredYaw = Math.atan2(dx, dz);
              let diff = desiredYaw - deer.rotation.y;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              deer.rotation.y += diff * Math.min(1, dt * 2.8);

              const walkSpeed = deer.userData.isFawn ? 1.55 : 1.15;
              const moveFactor = Math.max(0.2, Math.cos(diff));
              deer.position.x += Math.sin(deer.rotation.y) * walkSpeed * moveFactor * dt;
              deer.position.z += Math.cos(deer.rotation.y) * walkSpeed * moveFactor * dt;
              deer.userData.baseY = this.getGroundHeight(deer.position.x, deer.position.z);

              targetWalk = 1.0;
              ai.walkPhase += dt * (deer.userData.isFawn ? 8.2 : 6.2);

              // Emit soft snow hoof sparkles while strolling
              ai.stepSparkleTimer -= dt;
              if (ai.stepSparkleTimer <= 0) {
                ai.stepSparkleTimer = 0.24;
                this.emitHoofSparkle(deer.position.x, deer.userData.baseY, deer.position.z);
              }
            }
            ai.targetHeadTurn = Math.sin(elapsed * 1.4 + idx) * 0.16;
          } else if (ai.state === 'graze') {
            targetGraze = 1.0;
            ai.targetHeadTurn = Math.sin(elapsed * 0.9 + idx) * 0.18;
          } else {
            // Curious look around while standing
            if (Math.sin(elapsed * 0.7 + idx * 2.3) > 0.98) {
              ai.targetHeadTurn = (Math.random() - 0.5) * 0.92;
            }
          }

          ai.walkAmt += (targetWalk - ai.walkAmt) * Math.min(1, dt * 4.2);
          ai.grazeAmt += (targetGraze - ai.grazeAmt) * Math.min(1, dt * 2.4);
          ai.headTurn += (ai.targetHeadTurn - ai.headTurn) * Math.min(1, dt * 2.2);

          if (deer.userData.animator) {
            const u = deer.userData.animator.uniforms;
            u.uAnimTime.value = elapsed + deer.userData.phase;
            u.uWalkAmt.value = ai.walkAmt;
            u.uWalkPhase.value = ai.walkPhase;
            u.uGraze.value = ai.grazeAmt;
            u.uHeadTurn.value = ai.headTurn;
          }
        }

        if (this.interactiveTimers.deerHop[idx] > 0) {
          this.interactiveTimers.deerHop[idx] = Math.max(0, this.interactiveTimers.deerHop[idx] - dt);
          const p = 1 - this.interactiveTimers.deerHop[idx] / 1.25;
          deer.position.y = deer.userData.baseY + Math.sin(Math.min(1, p) * Math.PI) * 1.35;
          if (deer.userData.customSprite) {
            deer.userData.customSprite.material.rotation = Math.sin(p * Math.PI * 2) * 0.14;
          } else {
            deer.rotation.x = -Math.sin(Math.min(1, p) * Math.PI) * 0.24;
          }
          if (Math.random() < 0.35) {
            this.emitHoofSparkle(deer.position.x, deer.userData.baseY, deer.position.z);
          }
        } else {
          deer.position.y = deer.userData.baseY;
          if (deer.userData.customSprite) {
            deer.userData.customSprite.material.rotation = Math.sin(elapsed * 1.2 + deer.userData.phase) * 0.025;
          } else {
            deer.rotation.x = 0;
          }
        }
      });

      // Update hoofprint snow sparkles
      if (this.hoofSparkles) {
        const pAttr = this.hoofSparkles.geometry.getAttribute('position');
        for (let i = 0; i < this.hoofCount; i++) {
          if (this.hoofLife[i] > 0) {
            this.hoofLife[i] -= dt * 1.2;
            if (this.hoofLife[i] <= 0) {
              this.hoofPos[i * 3 + 1] = -999;
            } else {
              this.hoofVel[i].y -= 1.8 * dt;
              this.hoofPos[i * 3] += this.hoofVel[i].x * dt;
              this.hoofPos[i * 3 + 1] = Math.max(0.05, this.hoofPos[i * 3 + 1] + this.hoofVel[i].y * dt);
              this.hoofPos[i * 3 + 2] += this.hoofVel[i].z * dt;
            }
          }
        }
        pAttr.needsUpdate = true;
      }

      // 4. Subtle winter breeze swaying outer snowy pine trees
      if (this.villageGroup.visible) {
        this.pineTrees.forEach((pine, idx) => {
          pine.rotation.z = Math.sin(elapsed * 0.95 + idx * 1.3) * 0.022;
          pine.rotation.x = Math.cos(elapsed * 0.78 + idx * 0.9) * 0.015;
        });
      }

      // 4. Gifts lid pop animation
      this.gifts.forEach((g) => {
        if (g.userData.bounceTimer > 0) {
          g.userData.bounceTimer = Math.max(0, g.userData.bounceTimer - dt);
          const p = 1 - g.userData.bounceTimer / 1.4;
          const lift = Math.sin(p * Math.PI);
          g.userData.lid.position.y = g.children[0].geometry.parameters.height + lift * 0.55;
          g.userData.lid.rotation.z = lift * 0.45;
          g.position.y = g.userData.baseY + lift * 0.25;
        } else {
          g.userData.lid.position.y = g.children[0].geometry.parameters.height;
          g.userData.lid.rotation.z = 0;
          g.position.y = g.userData.baseY;
        }
      });
    }
  }
}
