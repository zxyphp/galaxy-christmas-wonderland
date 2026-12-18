import * as THREE from 'three';
import { loadSpriteByBaseName } from './spriteLoader.js';
import { loadOptionalGlb } from './modelLoader.js';
import { attachSantaSleighAnimator } from './characterAnimator.js';

/**
 * Builds a charming stylized 3D reindeer with articulated legs, antlers, scarf,
 * and optional glowing Rudolph red nose.
 */
function createReindeer(isRudolph = false) {
  const deer = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({
    color: isRudolph ? 0x9b5a34 : 0x8a4e2c,
    roughness: 0.72,
    metalness: 0.08,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xd9b38c,
    roughness: 0.8,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xe6cda5,
    roughness: 0.6,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x261a14,
    roughness: 0.5,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: isRudolph ? 0xe63946 : 0x2a9d6f,
    emissive: isRudolph ? 0x550c12 : 0x0b3624,
    roughness: 0.65,
  });

  // Torso (capsule-like elongated body along +Z forward)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 6, 12), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.78, 0);
  deer.add(torso);

  // Belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), bellyMat);
  belly.scale.set(0.85, 0.75, 1.3);
  belly.position.set(0, 0.68, 0.02);
  deer.add(belly);

  // Cute fluffy tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bellyMat);
  tail.position.set(0, 0.92, -0.58);
  deer.add(tail);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.48, 10), furMat);
  neck.position.set(0, 1.12, 0.42);
  neck.rotation.x = 0.35;
  deer.add(neck);

  // Festive scarf & golden bell around neck
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2 - 0.3;
  scarf.position.set(0, 1.0, 0.37);
  deer.add(scarf);

  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 0.85,
      metalness: 0.8,
      roughness: 0.2,
    })
  );
  bell.position.set(0, 0.92, 0.54);
  deer.add(bell);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.36, 0.58);
  deer.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), furMat);
  head.scale.set(0.92, 0.9, 1.25);
  headGroup.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), bellyMat);
  snout.scale.set(0.85, 0.75, 1.1);
  snout.position.set(0, -0.04, 0.22);
  headGroup.add(snout);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(side * 0.13, 0.05, 0.12);
    headGroup.add(eye);

    // Ears
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 8), furMat);
    ear.position.set(side * 0.16, 0.15, -0.05);
    ear.rotation.z = -side * 0.65;
    ear.rotation.x = -0.25;
    headGroup.add(ear);

    // Branching Antlers
    const antlerGroup = new THREE.Group();
    antlerGroup.position.set(side * 0.09, 0.16, -0.02);
    antlerGroup.rotation.z = -side * 0.35;
    antlerGroup.rotation.x = -0.18;

    const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.44, 6), antlerMat);
    mainBeam.position.y = 0.2;
    antlerGroup.add(mainBeam);

    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.22, 6), antlerMat);
    tine1.position.set(side * 0.07, 0.24, 0.06);
    tine1.rotation.z = -side * 0.55;
    tine1.rotation.x = 0.45;
    antlerGroup.add(tine1);

    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.2, 6), antlerMat);
    tine2.position.set(-side * 0.05, 0.34, -0.04);
    tine2.rotation.z = side * 0.5;
    antlerGroup.add(tine2);

    headGroup.add(antlerGroup);
  });

  // Nose (Rudolph glows bright ruby red!)
  const noseMat = isRudolph
    ? new THREE.MeshStandardMaterial({
        color: 0xff2a3c,
        emissive: 0xff1e32,
        emissiveIntensity: 3.2,
        roughness: 0.2,
      })
    : new THREE.MeshStandardMaterial({ color: 0x2a1a14, roughness: 0.4 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.065 : 0.045, 10, 10), noseMat);
  nose.position.set(0, -0.01, 0.35);
  headGroup.add(nose);

  if (isRudolph) {
    const noseLight = new THREE.PointLight(0xff3344, 2.2, 6);
    noseLight.position.set(0, -0.01, 0.42);
    headGroup.add(noseLight);
  }

  // 4 Articulated Legs
  const legs = [];
  const legPositions = [
    { x: -0.16, z: 0.34, phase: 0 },
    { x: 0.16, z: 0.34, phase: Math.PI },
    { x: -0.16, z: -0.34, phase: Math.PI },
    { x: 0.16, z: -0.34, phase: 0 },
  ];

  for (const lp of legPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(lp.x, 0.64, lp.z);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.042, 0.56, 8), furMat);
    upper.position.y = -0.26;
    pivot.add(upper);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.1, 8), hoofMat);
    hoof.position.y = -0.56;
    pivot.add(hoof);

    pivot.userData.phase = lp.phase;
    deer.add(pivot);
    legs.push(pivot);
  }

  deer.userData = { legs, headGroup };
  return deer;
}

/**
 * Builds the ornate Vintage Santa Sleigh + Santa Claus waving + Gift Sack + Glowing Lantern.
 */
function createSleighAndSanta() {
  const sleighGroup = new THREE.Group();

  const redPaint = new THREE.MeshStandardMaterial({
    color: 0xc91e34,
    emissive: 0x3b060d,
    roughness: 0.32,
    metalness: 0.25,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0x996b12,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.2,
  });
  const darkWood = new THREE.MeshStandardMaterial({
    color: 0x4b2416,
    roughness: 0.7,
  });

  // Sleigh body base
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 2.25), darkWood);
  floor.position.set(0, 0.55, 0);
  sleighGroup.add(floor);

  // Side walls (curved festive crimson panels)
  [-0.72, 0.72].forEach((x) => {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 2.2), redPaint);
    sidePanel.position.set(x, 0.96, 0);
    sleighGroup.add(sidePanel);

    // Gold upper rail
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.35, 8), goldTrim);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(x, 1.36, 0.05);
    sleighGroup.add(rail);

    // Curved gold runners underneath
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 2.95), goldTrim);
    runner.position.set(x * 0.9, 0.14, 0.18);
    sleighGroup.add(runner);

    // Front curled runner tip
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 14, Math.PI * 1.15), goldTrim);
    curl.rotation.y = Math.PI / 2;
    curl.position.set(x * 0.9, 0.36, 1.62);
    sleighGroup.add(curl);

    // Struts
    [-0.7, 0.65].forEach((z) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 6), goldTrim);
      strut.position.set(x * 0.9, 0.35, z);
      sleighGroup.add(strut);
    });
  });

  // Curved backrest & front dashboard
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.05, 0.16), redPaint);
  backPanel.position.set(0, 1.15, -1.08);
  backPanel.rotation.x = -0.22;
  sleighGroup.add(backPanel);

  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 0.16), redPaint);
  frontPanel.position.set(0, 1.0, 1.08);
  frontPanel.rotation.x = 0.26;
  sleighGroup.add(frontPanel);

  // Front Warm Glowing Lantern
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff6d1,
      emissive: 0xffcf5c,
      emissiveIntensity: 3.0,
    })
  );
  lanternBulb.position.set(0, 1.38, 1.34);
  sleighGroup.add(lanternBulb);

  const lanternLight = new THREE.PointLight(0xffcf6e, 3.6, 14);
  lanternLight.position.set(0, 1.45, 1.45);
  sleighGroup.add(lanternLight);

  // Santa Claus sitting proudly in the sleigh
  const santa = new THREE.Group();
  santa.position.set(0, 0.85, 0.25);

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xd92338,
    emissive: 0x38050b,
    roughness: 0.6,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfefaf2,
    emissive: 0x2b2620,
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd2b3,
    roughness: 0.6,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1e1818, roughness: 0.4 });

  // Plump Santa torso
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), coatMat);
  body.scale.set(1.0, 1.12, 0.92);
  body.position.y = 0.45;
  santa.add(body);

  // Black belt & golden buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.47, 0.13, 14), beltMat);
  belt.position.y = 0.36;
  santa.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), goldTrim);
  buckle.position.set(0, 0.36, 0.45);
  santa.add(buckle);

  // White fur collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 8, 14), whiteTrimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.86;
  santa.add(collar);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), skinMat);
  head.position.y = 1.1;
  santa.add(head);

  // Rosy cheeks & eyes
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xff8a8a, roughness: 0.7 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(side * 0.09, 1.14, 0.23);
    santa.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), cheekMat);
    cheek.position.set(side * 0.14, 1.07, 0.21);
    santa.add(cheek);
  });

  // Big fluffy white beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.42, 12), whiteTrimMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 0.9, 0.19);
  santa.add(beard);

  const mustache = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), whiteTrimMat);
  mustache.scale.set(1.7, 0.65, 0.8);
  mustache.position.set(0, 1.02, 0.26);
  santa.add(mustache);

  // Santa Hat (red cone + white fur brim + pom-pom)
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 8, 16), whiteTrimMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.28;
  santa.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 12), coatMat);
  hatCone.position.set(0, 1.52, -0.05);
  hatCone.rotation.x = -0.25;
  santa.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), whiteTrimMat);
  pom.position.set(0, 1.76, -0.18);
  santa.add(pom);

  // Left arm holding reins
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 8), coatMat);
  leftArm.position.set(-0.44, 0.64, 0.22);
  leftArm.rotation.x = Math.PI / 3;
  santa.add(leftArm);

  // Right arm (animated waving!)
  const waveArmPivot = new THREE.Group();
  waveArmPivot.position.set(0.42, 0.78, 0.04);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 6, 8), coatMat);
  rightArm.position.set(0.14, 0.22, 0);
  rightArm.rotation.z = -0.55;
  waveArmPivot.add(rightArm);
  const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), whiteTrimMat);
  mitten.position.set(0.28, 0.42, 0);
  waveArmPivot.add(mitten);
  santa.add(waveArmPivot);

  sleighGroup.add(santa);

  // Overflowing Velvet Gift Sack & Colorful Mini Presents behind Santa
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x8e1928, roughness: 0.85 })
  );
  sack.scale.set(1.05, 0.95, 0.95);
  sack.position.set(0, 1.15, -0.58);
  sleighGroup.add(sack);

  const giftColors = [0xffd166, 0x38d399, 0x64b5f6, 0xff7eb6];
  giftColors.forEach((col, idx) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      })
    );
    box.position.set((idx - 1.5) * 0.26, 1.56 + (idx % 2) * 0.14, -0.52 + (idx % 2) * 0.16);
    box.rotation.set(0.2 * idx, 0.5 * idx, 0.15);
    sleighGroup.add(box);
  });

  sleighGroup.userData.waveArmPivot = waveArmPivot;
  return sleighGroup;
}

export class SantaSleighSystem {
  constructor(glowTexture) {
    this.glowTexture = glowTexture;
    this.group = new THREE.Group();
    this.group.name = 'SantaSleighSystem';

    // Assembly that moves along the flight path
    this.rig = new THREE.Group();
    this.rig.scale.setScalar(1.12);
    this.group.add(this.rig);

    // Warm festive lighting rig carried by Santa's sleigh + Rudolph's glowing red nose beacon!
    const santaKeyLight = new THREE.PointLight(0xffe0aa, 9.0, 22, 1.25);
    santaKeyLight.position.set(0, 3.8, 0.8);
    this.rig.add(santaKeyLight);

    // Dual warm side lanterns so BOTH sides of Santa & the reindeer glow warmly from any orbit angle
    [-2.4, 2.4].forEach((sideX) => {
      const sideLight = new THREE.PointLight(0xffd38c, 6.2, 16, 1.35);
      sideLight.position.set(sideX, 2.2, 1.2);
      this.rig.add(sideLight);
    });

    // Visible glowing golden sleigh lantern mounted on the bow of the sleigh
    const sleighLanternGroup = new THREE.Group();
    sleighLanternGroup.position.set(0, 1.55, 0.15);
    const lanternOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff6d2 })
    );
    sleighLanternGroup.add(lanternOrb);
    const lanternHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xffd272,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    lanternHalo.scale.set(2.3, 2.3, 1);
    sleighLanternGroup.add(lanternHalo);
    this.sleighLanternGroup = sleighLanternGroup;
    this.rig.add(sleighLanternGroup);

    // Lead reindeer (Rudolph) glowing ruby nose beacon + warm forward headlight!
    const rudolphBeaconGroup = new THREE.Group();
    rudolphBeaconGroup.position.set(0, 1.9, 5.4);
    const rudolphHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xff3b4d,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    rudolphHalo.scale.set(1.85, 1.85, 1);
    rudolphBeaconGroup.add(rudolphHalo);
    const rudolphLight = new THREE.PointLight(0xff5263, 4.8, 12, 1.35);
    rudolphBeaconGroup.add(rudolphLight);
    const reindeerWarmFill = new THREE.PointLight(0xffe0ad, 5.5, 14, 1.35);
    reindeerWarmFill.position.set(0, 1.4, -1.2);
    rudolphBeaconGroup.add(reindeerWarmFill);
    this.rudolphBeaconGroup = rudolphBeaconGroup;
    this.rig.add(rudolphBeaconGroup);

    this.sleigh = createSleighAndSanta();
    this.rig.add(this.sleigh);

    // 4 Reindeer in 2x2 formation ahead of the sleigh (front-right is Rudolph!)
    this.reindeer = [];
    const formation = [
      { x: -0.72, z: 3.2, isRudolph: false },
      { x: 0.72, z: 3.2, isRudolph: false },
      { x: -0.72, z: 5.3, isRudolph: false },
      { x: 0.72, z: 5.3, isRudolph: true },
    ];

    formation.forEach((slot, idx) => {
      const deer = createReindeer(slot.isRudolph);
      deer.position.set(slot.x, 0.08, slot.z);
      deer.userData.slotIdx = idx;
      this.rig.add(deer);
      this.reindeer.push(deer);
    });

    // Golden glowing reins connecting sleigh to the reindeer team
    const reinMat = new THREE.LineBasicMaterial({
      color: 0xffe08a,
      transparent: true,
      opacity: 0.75,
    });
    [-0.72, 0.72].forEach((x) => {
      const pts = [
        new THREE.Vector3(x * 0.55, 1.32, 1.08),
        new THREE.Vector3(x, 1.05, 3.2),
        new THREE.Vector3(x, 1.08, 5.3),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      this.rig.add(new THREE.Line(geo, reinMat));
    });

    // Tag all meshes for click interaction
    this.rig.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.interactiveType = 'sleigh';
        obj.userData.interactiveLabel = '🛷 圣诞老人雪橇 · 点击加速并空投礼盒';
      }
    });

    // Flight state
    this.angle = 0.5;
    this.speedMultiplier = 1.0;
    this.boostTimer = 0;
    this.autoDropTimer = 7.5;

    // Golden Stardust Trail Particles behind sleigh
    this.initStardustTrail();

    // Falling Parachute Gifts & Landing Sparkles
    this.droppedGifts = [];
    this.landingBursts = [];

    // Automatically upgrade: 1st priority true 3D .glb model, 2nd priority camera-facing auto-flipping PNG sprite
    this.customSprite = null;
    this.customGlb = null;
    this.sleighRearZ = -1.6;
    this.spriteFacingRight = true;
    this.prevWorldPos = new THREE.Vector3();
    this.flightVelocity = new THREE.Vector3(1, 0, 0);
    this.tryLoadCustomAssets();
  }

  async tryLoadCustomAssets() {
    // 1. Prefer true 3D GLB model if user placed public/assets/models/santa-sleigh.glb
    // The illustration is a side view: the reindeer team sits on the model's +X axis.
    // Turn that axis onto the rig's forward (+Z) so the team leads the flight, and the
    // trailing follow-camera looks at the richly painted side of the sleigh.
    const glb = await loadOptionalGlb('santa-sleigh', 3.4, { warmGlow: 0.42 });
    if (glb) {
      this.hideFallbackMeshes();
      glb.model.rotation.y = -Math.PI / 2;
      const halfLength = (glb.model.userData.size?.x ?? 9.8) / 2;
      this.sleighRearZ = 1.6 - halfLength;
      glb.model.position.set(0, 0.2, 1.6);
      // Align sleigh bow lantern & Rudolph nose beacon directly onto the 3D GLB silhouette
      if (this.sleighLanternGroup) {
        this.sleighLanternGroup.position.set(0, 1.45, 1.6 - halfLength * 0.22);
      }
      if (this.rudolphBeaconGroup) {
        this.rudolphBeaconGroup.position.set(0, 2.1, 1.6 + halfLength * 0.92);
      }
      glb.model.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.interactiveType = 'sleigh';
          obj.userData.interactiveLabel = '🛷 圣诞老人雪橇 · 点击加速并空投礼盒';
        }
      });
      this.customGlb = glb.model;
      this.sleighAnimator = attachSantaSleighAnimator(glb.model);
      this.rig.add(glb.model);
      return;
    }

    // 2. Otherwise load illustrated PNG as a camera-facing sprite that auto-flips with flight direction
    // (never turns paper-thin edge-on from any angle!)
    const loaded = await loadSpriteByBaseName('santa-sleigh');
    if (!loaded) return;

    this.hideFallbackMeshes();
    loaded.texture.wrapS = THREE.RepeatWrapping;

    const height = 5.4;
    const width = height * loaded.aspect;
    const mat = new THREE.SpriteMaterial({
      map: loaded.texture,
      transparent: true,
      alphaTest: 0.15,
      depthWrite: true,
    });

    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(width, height, 1);
    sprite.position.set(0, 1.5, 1.0);
    sprite.userData.interactiveType = 'sleigh';
    sprite.userData.interactiveLabel = '🛷 圣诞老人雪橇 · 点击加速并空投礼盒';

    this.customSprite = sprite;
    this.rig.add(sprite);
  }

  hideFallbackMeshes() {
    this.sleigh.visible = false;
    this.reindeer.forEach((d) => (d.visible = false));
    this.rig.children.forEach((child) => {
      if (child.isLine) child.visible = false;
    });
  }

  initStardustTrail() {
    this.trailCount = 280;
    this.trailPositions = new Float32Array(this.trailCount * 3);
    this.trailColors = new Float32Array(this.trailCount * 3);
    this.trailLifes = new Float32Array(this.trailCount);
    this.trailVelocities = [];
    this.trailCursor = 0;

    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i * 3 + 1] = -999;
      this.trailLifes[i] = 0;
      this.trailVelocities.push(new THREE.Vector3());
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.trailColors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.56,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.trailPoints = new THREE.Points(geo, mat);
    this.trailPoints.frustumCulled = false;
    this.group.add(this.trailPoints);
  }

  emitTrailParticle(worldPos, isBoost) {
    const idx = this.trailCursor;
    this.trailCursor = (this.trailCursor + 1) % this.trailCount;

    this.trailPositions[idx * 3] = worldPos.x + (Math.random() - 0.5) * 1.1;
    this.trailPositions[idx * 3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.55;
    this.trailPositions[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 1.1;
    this.trailLifes[idx] = 1.0;

    this.trailVelocities[idx].set(
      (Math.random() - 0.5) * 0.65,
      -0.35 - Math.random() * 0.45,
      (Math.random() - 0.5) * 0.65
    );

    const c = isBoost
      ? new THREE.Color().setHSL(0.08 + Math.random() * 0.14, 1.0, 0.7)
      : new THREE.Color().setHSL(0.11 + Math.random() * 0.05, 0.95, 0.76);
    this.trailColors[idx * 3] = c.r;
    this.trailColors[idx * 3 + 1] = c.g;
    this.trailColors[idx * 3 + 2] = c.b;
  }

  /**
   * Triggers a speed boost and drops a glowing parachute gift!
   */
  triggerBoostAndDrop() {
    this.boostTimer = 3.2;
    this.dropGift();
  }

  /**
   * Drops a charming glowing gift suspended under a festive parachute.
   */
  dropGift() {
    const giftGroup = new THREE.Group();
    const palette = [0xff4d5a, 0xffd166, 0x38d399, 0x76dfff, 0xff8ad4];
    const boxColor = palette[Math.floor(Math.random() * palette.length)];

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.68),
      new THREE.MeshStandardMaterial({
        color: boxColor,
        emissive: boxColor,
        emissiveIntensity: 0.65,
        roughness: 0.35,
      })
    );
    giftGroup.add(box);

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffd166,
      emissiveIntensity: 0.5,
    });
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.14), ribbonMat);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.72), ribbonMat);
    giftGroup.add(rib1, rib2);

    // Parachute canopy above the gift
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({
        color: 0xfff3d4,
        emissive: 0xf8d47b,
        emissiveIntensity: 0.4,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    canopy.position.y = 1.25;
    giftGroup.add(canopy);

    // Parachute strings
    const strMat = new THREE.LineBasicMaterial({ color: 0xffe599, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.35, 0),
        new THREE.Vector3(Math.cos(a) * 0.62, 1.28, Math.sin(a) * 0.62),
      ]);
      giftGroup.add(new THREE.Line(g, strMat));
    }

    const startPos = new THREE.Vector3();
    this.rig.getWorldPosition(startPos);
    giftGroup.position.copy(startPos).add(new THREE.Vector3(0, -0.5, 0));

    this.group.add(giftGroup);
    this.droppedGifts.push({
      mesh: giftGroup,
      vy: -2.4,
      swayPhase: Math.random() * Math.PI * 2,
      color: boxColor,
    });
  }

  spawnLandingBurst(pos, colorHex) {
    const count = 42;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y + 0.3;
      positions[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 3.8;
      velocities.push(new THREE.Vector3(Math.cos(a) * spd, 2.5 + Math.random() * 4.0, Math.sin(a) * spd));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.65,
      map: this.glowTexture,
      color: colorHex,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    this.group.add(pts);
    this.landingBursts.push({ pts, velocities, life: 1.0 });
  }

  getFollowCameraPose() {
    // Returns ideal third-person camera position and look-at target trailing Santa's sleigh
    const rigPos = new THREE.Vector3();
    this.rig.getWorldPosition(rigPos);

    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rig.quaternion).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.rig.quaternion).normalize();

    // Side-tracking shot: far enough back and out to the side that the whole painted
    // sleigh + reindeer team is in frame, like the classic illustration.
    const camPos = rigPos
      .clone()
      .addScaledVector(forward, -5.2)
      .addScaledVector(right, 8.8)
      .add(new THREE.Vector3(0, 2.9, 0));
    const target = rigPos.clone().addScaledVector(forward, 1.3).add(new THREE.Vector3(0, 0.9, 0));

    return { camPos, target };
  }

  update(dt, elapsed, camera = null) {
    if (!this.group.visible) return;

    const isBoost = this.boostTimer > 0;
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    const speed = 0.27 * this.speedMultiplier * (isBoost ? 2.15 : 1.0);
    this.angle += dt * speed;

    // Graceful oval ascending/descending flight path circling the Christmas tree
    const radiusX = 12.6 + Math.sin(this.angle * 0.7) * 2.2;
    const radiusZ = 12.6 + Math.cos(this.angle * 0.5) * 1.8;
    const nextAngle = this.angle + 0.05;

    const x = Math.cos(this.angle) * radiusX;
    const z = Math.sin(this.angle) * radiusZ;
    const y = 11.4 + Math.sin(this.angle * 2.0) * 2.6;

    const nx = Math.cos(nextAngle) * (12.6 + Math.sin(nextAngle * 0.7) * 2.2);
    const nz = Math.sin(nextAngle) * (12.6 + Math.cos(nextAngle * 0.5) * 1.8);
    const ny = 11.4 + Math.sin(nextAngle * 2.0) * 2.6;

    this.flightVelocity.set(nx - x, ny - y, nz - z).normalize();

    this.rig.position.set(x, y, z);
    this.rig.lookAt(nx, ny, nz);
    // Subtle banking roll into turns
    this.rig.rotateZ(-0.14);

    // Animate custom sprite (camera-facing + auto-flip to match screen travel direction!)
    const gallopRate = isBoost ? 14 : 9.2;
    if (this.customSprite) {
      this.customSprite.position.y = 1.5 + Math.sin(elapsed * (isBoost ? 7.5 : 4.2)) * 0.26;
      const tilt = Math.sin(elapsed * (isBoost ? 7.5 : 4.2)) * 0.055;

      if (camera) {
        const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const screenDot = this.flightVelocity.dot(camRight);
        // Hysteresis prevents jitter when crossing dead center
        if (screenDot > 0.08) this.spriteFacingRight = true;
        else if (screenDot < -0.08) this.spriteFacingRight = false;

        const tex = this.customSprite.material.map;
        if (this.spriteFacingRight) {
          tex.repeat.x = 1;
          tex.offset.x = 0;
          this.customSprite.material.rotation = tilt + this.flightVelocity.y * 0.18;
        } else {
          tex.repeat.x = -1;
          tex.offset.x = 1;
          this.customSprite.material.rotation = -tilt - this.flightVelocity.y * 0.18;
        }
      }
    } else if (this.customGlb) {
      // Real-time GPU gallop wave on the 3 reindeer + cheerful Santa rocking + dynamic climb/dive pitch!
      if (this.sleighAnimator) {
        this.sleighAnimator.update(dt, elapsed, isBoost);
      }
      const bob = Math.sin(elapsed * (isBoost ? 7.5 : 4.2));
      this.customGlb.position.y = 0.2 + bob * 0.28;
      this.customGlb.rotation.x = bob * 0.045 - this.flightVelocity.y * 0.35;

      // Subtle warm flicker on sleigh bow lantern & pulsing Rudolph nose beacon
      if (this.sleighLanternGroup) {
        const s = 1.0 + Math.sin(elapsed * 8.5) * 0.08;
        this.sleighLanternGroup.scale.setScalar(s);
      }
      if (this.rudolphBeaconGroup) {
        const rs = 1.0 + Math.sin(elapsed * 5.2) * 0.14;
        this.rudolphBeaconGroup.scale.setScalar(rs);
      }
    } else {
      this.reindeer.forEach((deer, idx) => {
        const { legs, headGroup } = deer.userData;
        const offset = idx * 0.7;
        deer.position.y = 0.08 + Math.sin(elapsed * gallopRate + offset) * 0.16;
        legs.forEach((leg) => {
          leg.rotation.x = Math.sin(elapsed * gallopRate + leg.userData.phase + offset) * 0.62;
        });
        headGroup.rotation.x = Math.sin(elapsed * gallopRate * 0.5 + offset) * 0.1;
      });

      // Santa cheerful waving arm
      const wavePivot = this.sleigh.userData.waveArmPivot;
      if (wavePivot) {
        wavePivot.rotation.z = Math.sin(elapsed * (isBoost ? 9 : 4.5)) * 0.38;
      }
    }

    // Emit stardust cleanly behind the sleigh
    let tailWorld;
    if (this.customSprite && camera) {
      const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const rearDir = this.spriteFacingRight ? -1 : 1;
      tailWorld = this.rig.position
        .clone()
        .add(new THREE.Vector3(0, 1.15, 0))
        .addScaledVector(camRight, rearDir * 3.8);
    } else {
      tailWorld = new THREE.Vector3(0, 0.9, this.sleighRearZ).applyMatrix4(this.rig.matrixWorld);
    }
    const emitCount = isBoost ? 5 : 2;
    for (let i = 0; i < emitCount; i++) {
      this.emitTrailParticle(tailWorld, isBoost);
    }

    // Update stardust trail particles
    const posAttr = this.trailPoints.geometry.getAttribute('position');
    const colAttr = this.trailPoints.geometry.getAttribute('color');
    for (let i = 0; i < this.trailCount; i++) {
      if (this.trailLifes[i] > 0) {
        this.trailLifes[i] -= dt * 0.58;
        if (this.trailLifes[i] <= 0) {
          this.trailPositions[i * 3 + 1] = -999;
        } else {
          this.trailPositions[i * 3] += this.trailVelocities[i].x * dt;
          this.trailPositions[i * 3 + 1] += this.trailVelocities[i].y * dt;
          this.trailPositions[i * 3 + 2] += this.trailVelocities[i].z * dt;
          const fade = Math.max(0.05, this.trailLifes[i]);
          this.trailColors[i * 3] *= 0.992;
          this.trailColors[i * 3 + 1] *= 0.988;
          this.trailColors[i * 3 + 2] *= 0.985 + 0.01 * fade;
        }
      }
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    // Periodic automatic gift drop
    this.autoDropTimer -= dt;
    if (this.autoDropTimer <= 0) {
      this.autoDropTimer = 11 + Math.random() * 6;
      if (this.droppedGifts.length < 4) {
        this.dropGift();
      }
    }

    // Update falling parachute gifts
    for (let i = this.droppedGifts.length - 1; i >= 0; i--) {
      const g = this.droppedGifts[i];
      g.mesh.position.y += g.vy * dt;
      g.mesh.position.x += Math.sin(elapsed * 2.6 + g.swayPhase) * dt * 0.85;
      g.mesh.rotation.z = Math.sin(elapsed * 2.6 + g.swayPhase) * 0.18;
      g.mesh.rotation.y += dt * 0.9;

      if (g.mesh.position.y <= 0.55) {
        this.spawnLandingBurst(g.mesh.position, g.color);
        this.group.remove(g.mesh);
        this.droppedGifts.splice(i, 1);
      }
    }

    // Update landing bursts
    for (let i = this.landingBursts.length - 1; i >= 0; i--) {
      const b = this.landingBursts[i];
      b.life -= dt * 0.95;
      const pAttr = b.pts.geometry.getAttribute('position');
      for (let k = 0; k < b.velocities.length; k++) {
        b.velocities[k].y -= 6.5 * dt;
        pAttr.setXYZ(
          k,
          pAttr.getX(k) + b.velocities[k].x * dt,
          Math.max(0.1, pAttr.getY(k) + b.velocities[k].y * dt),
          pAttr.getZ(k) + b.velocities[k].z * dt
        );
      }
      pAttr.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, b.life);

      if (b.life <= 0) {
        this.group.remove(b.pts);
        b.pts.geometry.dispose();
        b.pts.material.dispose();
        this.landingBursts.splice(i, 1);
      }
    }
  }
}
