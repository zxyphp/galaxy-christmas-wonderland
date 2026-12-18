import * as THREE from 'three';

/**
 * Clones materials on a 3D GLB model so each instance can animate independently
 * via GPU vertex-shader deformation (onBeforeCompile) while preserving full PBR lighting.
 */
function forEachClonedMaterial(root, callback) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => m.clone());
      obj.material.forEach(callback);
    } else {
      obj.material = obj.material.clone();
      callback(obj.material);
    }
  });
}

/**
 * Animates santa-sleigh.glb:
 * - 3 reindeer gallop in staggered sinusoidal waves with kicking legs & bobbing antlers
 * - Santa Claus cheerily rocks & chuckles while steering the sleigh
 * Raw vertex space: X (-0.46..+0.72, sleigh on -X, reindeer on +X), Y (0..0.41 UP), Z (-0.18..+0.18 width)
 */
export function attachSantaSleighAnimator(model) {
  const uniforms = {
    uAnimTime: { value: 0 },
    uGallopPhase: { value: 0 },
    uBoost: { value: 0 },
  };

  forEachClonedMaterial(model, (mat) => {
    mat.customProgramCacheKey = () => 'santa-sleigh-organic-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uAnimTime = uniforms.uAnimTime;
      shader.uniforms.uGallopPhase = uniforms.uGallopPhase;
      shader.uniforms.uBoost = uniforms.uBoost;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uAnimTime;
          uniform float uGallopPhase;
          uniform float uBoost;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          float ny = clamp(transformed.y / 0.411, 0.0, 1.0);
          float boostAmp = 1.0 + uBoost * 0.45;

          // 1. Reindeer team region (x > 0.06): staggered galloping wave + kicking hooves + lively heads
          float deerMask = smoothstep(0.05, 0.16, transformed.x);
          float gPhase = uGallopPhase - transformed.x * 7.8;

          // Torso bounding arc
          transformed.y += deerMask * sin(gPhase) * 0.022 * boostAmp;

          // Legs kicking & hoof lifting
          float legMask = deerMask * smoothstep(0.50, 0.10, ny);
          float sideLag = transformed.z > 0.0 ? 0.0 : 1.05;
          float legWave = sin(gPhase + sideLag);
          transformed.x += legMask * legWave * 0.048 * boostAmp;
          transformed.y += legMask * max(0.0, cos(gPhase + sideLag)) * 0.024 * boostAmp;

          // Reindeer necks/heads nodding with spirit
          float rHeadMask = deerMask * smoothstep(0.56, 0.88, ny);
          transformed.y += rHeadMask * sin(gPhase - 0.7) * 0.014 * boostAmp;
          transformed.z += rHeadMask * sin(uAnimTime * 2.6 + transformed.x * 6.0) * 0.008;

          // 2. Santa Claus region in the sleigh (-0.34 < x < 0.06, upper torso/head ny > 0.40)
          float santaMask = smoothstep(0.08, -0.02, transformed.x)
                          * smoothstep(-0.36, -0.18, transformed.x)
                          * smoothstep(0.40, 0.72, ny);
          float santaRock = sin(uAnimTime * 3.6);
          transformed.x += santaMask * santaRock * 0.022 * boostAmp;
          transformed.y += santaMask * abs(santaRock) * 0.011 * boostAmp;
          transformed.z += santaMask * sin(uAnimTime * 1.8) * 0.015;
          `
        );
    };
    mat.needsUpdate = true;
  });

  return {
    uniforms,
    update(dt, elapsed, isBoost) {
      const targetBoost = isBoost ? 1.0 : 0.0;
      uniforms.uBoost.value += (targetBoost - uniforms.uBoost.value) * Math.min(1, dt * 4.0);
      uniforms.uAnimTime.value = elapsed;
      const gallopRate = isBoost ? 11.5 : 7.2;
      uniforms.uGallopPhase.value += dt * gallopRate;
    },
  };
}

/**
 * Animates reindeer-ground.glb & reindeer-fawn.glb:
 * - Natural 4-leg diagonal walking stride when moving across snow
 * - Smooth head turning left/right to look around curiously
 * - Graceful neck & head dipping downward to graze/sniff the snow
 * - Subtle living chest breathing & playful tail flick
 * Raw vertex space (rotated +90 deg X by node_0): -Z is UP (0..1.0), +Y is FORWARD, X is LEFT/RIGHT
 */
export function attachDeerAnimator(model, phaseOffset = 0) {
  const uniforms = {
    uAnimTime: { value: phaseOffset },
    uWalkAmt: { value: 0 },
    uWalkPhase: { value: phaseOffset },
    uGraze: { value: 0 },
    uHeadTurn: { value: 0 },
  };

  forEachClonedMaterial(model, (mat) => {
    mat.customProgramCacheKey = () => 'deer-organic-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uAnimTime = uniforms.uAnimTime;
      shader.uniforms.uWalkAmt = uniforms.uWalkAmt;
      shader.uniforms.uWalkPhase = uniforms.uWalkPhase;
      shader.uniforms.uGraze = uniforms.uGraze;
      shader.uniforms.uHeadTurn = uniforms.uHeadTurn;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uAnimTime;
          uniform float uWalkAmt;
          uniform float uWalkPhase;
          uniform float uGraze;
          uniform float uHeadTurn;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          // In raw vertex space, z goes from 0 (hooves) to -1.0 (antler tips); -z is height UP.
          float h = clamp(-transformed.z, 0.0, 1.0);

          // 1. Subtle living ribcage breathing
          float breathMask = smoothstep(0.28, 0.45, h) * smoothstep(0.68, 0.50, h);
          float breath = sin(uAnimTime * 2.1) * 0.009 * breathMask;
          transformed.x *= (1.0 + breath * 2.5);
          transformed.z -= breath * 0.6;

          // 2. Cute occasional tail flick on rear (-Y)
          float tailMask = smoothstep(-0.14, -0.28, transformed.y) * smoothstep(0.36, 0.56, h) * smoothstep(0.72, 0.58, h);
          transformed.x += tailMask * sin(uAnimTime * 8.5) * pow(max(0.0, sin(uAnimTime * 0.9)), 6.0) * 0.032;

          // 3. Quadruped 4-leg diagonal walking stride when walking across snow
          if (uWalkAmt > 0.001) {
            float legMask = smoothstep(0.44, 0.08, h);
            float isFront = transformed.y > 0.0 ? 1.0 : 0.0;
            float isRight = transformed.x > 0.0 ? 1.0 : 0.0;
            // Diagonal pairs move together (front-left + back-right vs front-right + back-left)
            float pairPhase = uWalkPhase + (abs(isFront - isRight) > 0.5 ? 3.14159 : 0.0);
            float stride = sin(pairPhase);
            float lift = max(0.0, cos(pairPhase));

            transformed.y += legMask * stride * 0.115 * uWalkAmt;
            transformed.z -= legMask * lift * 0.055 * uWalkAmt;
            // Gentle walking body sway & vertical cadence
            transformed.z -= smoothstep(0.2, 0.5, h) * abs(sin(uWalkPhase)) * 0.018 * uWalkAmt;
            transformed.x += smoothstep(0.2, 0.7, h) * sin(uWalkPhase) * 0.014 * uWalkAmt;
          }

          // 4. Curious head turning left/right + gentle ear/antler sway
          float headMask = smoothstep(0.50, 0.72, h) * smoothstep(-0.10, 0.08, transformed.y);
          if (headMask > 0.001) {
            float yaw = uHeadTurn * headMask;
            float cy = cos(yaw);
            float sy = sin(yaw);
            vec2 pivot = vec2(0.0, 0.08);
            vec2 rel = vec2(transformed.x, transformed.y) - pivot;
            transformed.x = pivot.x + rel.x * cy - rel.y * sy;
            transformed.y = pivot.y + rel.x * sy + rel.y * cy;
          }

          // 5. Graceful grazing / snow-sniffing bend downward (rotating neck/head around shoulder)
          if (uGraze > 0.001 && headMask > 0.001) {
            float pitch = uGraze * 0.58 * headMask;
            float cp = cos(pitch);
            float sp = sin(pitch);
            // Pivot near base of neck (y = 0.06, z = -0.52)
            float ry = transformed.y - 0.05;
            float rz = transformed.z + 0.52;
            // Positive pitch tips head forward (+y) and downward (+z since -z is UP)
            transformed.y = 0.05 + ry * cp - rz * sp;
            transformed.z = -0.52 + ry * sp + rz * cp;
            // Gentle sniffing nibble bob when head is down
            transformed.z += uGraze * headMask * sin(uAnimTime * 7.0) * 0.012;
          }
          `
        );
    };
    mat.needsUpdate = true;
  });

  return { uniforms };
}

/**
 * Animates snowman.glb:
 * - Cheerful grounded torso sway & rhythmic winter dance wiggle
 * - Friendly head tilt & nod
 * - Gentle bobbing of his lantern-holding arm
 * Raw vertex space (rotated +90 deg X by node_0): -Z is UP (0..1.10)
 */
export function attachSnowmanAnimator(model) {
  const uniforms = {
    uAnimTime: { value: 0 },
    uExcited: { value: 0 },
  };

  forEachClonedMaterial(model, (mat) => {
    mat.customProgramCacheKey = () => 'snowman-organic-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uAnimTime = uniforms.uAnimTime;
      shader.uniforms.uExcited = uniforms.uExcited;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uAnimTime;
          uniform float uExcited;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          float h = clamp(-transformed.z / 1.10, 0.0, 1.0);
          float energy = 1.0 + uExcited * 1.4;

          // Rooted merry sway (base stays planted at h = 0, upper torso & top hat lean cheerfully)
          float sway = sin(uAnimTime * 2.15) * 0.052 * h * h * energy;
          transformed.x += sway;
          transformed.z -= abs(sin(uAnimTime * 2.15)) * 0.016 * h * energy;

          // Friendly head nod & tilt
          float headW = smoothstep(0.58, 0.88, h);
          transformed.y += headW * sin(uAnimTime * 2.9) * 0.024 * energy;

          // Lantern-holding arm gentle bobbing (left side -X, mid height)
          float armW = smoothstep(-0.14, -0.34, transformed.x) * smoothstep(0.32, 0.52, h) * smoothstep(0.80, 0.62, h);
          transformed.z -= armW * sin(uAnimTime * 3.1) * 0.032 * energy;
          `
        );
    };
    mat.needsUpdate = true;
  });

  return {
    uniforms,
    update(dt, elapsed, isExcited) {
      uniforms.uAnimTime.value = elapsed;
      const target = isExcited ? 1.0 : 0.0;
      uniforms.uExcited.value += (target - uniforms.uExcited.value) * Math.min(1, dt * 4.5);
    },
  };
}
