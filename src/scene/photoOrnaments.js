import * as THREE from 'three';

/**
 * Floating 3D glowing Polaroid-style Photo Ornaments spiraling gracefully around the Christmas tree.
 * Supports up to 25 custom user-uploaded images or built-in holiday illustrations.
 */
export class PhotoOrnamentsSystem {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'PhotoOrnaments';
    this.items = []; // { id, name, dataUrl, mesh, orbitRadius, orbitHeight, orbitAngle, phase }
    this.loader = new THREE.TextureLoader();
    this.nextId = 1;
  }

  addPhoto(dataUrl, name = '圣诞记忆') {
    if (this.items.length >= 25) return null;

    const id = this.nextId++;
    const texture = this.loader.load(dataUrl);
    texture.colorSpace = THREE.SRGBColorSpace;

    const frameGroup = new THREE.Group();

    // Glowing golden backing border
    const borderMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a3,
      emissive: 0xd9a441,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.25,
    });
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.78, 0.08), borderMat);
    frameGroup.add(border);

    // Front & back photo plane so it looks great from 360 degrees
    const photoMat = new THREE.MeshStandardMaterial({
      map: texture,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.62), photoMat);
    front.position.z = 0.046;
    frameGroup.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.62), photoMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.046;
    frameGroup.add(back);

    // Golden hanging ring at top
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 14), borderMat);
    ring.position.y = 0.98;
    frameGroup.add(ring);

    const item = {
      id,
      name,
      dataUrl,
      mesh: frameGroup,
      texture,
      orbitRadius: 6.5,
      orbitHeight: 6.0,
      orbitAngle: 0,
      phase: Math.random() * Math.PI * 2,
    };

    frameGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.interactiveType = 'photo';
        obj.userData.photoId = id;
        obj.userData.interactiveLabel = `🖼️ ${name} · 点击推进特写欣赏`;
      }
    });

    this.items.push(item);
    this.group.add(frameGroup);
    this.recomputeLayout();
    return item;
  }

  removePhoto(id) {
    const idx = this.items.findIndex((item) => item.id === id);
    if (idx === -1) return;
    const [removed] = this.items.splice(idx, 1);
    this.group.remove(removed.mesh);
    removed.texture.dispose();
    this.recomputeLayout();
  }

  clearAll() {
    while (this.items.length > 0) {
      const removed = this.items.pop();
      this.group.remove(removed.mesh);
      removed.texture.dispose();
    }
  }

  recomputeLayout() {
    const total = this.items.length;
    this.items.forEach((item, idx) => {
      const t = total <= 1 ? 0.5 : idx / (total - 1);
      item.orbitHeight = 3.2 + t * 11.2;
      item.orbitRadius = 7.4 - t * 3.1;
      item.orbitAngle = idx * 2.39996; // Golden angle distribution
    });
  }

  getFocusCameraPose(photoId) {
    const item = this.items.find((it) => it.id === photoId);
    if (!item) return null;

    const worldPos = new THREE.Vector3();
    item.mesh.getWorldPosition(worldPos);
    const outward = new THREE.Vector3(worldPos.x, 0, worldPos.z).normalize();
    if (outward.lengthSq() < 0.01) outward.set(0, 0, 1);

    const camPos = worldPos.clone().addScaledVector(outward, 4.4).add(new THREE.Vector3(0, 0.35, 0));
    return { camPos, target: worldPos };
  }

  update(dt, elapsed) {
    if (!this.group.visible) return;
    this.items.forEach((item) => {
      const angle = item.orbitAngle + elapsed * 0.14;
      const x = Math.cos(angle) * item.orbitRadius;
      const z = Math.sin(angle) * item.orbitRadius;
      const y = item.orbitHeight + Math.sin(elapsed * 1.4 + item.phase) * 0.28;
      item.mesh.position.set(x, y, z);
      item.mesh.lookAt(x * 2, y, z * 2);
      item.mesh.rotation.z += Math.sin(elapsed * 1.2 + item.phase) * 0.05;
    });
  }
}
