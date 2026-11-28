import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadKeyedMinhQuocTexture, loadMinhQuocTurnRig, loadMuseumSheetTiles } from './hdAssets.js';
import { loadEncryptedWishes, decryptWish, formatViDate } from './wishes.js';

function buildLockedWishTexture(senderName, waxColor = '#C93428') {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 480;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 720, 480);
  grad.addColorStop(0, '#1B182A');
  grad.addColorStop(0.55, '#13101D');
  grad.addColorStop(1, '#231C30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 480);

  // Soft frosted bokeh blobs suggesting hidden memory photo behind glass
  ctx.fillStyle = 'rgba(229, 169, 92, 0.14)';
  ctx.beginPath();
  ctx.arc(170, 140, 115, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(116, 166, 188, 0.12)';
  ctx.beginPath();
  ctx.arc(540, 340, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 232, 188, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 672, 432);

  // Wax seal badge
  ctx.fillStyle = waxColor || '#C93428';
  ctx.beginPath();
  ctx.arc(360, 148, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#FFF9EE';
  ctx.font = '32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔒', 360, 160);

  ctx.fillStyle = '#E5A95C';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('BỨC THƯ ĐANG ĐƯỢC NIÊM PHONG', 360, 236);

  ctx.fillStyle = '#F7F3EA';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`Lời chúc từ ${senderName}`.slice(0, 32), 360, 290);

  ctx.fillStyle = 'rgba(247, 243, 234, 0.68)';
  ctx.font = '20px sans-serif';
  ctx.fillText('Bấm vào để nhập MK pass mở khóa thư & ảnh', 360, 346);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { texture: tex, dataUrl: c.toDataURL('image/jpeg', 0.90) };
}

function loadFramedPhotoTexture(src, maxAnisotropy = 8) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const tw = 720;
      const th = 480;
      const iw = img.naturalWidth || tw;
      const ih = img.naturalHeight || th;
      const imgAspect = iw / ih;
      const frameAspect = tw / th;

      const c = document.createElement('canvas');
      c.width = tw;
      c.height = th;
      const ctx = c.getContext('2d');

      if (imgAspect >= 1.25) {
        // Landscape photo: clean cover fill
        const scale = Math.max(tw / iw, th / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, (tw - dw) / 2, (th - dh) / 2, dw, dh);
      } else {
        // Portrait or tall photobooth strip: blurred ambient fill + undistorted contain center
        const bgScale = Math.max(tw / iw, th / ih) * 1.08;
        const bgW = iw * bgScale;
        const bgH = ih * bgScale;
        ctx.save();
        ctx.filter = 'blur(20px) brightness(0.40)';
        ctx.drawImage(img, (tw - bgW) / 2, (th - bgH) / 2, bgW, bgH);
        ctx.restore();

        const padY = 14;
        const innerScale = Math.min((tw - 32) / iw, (th - padY * 2) / ih);
        const dw = iw * innerScale;
        const dh = ih * innerScale;
        const dx = (tw - dw) / 2;
        const dy = (th - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.strokeStyle = 'rgba(255, 248, 234, 0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(dx, dy, dw, dh);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, maxAnisotropy);
      resolve({
        texture: tex,
        isPortrait: imgAspect < frameAspect * 0.72,
        isTallStrip: imgAspect < 0.52,
      });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function buildWishPostcardTexture(title, story) {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 480;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 720, 480);
  grad.addColorStop(0, '#FFF8EA');
  grad.addColorStop(1, '#F1E2C4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 480);

  ctx.strokeStyle = 'rgba(201, 52, 40, 0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 680, 440);

  ctx.fillStyle = '#C93428';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('LỜI CHÚC GỬI MINH QUỐC', 52, 74);

  ctx.fillStyle = '#1E1A2E';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title.slice(0, 34), 52, 128);

  ctx.fillStyle = 'rgba(30, 26, 46, 0.84)';
  ctx.font = '24px Georgia, serif';
  const words = (story || '').split(/\s+/);
  let line = '';
  let y = 192;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 610) {
      ctx.fillText(line, 52, y);
      line = w;
      y += 36;
      if (y > 410) break;
    } else {
      line = test;
    }
  }
  if (line && y <= 410) ctx.fillText(line, 52, y);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { texture: tex, dataUrl: c.toDataURL('image/jpeg', 0.90) };
}

/**
 * HD Cinema Spotlight 3D Memory Museum
 * - 5-row x 24-column sweeping curved cyclorama (120 crisp high-res frames!)
 * - Post-processing UnrealBloomPass + OutputPass for cinema spotlight glow
 * - Photorealistic HD Minh Quoc cut cleanly from the 4 trimmed turning videos,
 *   scrubbing 60fps across Left Profile <-> Center <-> Right Profile in real time
 *   with mouse cursor movement!
 */
export class Museum3DScene {
  constructor(canvas, { onBackToMeadow, onWishUnlocked }) {
    this.canvas = canvas;
    this.onBackToMeadow = onBackToMeadow;
    this.onWishUnlocked = onWishUnlocked;

    this.active = false;
    this.memories = [];
    this.memoriesLoaded = false;
    this.memoriesLoadPromise = null;
    this.unlockedPayloads = new Map();
    this.activeDetailIdx = -1;
    this.sheetTiles = [];
    this.tiles = [];
    this.selectedTile = null;
    this.focusedMemory = null;
    this.mode = 'gallery';
    this.scrollAngle = 0;
    this.targetAngle = 0;
    this.prevScrollAngle = 0;
    this.sweepTimer = 0;
    this.isSweeping = false;

    this.pointer = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.turnRig = null;
    this.turnSide = 'left'; // 'left' | 'right'
    this.raycaster = new THREE.Raycaster();
    this.dragStart = null;
    this.dragged = false;
    this.clock = new THREE.Clock();

    this.uiRoot = document.getElementById('museum-experience');
    this.indexListEl = document.getElementById('museum-index-list');
    this.storyCardEl = document.getElementById('museum-story-card');
    this.storyMetaEl = document.getElementById('museum-story-meta');
    this.storyTitleEl = document.getElementById('museum-story-title');
    this.storyDescEl = document.getElementById('museum-story-desc');
    this.sweepHintEl = document.getElementById('museum-sweep-hint');
    this.detailOverlayEl = document.getElementById('memory-detail-overlay');
    this.listOverlayEl = document.getElementById('museum-list-overlay');
    this.listGridEl = document.getElementById('museum-list-grid');

    this.initRenderer();
    this.initScene();
    this.buildSpotlightFloor();
    this.buildDustMotes();
    this.buildCharacter();
    this.bindEvents();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#07060a');
    this.scene.fog = new THREE.FogExp2('#07060a', 0.024);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 46, aspect, 0.1, 90);
    this.camPos = new THREE.Vector3(0, 2.4, 6.2);
    this.camLook = new THREE.Vector3(0, 2.3, -6.0);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.32,
      0.62,
      0.78
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  initScene() {
    this.scene.add(new THREE.HemisphereLight(0xffe9c7, 0x16121b, 1.05));

    const spot = new THREE.SpotLight(0xffe6bf, 68, 34, Math.PI * 0.42, 0.65, 1.15);
    spot.position.set(0, 9.5, 2.8);
    spot.target.position.set(0.32, 0, -1.2);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0006;
    this.scene.add(spot);
    this.scene.add(spot.target);

    const rim = new THREE.DirectionalLight(0xffdfb0, 0.95);
    rim.position.set(-3.5, 4.5, 3.5);
    this.scene.add(rim);
  }

  buildSpotlightFloor() {
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 1024;
    floorCanvas.height = 1024;
    const ctx = floorCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(512, 512, 18, 512, 512, 512);
    grad.addColorStop(0, '#E9CFA8');
    grad.addColorStop(0.28, '#8E6F4E');
    grad.addColorStop(0.62, '#241C16');
    grad.addColorStop(1, '#07060A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    const tex = new THREE.CanvasTexture(floorCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(20, 72),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.06 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -1.6);
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  buildDustMotes() {
    const count = 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = Math.random() * 6.5 + 0.3;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 16 - 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.052, color: 0xffebc9, transparent: true, opacity: 0.42 })
    );
    this.scene.add(this.dust);
  }

  buildCharacter() {
    const dummyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    dummyTex.needsUpdate = true;

    this.charUniforms = {
      uTexA: { value: dummyTex },
      uTexB: { value: dummyTex },
      uMix: { value: 0 },
      uReady: { value: 0 },
    };

    const charMat = new THREE.ShaderMaterial({
      uniforms: this.charUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uTexA;
        uniform sampler2D uTexB;
        uniform float uMix;
        uniform float uReady;

        void main() {
          if (uReady < 0.5) discard;
          vec4 a = texture2D(uTexA, vUv);
          vec4 b = texture2D(uTexB, vUv);
          vec4 col = mix(a, b, clamp(uMix, 0.0, 1.0));

          // Soft floor integration fade near the very bottom hem
          float bottomFade = smoothstep(0.0, 0.09, vUv.y);
          col.a *= bottomFade;
          if (col.a < 0.02) discard;

          // Subtle warm cinema spotlight rim tint
          float rim = pow(clamp(1.0 - abs(vUv.x - 0.5) * 2.0, 0.0, 1.0), 0.35);
          vec3 warm = col.rgb * vec3(1.04, 0.99, 0.93) + vec3(0.05, 0.032, 0.014) * (1.0 - rim);
          gl_FragColor = vec4(warm, col.a);
        }
      `,
    });

    const aspect = 324 / 504;
    const charH = 2.02;
    this.charBasePos = new THREE.Vector3(0.32, 0.98, 1.08);
    this.characterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(charH * aspect, charH),
      charMat
    );
    this.characterMesh.position.copy(this.charBasePos);
    this.scene.add(this.characterMesh);

    // Soft grounded shadow pool beneath Minh Quoc
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    sg.addColorStop(0, 'rgba(8, 5, 4, 0.55)');
    sg.addColorStop(0.55, 'rgba(8, 5, 4, 0.22)');
    sg.addColorStop(1, 'rgba(8, 5, 4, 0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);

    this.charShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.65),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    this.charShadow.rotation.x = -Math.PI / 2;
    this.charShadow.position.set(0.32, 0.015, 1.06);
    this.scene.add(this.charShadow);

    // Show keyed HD still instantly, then upgrade to full 32-frame turning rig
    loadKeyedMinhQuocTexture().then((res) => {
      if (!this.turnRig && res?.texture) {
        this.charUniforms.uTexA.value = res.texture;
        this.charUniforms.uTexB.value = res.texture;
        this.charUniforms.uMix.value = 0;
        this.charUniforms.uReady.value = 1;
      }
    }).catch(() => {});

    this.preloadTurnRig();
  }

  preloadTurnRig() {
    loadMinhQuocTurnRig((rig) => {
      if (rig) this.turnRig = rig;
    });
  }

  preload() {
    this.preloadTurnRig();
    return this.loadMemories();
  }

  async resolveMemoryTexture(mem, idx = 0) {
    if (mem.fromWish && mem.isLocked) {
      const locked = buildLockedWishTexture(mem.senderName, mem.waxColor);
      mem.texture = locked.texture;
      mem.resolvedSrc = locked.dataUrl;
      return;
    }
    const fallbackTile = this.sheetTiles[idx % Math.max(1, this.sheetTiles.length)];
    if (mem.fromWish && !mem.image) {
      const card = buildWishPostcardTexture(mem.title, mem.story);
      mem.texture = card.texture;
      mem.resolvedSrc = card.dataUrl;
      return;
    }
    if (fallbackTile) {
      mem.texture = fallbackTile.texture;
      mem.resolvedSrc = fallbackTile.dataUrl;
    }
    if (!mem.image) return;

    const framed = await loadFramedPhotoTexture(
      mem.image,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    if (framed) {
      mem.texture = framed.texture;
      mem.resolvedSrc = mem.image;
      mem.isPortrait = framed.isPortrait;
      mem.isTallStrip = framed.isTallStrip;
    }
  }

  wishRecordToMemory(wish) {
    const decoded = this.unlockedPayloads.get(wish.id);
    const isLocked = !decoded;
    return {
      id: `wish-${wish.id}`,
      wishId: wish.id,
      wishRecord: wish,
      senderName: wish.sender_name,
      hint: wish.hint || '',
      waxColor: wish.wax_color || '#C93428',
      isLocked,
      fromWish: true,
      title: `Lời chúc từ ${wish.sender_name}`,
      date: formatViDate(wish.created_at),
      location: 'Hòm lời chúc bí mật · Minh Quốc',
      story: isLocked
        ? `Nội dung thư và ảnh kỷ niệm từ ${wish.sender_name} đang được khóa riêng tư. Chỉ người có MK pass của bức thư này mới mở đọc và xem ảnh được.`
        : decoded.text,
      image: isLocked ? '' : (decoded.image || ''),
      created_at: wish.created_at,
    };
  }

  async loadMemories() {
    if (this.memoriesLoaded) return;
    if (this.memoriesLoadPromise) return this.memoriesLoadPromise;

    this.memoriesLoadPromise = (async () => {
      const [baseList, sheetTiles, encryptedWishes] = await Promise.all([
        fetch('./memories/memories.json').then((r) => r.json()).catch(() => []),
        loadMuseumSheetTiles().catch(() => []),
        loadEncryptedWishes().catch(() => []),
      ]);
      this.sheetTiles = sheetTiles;

      const wishMemories = encryptedWishes.map((w) => this.wishRecordToMemory(w));
      this.memories = [...wishMemories, ...baseList];
      await Promise.all(this.memories.map((mem, idx) => this.resolveMemoryTexture(mem, idx)));

      this.memoriesLoaded = true;
      this.buildCurvedMemoryWall();
      this.renderIndexAndList();
    })();

    return this.memoriesLoadPromise;
  }

  async addLockedWishEntry(wishRecord) {
    if (!wishRecord || !this.memoriesLoaded) return;
    const mem = this.wishRecordToMemory(wishRecord);
    if (this.memories.some((m) => m.id === mem.id)) return;
    await this.resolveMemoryTexture(mem, 0);
    this.memories.unshift(mem);
    this.buildCurvedMemoryWall();
    this.renderIndexAndList();
  }

  async unlockWishInMuseum(wishId, decoded) {
    if (!wishId || !decoded) return;
    this.unlockedPayloads.set(wishId, decoded);
    if (!this.memoriesLoaded) return;

    const idx = this.memories.findIndex((m) => m.wishId === wishId);
    if (idx === -1) return;
    const mem = this.memories[idx];
    mem.isLocked = false;
    mem.story = decoded.text;
    mem.image = decoded.image || '';
    await this.resolveMemoryTexture(mem, idx);

    for (const tile of this.tiles) {
      if (tile.userData.memIdx === idx && tile.userData.photoMat) {
        tile.userData.photoMat.map = mem.texture;
        tile.userData.photoMat.needsUpdate = true;
      }
    }

    this.renderIndexAndList();
    if (this.focusedMemory === mem) {
      this.updateStoryCard(mem, idx);
    }
    if (!this.detailOverlayEl?.hidden && this.activeDetailIdx === idx) {
      this.openDetailModal(mem, idx);
    }
  }

  buildCurvedMemoryWall() {
    if (this.wallGroup) this.scene.remove(this.wallGroup);
    this.wallGroup = new THREE.Group();
    this.tiles = [];

    const rows = 5;
    const cols = 24;
    const radius = 13.8;
    const arcSpan = Math.PI * 1.28;
    const rowHeights = [0.78, 1.86, 2.94, 4.02, 5.10];

    const tileW = 1.48;
    const tileH = 0.98;
    const frameGeo = new THREE.BoxGeometry(tileW + 0.04, tileH + 0.04, 0.04);
    const planeGeo = new THREE.PlaneGeometry(tileW, tileH);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const memIdx = (c + r * 3) % this.memories.length;
        const mem = this.memories[memIdx];
        const baseAngle = ((c / (cols - 1)) - 0.5) * arcSpan;

        const group = new THREE.Group();
        const frameMat = new THREE.MeshBasicMaterial({ color: 0x18151d });
        const frameMesh = new THREE.Mesh(frameGeo, frameMat);
        group.add(frameMesh);

        const photoMat = new THREE.MeshBasicMaterial({
          map: mem.texture,
          transparent: true,
          opacity: 1,
        });
        const photoMesh = new THREE.Mesh(planeGeo, photoMat);
        photoMesh.position.z = 0.024;
        group.add(photoMesh);

        group.userData = {
          memIdx,
          row: r,
          col: c,
          baseAngle,
          baseY: rowHeights[r],
          radius,
          popMix: 0,
          photoMat,
          frameMat,
        };
        photoMesh.userData.tileGroup = group;

        this.wallGroup.add(group);
        this.tiles.push(group);
      }
    }
    this.scene.add(this.wallGroup);
  }

  renderIndexAndList() {
    if (this.indexListEl) {
      this.indexListEl.innerHTML = '';
      this.memories.forEach((mem, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'museum-idx-btn';
        btn.dataset.idx = String(idx);
        const label = mem.isLocked ? `🔒 ${mem.title}` : mem.title;
        btn.innerHTML = `<span class="idx-num">${String(idx + 1).padStart(2, '0')}</span><span>${label}</span>`;
        btn.addEventListener('click', () => this.focusMemoryByIndex(idx));
        this.indexListEl.appendChild(btn);
      });
    }

    if (this.listGridEl) {
      this.listGridEl.innerHTML = '';
      this.memories.forEach((mem, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `list-memory-card glass-surface${mem.isLocked ? ' is-locked' : ''}${mem.isTallStrip ? ' is-tall-strip' : ''}`;
        const label = mem.isLocked ? `🔒 ${mem.title}` : mem.title;
        const loc = mem.isLocked ? 'Đã khóa · Cần MK pass để xem ảnh & thư' : mem.location;
        card.innerHTML = `
          <div class="list-thumb"><img src="${mem.resolvedSrc}" alt="${label}" /></div>
          <div class="list-meta">
            <span class="list-date">${String(idx + 1).padStart(2, '0')} · ${mem.date}</span>
            <strong>${label}</strong>
            <span class="list-loc">${loc}</span>
          </div>
        `;
        card.addEventListener('click', () => {
          this.setMode('gallery');
          this.focusMemoryByIndex(idx);
          this.openDetailModal(mem, idx);
        });
        this.listGridEl.appendChild(card);
      });
    }
  }

  async enter() {
    await this.loadMemories();
    this.active = true;
    this.selectedTile = null;
    this.focusedMemory = null;
    this.scrollAngle = 0;
    this.prevScrollAngle = 0;
    this.targetAngle = 0;
    this.sweepTimer = 0;
    this.isSweeping = true;
    this.setMode('gallery');

    if (this.uiRoot) this.uiRoot.hidden = false;
    if (this.storyCardEl) this.storyCardEl.hidden = true;
    if (this.sweepHintEl) this.sweepHintEl.hidden = false;
    document.body.classList.add('is-in-museum');

    this.animate();
  }

  exit() {
    this.active = false;
    document.body.classList.remove('is-in-museum');
    if (this.uiRoot) this.uiRoot.hidden = true;
    this.closeDetailModal();
    this.onBackToMeadow?.();
  }

  setMode(nextMode) {
    this.mode = nextMode;
    for (const btn of document.querySelectorAll('[data-museum-mode]')) {
      btn.classList.toggle('is-active', btn.dataset.museumMode === nextMode);
    }
    if (this.listOverlayEl) this.listOverlayEl.hidden = nextMode !== 'list';
  }

  focusMemoryByIndex(idx) {
    let best = null;
    let bestDist = Infinity;
    for (const tile of this.tiles) {
      if (tile.userData.memIdx !== idx) continue;
      const dist = Math.abs(tile.userData.baseAngle - this.scrollAngle) + (tile.userData.row === 2 ? 0 : 0.25);
      if (dist < bestDist) {
        bestDist = dist;
        best = tile;
      }
    }
    if (best) this.selectTile(best);
  }

  updateStoryCard(mem, idx) {
    if (!mem) return;
    if (this.storyMetaEl) {
      this.storyMetaEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(this.memories.length).padStart(2, '0')} · ${mem.date} · ${mem.location}`;
    }
    if (this.storyTitleEl) {
      this.storyTitleEl.textContent = mem.isLocked ? `🔒 ${mem.title}` : mem.title;
    }
    if (this.storyDescEl) {
      this.storyDescEl.textContent = mem.story;
    }
    const openDetailSpan = document.querySelector('#btn-open-detail span');
    if (openDetailSpan) {
      openDetailSpan.textContent = mem.isLocked ? 'Nhập MK mở khóa 🔒' : 'Xem chi tiết kỷ niệm →';
    }
  }

  selectTile(tile) {
    if (this.selectedTile === tile && this.focusedMemory) {
      this.openDetailModal(this.focusedMemory, tile.userData.memIdx);
      return;
    }

    this.selectedTile = tile;
    const idx = tile.userData.memIdx;
    this.focusedMemory = this.memories[idx];
    this.targetAngle = tile.userData.baseAngle;
    this.isSweeping = false;

    if (this.sweepHintEl) this.sweepHintEl.hidden = true;
    if (this.storyCardEl) this.storyCardEl.hidden = false;
    this.updateStoryCard(this.focusedMemory, idx);

    for (const btn of this.indexListEl?.querySelectorAll('.museum-idx-btn') ?? []) {
      btn.classList.toggle('is-active', Number(btn.dataset.idx) === idx);
    }
  }

  clearSelection() {
    this.selectedTile = null;
    this.focusedMemory = null;
    if (this.storyCardEl) this.storyCardEl.hidden = true;
    if (this.sweepHintEl) this.sweepHintEl.hidden = false;
    for (const btn of this.indexListEl?.querySelectorAll('.museum-idx-btn') ?? []) {
      btn.classList.remove('is-active');
    }
  }

  openDetailModal(mem, idx) {
    if (!this.detailOverlayEl || !mem) return;
    this.activeDetailIdx = idx;

    const frame = document.getElementById('detail-photo-frame');
    const photoEl = document.getElementById('detail-photo');
    const metaEl = document.getElementById('detail-meta');
    const titleEl = document.getElementById('detail-title');
    const storyEl = document.getElementById('detail-story');
    const unlockForm = document.getElementById('detail-unlock-form');
    const hintEl = document.getElementById('detail-unlock-hint');
    const passInput = document.getElementById('detail-pass-input');
    const passErr = document.getElementById('detail-pass-error');
    const passEye = document.getElementById('btn-detail-pass-eye');

    if (photoEl) photoEl.src = mem.resolvedSrc;
    if (frame) {
      frame.classList.toggle('is-locked', Boolean(mem.isLocked));
      frame.classList.toggle('is-portrait', Boolean(!mem.isLocked && mem.isPortrait));
    }
    if (metaEl) metaEl.textContent = `KỶ NIỆM ${String(idx + 1).padStart(2, '0')} · ${mem.date} · ${mem.location}`;
    if (titleEl) titleEl.textContent = mem.isLocked ? `🔒 ${mem.title}` : mem.title;
    if (storyEl) storyEl.textContent = mem.story;

    if (unlockForm) {
      unlockForm.hidden = !mem.isLocked;
      if (mem.isLocked) {
        if (hintEl) {
          hintEl.textContent = mem.hint
            ? `Gợi ý MK pass: ${mem.hint}`
            : 'Nhập đúng MK pass do người gửi đặt để mở xem thư và ảnh.';
        }
        if (passInput) {
          passInput.value = '';
          passInput.type = 'password';
        }
        if (passEye) passEye.textContent = 'Hiện';
        if (passErr) passErr.textContent = '';
      }
    }

    this.detailOverlayEl.hidden = false;
    if (mem.isLocked) {
      window.setTimeout(() => passInput?.focus(), 60);
    }
  }

  closeDetailModal() {
    if (this.detailOverlayEl) this.detailOverlayEl.hidden = true;
    this.activeDetailIdx = -1;
  }

  bindEvents() {
    document.getElementById('btn-museum-back')?.addEventListener('click', () => this.exit());
    document.getElementById('btn-close-story')?.addEventListener('click', () => this.clearSelection());
    document.getElementById('btn-open-detail')?.addEventListener('click', () => {
      if (this.focusedMemory && this.selectedTile) {
        this.openDetailModal(this.focusedMemory, this.selectedTile.userData.memIdx);
      }
    });
    document.getElementById('btn-open-list-from-story')?.addEventListener('click', () => this.setMode('list'));
    document.getElementById('btn-close-detail')?.addEventListener('click', () => this.closeDetailModal());
    document.getElementById('detail-backdrop')?.addEventListener('click', () => this.closeDetailModal());

    document.getElementById('btn-detail-pass-eye')?.addEventListener('click', () => {
      const inp = document.getElementById('detail-pass-input');
      const eye = document.getElementById('btn-detail-pass-eye');
      if (!inp) return;
      const hidden = inp.type === 'password';
      inp.type = hidden ? 'text' : 'password';
      if (eye) eye.textContent = hidden ? 'Ẩn' : 'Hiện';
    });

    document.getElementById('detail-unlock-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const mem = this.memories[this.activeDetailIdx];
      if (!mem || !mem.isLocked || !mem.wishRecord) return;
      const passInput = document.getElementById('detail-pass-input');
      const passErr = document.getElementById('detail-pass-error');
      const card = this.detailOverlayEl?.querySelector('.detail-card');
      const attempt = passInput?.value ?? '';
      if (!attempt) return;

      const decoded = await decryptWish(mem.wishRecord, attempt).catch(() => null);
      if (decoded === null) {
        if (passErr) passErr.textContent = 'Mật khẩu chưa đúng rồi — kiểm tra lại gợi ý nhé!';
        card?.classList.remove('is-shaking');
        void card?.offsetWidth;
        card?.classList.add('is-shaking');
        return;
      }

      if (passErr) passErr.textContent = '';
      await this.unlockWishInMuseum(mem.wishRecord.id, decoded);
      this.onWishUnlocked?.(mem.wishRecord.id, decoded);
    });
    document.getElementById('btn-detail-next')?.addEventListener('click', () => {
      if (!this.selectedTile) return;
      const nextIdx = (this.selectedTile.userData.memIdx + 1) % this.memories.length;
      this.focusMemoryByIndex(nextIdx);
      this.openDetailModal(this.memories[nextIdx], nextIdx);
    });

    for (const btn of document.querySelectorAll('[data-museum-mode]')) {
      btn.addEventListener('click', () => this.setMode(btn.dataset.museumMode));
    }

    window.addEventListener('wheel', (e) => {
      if (!this.active || this.mode !== 'gallery' || !this.detailOverlayEl?.hidden) return;
      this.isSweeping = false;
      this.targetAngle = THREE.MathUtils.clamp(this.targetAngle + e.deltaY * 0.0011, -1.65, 1.65);
    }, { passive: true });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active || this.mode !== 'gallery') return;
      this.dragStart = { x: e.clientX, y: e.clientY, angle: this.targetAngle };
      this.dragged = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.active) return;
      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      if (this.dragStart) {
        const dx = e.clientX - this.dragStart.x;
        if (Math.abs(dx) > 6) this.dragged = true;
        if (this.dragged) {
          this.isSweeping = false;
          this.targetAngle = THREE.MathUtils.clamp(this.dragStart.angle - dx * 0.0024, -1.65, 1.65);
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.active || !this.dragStart) return;
      const wasDrag = this.dragged;
      this.dragStart = null;
      if (wasDrag || this.mode !== 'gallery') return;

      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.wallGroup.children, true);
      const hitTile = hits.find(h => h.object.userData?.tileGroup)?.object.userData.tileGroup;
      if (hitTile) {
        this.selectTile(hitTile);
      } else if (this.selectedTile) {
        this.clearSelection();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.key === 'Escape') {
        if (!this.detailOverlayEl?.hidden) {
          this.closeDetailModal();
        } else if (this.selectedTile) {
          this.clearSelection();
        }
      }
      if (e.key === 'ArrowRight') {
        this.isSweeping = false;
        this.targetAngle = THREE.MathUtils.clamp(this.targetAngle + 0.22, -1.65, 1.65);
      } else if (e.key === 'ArrowLeft') {
        this.isSweeping = false;
        this.targetAngle = THREE.MathUtils.clamp(this.targetAngle - 0.22, -1.65, 1.65);
      }
    });

    window.addEventListener('resize', () => {
      if (!this.active) return;
      const aspect = window.innerWidth / window.innerHeight;
      this.camera.aspect = aspect;
      this.camera.fov = aspect < 1 ? 62 : 46;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  animate = () => {
    if (!this.active) return;
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    this.prevScrollAngle = this.scrollAngle;
    this.scrollAngle += (this.targetAngle - this.scrollAngle) * (1 - Math.exp(-dt / 0.28));
    const scrollVel = (this.scrollAngle - this.prevScrollAngle) / Math.max(dt, 0.001);

    const isMobilePortrait = this.camera.aspect < 0.85;

    for (const tile of this.tiles) {
      const u = tile.userData;
      const isSelected = tile === this.selectedTile;
      u.popMix += ((isSelected ? 1 : 0) - u.popMix) * Math.min(1, dt * 5.2);

      const relA = u.baseAngle - this.scrollAngle;
      const baseX = Math.sin(relA) * u.radius;
      const baseZ = -Math.cos(relA) * u.radius + 5.6;

      const popX = isMobilePortrait ? 0.0 : -0.95;
      const popY = isMobilePortrait ? 2.52 : 2.15;
      const popZ = -3.35;

      tile.position.set(
        THREE.MathUtils.lerp(baseX, popX, u.popMix),
        THREE.MathUtils.lerp(u.baseY, popY, u.popMix),
        THREE.MathUtils.lerp(baseZ, popZ, u.popMix)
      );
      tile.rotation.y = THREE.MathUtils.lerp(-relA * 0.92, isMobilePortrait ? 0.0 : 0.14, u.popMix);
      const scale = THREE.MathUtils.lerp(1, isMobilePortrait ? 1.66 : 2.38, u.popMix);
      tile.scale.set(scale, scale, scale);

      const dimFactor = this.selectedTile && !isSelected ? 0.30 : 1.0;
      u.photoMat.opacity += (dimFactor - u.photoMat.opacity) * Math.min(1, dt * 6);
    }

    if (this.isSweeping) {
      this.sweepTimer += dt;
      const p = Math.min(1, this.sweepTimer / 1.85);
      const ease = 1 - Math.pow(1 - p, 3);
      const endX = isMobilePortrait ? 0.08 : 0.92;
      const endY = isMobilePortrait ? 1.70 : 1.66;
      const endZ = isMobilePortrait ? 4.35 : 3.28;
      this.camPos.set(
        THREE.MathUtils.lerp(isMobilePortrait ? 2.6 : 6.4, endX, ease),
        THREE.MathUtils.lerp(isMobilePortrait ? 3.8 : 4.6, endY, ease),
        THREE.MathUtils.lerp(isMobilePortrait ? 7.2 : 7.8, endZ, ease)
      );
      this.camLook.set(
        THREE.MathUtils.lerp(-0.4, isMobilePortrait ? 0.0 : -0.18, ease),
        THREE.MathUtils.lerp(2.4, isMobilePortrait ? 1.85 : 1.78, ease),
        THREE.MathUtils.lerp(-4.5, -4.5, ease)
      );
      if (p >= 1) this.isSweeping = false;
    } else if (this.selectedTile) {
      const targetPos = isMobilePortrait
        ? new THREE.Vector3(0.0, 2.04, 4.25)
        : new THREE.Vector3(1.12, 1.62, 3.38);
      const targetLook = isMobilePortrait
        ? new THREE.Vector3(0.0, 2.22, -3.35)
        : new THREE.Vector3(-0.38, 1.92, -3.3);
      this.camPos.lerp(targetPos, Math.min(1, dt * 4.5));
      this.camLook.lerp(targetLook, Math.min(1, dt * 4.5));
    } else {
      const baseCamX = isMobilePortrait ? 0.08 : 0.92;
      const baseCamY = isMobilePortrait ? 1.70 : 1.66;
      const baseCamZ = isMobilePortrait ? 4.35 : 3.28;
      const lookXTarget = isMobilePortrait ? 0.0 : -0.18;
      this.camPos.lerp(new THREE.Vector3(baseCamX + this.pointer.x * 0.22, baseCamY + this.pointer.y * 0.12, baseCamZ), Math.min(1, dt * 4));
      this.camLook.lerp(new THREE.Vector3(lookXTarget, 1.82, -4.5), Math.min(1, dt * 4));
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Real-time cursor-tracked HD Minh Quoc from trimmed left/right turning videos
    this.smoothPointer.x += (this.pointer.x - this.smoothPointer.x) * (1 - Math.exp(-dt * 10));
    this.smoothPointer.y += (this.pointer.y - this.smoothPointer.y) * (1 - Math.exp(-dt * 10));

    const lookX = THREE.MathUtils.clamp(
      this.selectedTile ? (isMobilePortrait ? 0.0 : -0.45) : this.smoothPointer.x,
      -1,
      1
    );

    if (this.turnRig) {
      // Hysteresis around center (|lookX| < 0.04) avoids double-face flicker across seam
      if (lookX < -0.04) this.turnSide = 'left';
      else if (lookX > 0.04) this.turnSide = 'right';

      const frames = this.turnSide === 'left' ? this.turnRig.leftFrames : this.turnRig.rightFrames;
      // left: -1 -> frame[0] (far left), 0 -> frame[last] (center-left)
      // right: 0 -> frame[0] (center-right), +1 -> frame[last] (far right)
      const norm = this.turnSide === 'left'
        ? THREE.MathUtils.clamp(1 + lookX, 0, 1)
        : THREE.MathUtils.clamp(lookX, 0, 1);

      const fPos = norm * (frames.length - 1);
      const idxA = Math.floor(fPos);
      const idxB = Math.min(frames.length - 1, idxA + 1);
      this.charUniforms.uTexA.value = frames[idxA];
      this.charUniforms.uTexB.value = frames[idxB];
      this.charUniforms.uMix.value = fPos - idxA;
      this.charUniforms.uReady.value = 1;
    }

    // Subtle 3D posture & breathing synced with camera, cursor & scroll momentum
    const breathY = Math.sin(t * 2.1) * 0.008;
    const walkBob = Math.abs(Math.sin(t * 7.2)) * Math.min(1, Math.abs(scrollVel) * 0.65) * 0.022;
    const charScale = isMobilePortrait ? 0.80 : 1.0;
    const charX = isMobilePortrait ? 0.05 : this.charBasePos.x;
    const charY = isMobilePortrait ? 0.78 : this.charBasePos.y;
    this.characterMesh.scale.set(charScale, charScale, 1);
    this.characterMesh.position.set(
      charX + THREE.MathUtils.clamp(scrollVel * 0.04, -0.06, 0.06),
      charY + breathY + walkBob,
      this.charBasePos.z
    );
    this.characterMesh.rotation.y = THREE.MathUtils.clamp(-lookX * 0.14 - scrollVel * 0.05, -0.24, 0.24);
    this.characterMesh.rotation.z = THREE.MathUtils.clamp(-scrollVel * 0.025, -0.05, 0.05);
    this.charShadow.position.x = this.characterMesh.position.x;

    this.dust.rotation.y = t * 0.02;
    this.composer.render();
  };
}
