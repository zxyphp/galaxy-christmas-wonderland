import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();

/**
 * Simple global progress tracker across all 3D .glb model downloads so the
 * starry loading screen displays smooth, real download progress on public networks.
 */
const modelProgressMap = new Map();
const progressListeners = new Set();

export function onModelsLoadProgress(callback) {
  progressListeners.add(callback);
  return () => progressListeners.delete(callback);
}

function emitProgress() {
  if (modelProgressMap.size === 0) return;
  let loadedSum = 0;
  let totalSum = 0;
  let doneCount = 0;

  for (const entry of modelProgressMap.values()) {
    loadedSum += entry.loaded;
    totalSum += entry.total;
    if (entry.done) doneCount++;
  }

  const ratio = totalSum > 0 ? Math.min(1, loadedSum / totalSum) : doneCount / modelProgressMap.size;
  const allDone = doneCount === modelProgressMap.size;
  progressListeners.forEach((fn) => fn({ ratio, doneCount, totalCount: modelProgressMap.size, allDone }));
}

export function registerExpectedModels(names) {
  modelProgressMap.clear();
  names.forEach((name) => {
    modelProgressMap.set(name, { loaded: 0, total: 1, done: false });
  });
  emitProgress();
}

function markModelProgress(name, loaded, total, done = false) {
  const prev = modelProgressMap.get(name) || { loaded: 0, total: 1, done: false };
  const safeTotal = total > 0 ? total : Math.max(prev.total, loaded, 1);
  modelProgressMap.set(name, {
    loaded: done ? safeTotal : Math.min(loaded, safeTotal),
    total: safeTotal,
    done,
  });
  emitProgress();
}

/**
 * Loads an optional true 3D .glb / .gltf model from /assets/models/<name>.glb.
 * Automatically normalizes its height to `targetHeight` and grounds its lowest point at y = 0.
 * Returns null cleanly if no .glb file exists.
 */
export async function loadOptionalGlb(baseName, targetHeight = 4.0, options = {}) {
  const { warmGlow = 0.22 } = options;
  const url = `./assets/models/${baseName}.glb`;
  try {
    const gltf = await new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (g) => resolve(g),
        (evt) => {
          const total = evt.total || 4_000_000;
          markModelProgress(baseName, evt.loaded || 0, total, false);
        },
        (err) => reject(err)
      );
    });

    const root = gltf.scene;

    // Normalize scale & center X/Z with bottom resting at y = 0
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxY = Math.max(size.y, 0.001);
    const scale = targetHeight / maxY;

    const wrapper = new THREE.Group();
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    root.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (mat.roughness !== undefined) {
            mat.roughness = Math.max(mat.roughness, 0.38);
          }
          // Without an HDRI envMap, high-metalness PBR surfaces render dark; cap gently so gold/red shine warmly
          if (mat.metalness !== undefined) {
            mat.metalness = Math.min(mat.metalness, 0.35);
          }
          // Subtle warm self-illumination keeps textured characters lively & warm in the night sky
          if (warmGlow > 0 && mat.map && mat.emissive) {
            mat.emissiveMap = mat.map;
            mat.emissive.setHex(0xfff0d4);
            mat.emissiveIntensity = warmGlow;
          }
          mat.needsUpdate = true;
        });
      }
    });

    wrapper.add(root);
    wrapper.userData.size = size.clone().multiplyScalar(scale);
    markModelProgress(baseName, 1, 1, true);

    return {
      model: wrapper,
      animations: gltf.animations || [],
    };
  } catch {
    markModelProgress(baseName, 1, 1, true);
    return null;
  }
}
