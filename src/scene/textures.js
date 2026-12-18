import * as THREE from 'three';

/**
 * Generates a soft glowing radial bokeh texture for galaxy & tree particles.
 */
export function createGlowParticleTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.18, 'rgba(255, 253, 240, 0.92)');
  g.addColorStop(0.42, 'rgba(255, 245, 210, 0.45)');
  g.addColorStop(0.72, 'rgba(255, 235, 190, 0.12)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp 6-arm crystalline snowflake sprite texture.
 */
export function createSnowflakeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.translate(size / 2, size / 2);
  ctx.strokeStyle = 'rgba(235, 248, 255, 0.95)';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(180, 230, 255, 0.8)';
  ctx.shadowBlur = 8;

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -48);
    ctx.stroke();

    ctx.lineWidth = 1.8;
    const branches = [
      { y: -18, len: 12 },
      { y: -30, len: 16 },
      { y: -40, len: 10 },
    ];
    for (const b of branches) {
      ctx.beginPath();
      ctx.moveTo(0, b.y);
      ctx.lineTo(-b.len * 0.72, b.y - b.len * 0.72);
      ctx.moveTo(0, b.y);
      ctx.lineTo(b.len * 0.72, b.y - b.len * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Center crystal hexagon
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a starburst lens flare texture for the tree topper star & bright beacons.
 */
export function createStarFlareTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0.0, 'rgba(255, 255, 248, 1)');
  g.addColorStop(0.15, 'rgba(255, 240, 185, 0.85)');
  g.addColorStop(0.4, 'rgba(255, 212, 120, 0.28)');
  g.addColorStop(1.0, 'rgba(255, 200, 100, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle radial rays
  ctx.save();
  ctx.translate(half, half);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    const rayGrad = ctx.createLinearGradient(0, 0, half * 0.92, 0);
    rayGrad.addColorStop(0, 'rgba(255, 248, 215, 0.65)');
    rayGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(half * 0.92, 0);
    ctx.lineTo(0, 3.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a warm mullioned cabin window texture with cozy interior glow.
 */
export function createWarmWindowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(size / 2, size * 0.58, 6, size / 2, size / 2, size * 0.72);
  g.addColorStop(0, '#fff7cc');
  g.addColorStop(0.55, '#ffc857');
  g.addColorStop(1, '#d97b29');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Window wooden frame & cross mullions
  ctx.strokeStyle = '#4a2a18';
  ctx.lineWidth = 10;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Frosty snow corners
  ctx.fillStyle = 'rgba(240, 248, 255, 0.7)';
  ctx.beginPath();
  ctx.moveTo(8, size - 8);
  ctx.quadraticCurveTo(32, size - 20, 56, size - 8);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates candy cane diagonal spiral stripe texture.
 */
export function createCandyCaneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff9f2';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#e0283d';
  ctx.lineWidth = 22;
  for (let i = -128; i < 256; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Wraps any real family photo (URL or DataURL) into a warm, glowing Polaroid card
 * with crisp aspect-ratio cover cropping and an elegant handwritten caption underneath.
 */
export function createPolaroidFromImage(imgUrl, caption = '最爱的你们', subtitle = 'For 琼 & Amy') {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 470;
      const ctx = canvas.getContext('2d');

      // Warm cream Polaroid paper card
      ctx.fillStyle = '#fdf8ef';
      ctx.fillRect(0, 0, 400, 470);

      // Subtle inner gold hairline border
      ctx.strokeStyle = 'rgba(218, 175, 92, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, 384, 454);

      // Center-crop ("object-fit: cover") into 356x356 photo window
      const boxX = 22;
      const boxY = 22;
      const boxW = 356;
      const boxH = 348;

      const scale = Math.max(boxW / img.width, boxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = boxX + (boxW - drawW) / 2;
      const dy = boxY + (boxH - drawH) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(boxX, boxY, boxW, boxH);
      ctx.clip();
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      // Handwritten caption at bottom
      ctx.fillStyle = '#3b2420';
      ctx.font = '600 24px "Noto Serif SC", "PingFang SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(caption.slice(0, 14), 200, 412);

      ctx.fillStyle = '#a07d56';
      ctx.font = 'italic 15px "Cinzel", serif';
      ctx.fillText(subtitle, 200, 442);

      resolve(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = reject;
    img.src = imgUrl;
  });
}

/**
 * Generates decorative built-in romantic Polaroid cards dedicated to 琼 & Amy
 * so the 3D tree immediately glows with their names even before real photos are added.
 */
export function createBuiltInPhotoCards() {
  const configs = [
    {
      title: '致最爱的 琼',
      subtitle: 'My Forever Love',
      bgA: '#3b0e28',
      bgB: '#852452',
      accent: '#ffbad9',
      icon: 'heart',
    },
    {
      title: '宝贝小公主 Amy',
      subtitle: 'Sweetest Star',
      bgA: '#13244a',
      bgB: '#325a94',
      accent: '#ffe08a',
      icon: 'crown',
    },
    {
      title: '一家人的暖冬',
      subtitle: 'Home & Warmth',
      bgA: '#1a243d',
      bgB: '#3a5575',
      accent: '#ffcf72',
      icon: 'cabin',
    },
    {
      title: '给 琼 的极光',
      subtitle: 'Aurora Promise',
      bgA: '#1b1138',
      bgB: '#51287d',
      accent: '#ff9de2',
      icon: 'star',
    },
    {
      title: 'Amy 的圣诞夜',
      subtitle: 'Magic & Gifts',
      bgA: '#102b24',
      bgB: '#22614a',
      accent: '#f8d47b',
      icon: 'gift',
    },
    {
      title: '岁岁常相伴',
      subtitle: 'Love 琼 & Amy',
      bgA: '#2a132c',
      bgB: '#66264b',
      accent: '#ffd89b',
      icon: 'snowflake',
    },
  ];

  return configs.map((cfg) => {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');

    // Polaroid frame
    ctx.fillStyle = '#fcf7ee';
    ctx.fillRect(0, 0, 360, 420);

    // Artwork area
    const grad = ctx.createLinearGradient(20, 20, 340, 330);
    grad.addColorStop(0, cfg.bgA);
    grad.addColorStop(1, cfg.bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(20, 20, 320, 310);

    // Twinkling stars inside card
    for (let i = 0; i < 45; i++) {
      const x = 28 + Math.random() * 304;
      const y = 28 + Math.random() * 220;
      const r = 0.8 + Math.random() * 2.2;
      ctx.fillStyle = `rgba(255, 250, 230, ${0.35 + Math.random() * 0.65})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft glowing orb
    const orb = ctx.createRadialGradient(180, 145, 10, 180, 145, 95);
    orb.addColorStop(0, cfg.accent);
    orb.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    orb.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(20, 20, 320, 310);

    // Snowy hills silhouette
    ctx.fillStyle = 'rgba(235, 245, 255, 0.92)';
    ctx.beginPath();
    ctx.moveTo(20, 330);
    ctx.lineTo(20, 275);
    ctx.quadraticCurveTo(110, 242, 190, 272);
    ctx.quadraticCurveTo(270, 295, 340, 258);
    ctx.lineTo(340, 330);
    ctx.closePath();
    ctx.fill();

    // Stylized emblem in center
    ctx.save();
    ctx.translate(180, 165);
    ctx.fillStyle = cfg.accent;
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 3;
    if (cfg.icon === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, 38);
      ctx.bezierCurveTo(-56, 4, -60, -44, -26, -46);
      ctx.bezierCurveTo(-8, -48, 0, -28, 0, -20);
      ctx.bezierCurveTo(0, -28, 8, -48, 26, -46);
      ctx.bezierCurveTo(60, -44, 56, 4, 0, 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (cfg.icon === 'crown') {
      ctx.beginPath();
      ctx.moveTo(-48, 26);
      ctx.lineTo(-56, -24);
      ctx.lineTo(-22, 2);
      ctx.lineTo(0, -38);
      ctx.lineTo(22, 2);
      ctx.lineTo(56, -24);
      ctx.lineTo(48, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (cfg.icon === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 52 : 22;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (cfg.icon === 'cabin') {
      ctx.fillStyle = '#7a4427';
      ctx.fillRect(-42, 20, 84, 58);
      ctx.fillStyle = '#fff5ee';
      ctx.beginPath();
      ctx.moveTo(-54, 24);
      ctx.lineTo(0, -28);
      ctx.lineTo(54, 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd56a';
      ctx.fillRect(-16, 38, 32, 26);
    } else if (cfg.icon === 'gift') {
      ctx.fillStyle = '#d9384a';
      ctx.fillRect(-38, 12, 76, 66);
      ctx.fillStyle = cfg.accent;
      ctx.fillRect(-8, 12, 16, 66);
      ctx.fillRect(-38, 36, 76, 14);
      ctx.beginPath();
      ctx.arc(-14, 4, 14, 0, Math.PI * 2);
      ctx.arc(14, 4, 14, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -52);
        ctx.moveTo(0, -28);
        ctx.lineTo(-14, -40);
        ctx.moveTo(0, -28);
        ctx.lineTo(14, -40);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();

    // Caption at bottom of Polaroid
    ctx.fillStyle = '#2d241c';
    ctx.font = '600 22px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.title, 180, 368);
    ctx.fillStyle = '#8b7660';
    ctx.font = 'italic 15px "Cinzel", serif';
    ctx.fillText(cfg.subtitle, 180, 396);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      name: cfg.title,
    };
  });
}
