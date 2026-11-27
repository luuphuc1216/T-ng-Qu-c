import * as THREE from 'three';

/**
 * HD Photorealistic 3D Cinema Meadow Scene (Video 1 aesthetic)
 * - Uses `assets/hd/meadow-day.jpg` at rest with live wind shimmer & Day <-> Starry Night GLSL shader
 * - Clicking "Bước vào Bảo tàng ký ức" crossfades seamlessly into silent HD video `assets/hd/minhquoc-enter.mp4`
 *   where Minh Quoc sits up, runs across the grass, and steps straight into the glowing stone portal!
 */
export class Meadow3DScene {
  constructor(canvas, { onEnterComplete }) {
    this.canvas = canvas;
    this.onEnterComplete = onEnterComplete;
    this.active = true;

    this.nightTarget = 0;
    this.nightMix = 0;
    this.pointer = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);

    this.boyState = 'lying'; // 'lying' | 'running' | 'inside'
    this.seqTime = 0;
    this.videoMix = 0;
    this.clock = new THREE.Clock();

    this.initRenderer();
    this.initScene();
    this.setupEnterVideo();
    this.buildHDMeadowBackdrop();
    this.buildDriftingSeeds();
    this.bindEvents();
    this.animate();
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
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1220');
    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 60);
    this.camera.position.set(0, 1.35, 5.2);
    this.camera.lookAt(0, 1.05, 0);

    this.hemiLight = new THREE.HemisphereLight(0xfff5de, 0x455336, 1.4);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff2d2, 1.65);
    this.sunLight.position.set(5, 8, 4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.sunLight);
  }

  buildHDMeadowBackdrop() {
    const loader = new THREE.TextureLoader();
    const dayTex = loader.load('./assets/hd/meadow-day.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.uniforms.uImgAspect.value = tex.image.width / tex.image.height;
    });

    this.uniforms = {
      uTex: { value: dayTex },
      uVideoTex: { value: this.videoTex },
      uVideoMix: { value: 0 },
      uPortalGlow: { value: 0 },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uZoom: { value: 1.035 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uViewAspect: { value: window.innerWidth / window.innerHeight },
      uImgAspect: { value: 16 / 9 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uTex;
        uniform sampler2D uVideoTex;
        uniform float uVideoMix;
        uniform float uPortalGlow;
        uniform float uTime;
        uniform float uNight;
        uniform float uZoom;
        uniform vec2 uPan;
        uniform float uViewAspect;
        uniform float uImgAspect;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float starLayer(vec2 uv, float scale, float density) {
          vec2 gv = fract(uv * scale) - 0.5;
          vec2 id = floor(uv * scale);
          float n = hash(id);
          if (n < density) return 0.0;
          vec2 offs = vec2(hash(id + 3.1) - 0.5, hash(id + 7.7) - 0.5) * 0.55;
          vec2 d = gv - offs;
          float dist = length(d);
          float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + n * 4.0) + n * 25.0);
          float flare = exp(-dist * 26.0) + exp(-abs(d.x) * 48.0) * exp(-abs(d.y) * 14.0) * 0.65
                      + exp(-abs(d.y) * 48.0) * exp(-abs(d.x) * 14.0) * 0.65;
          return flare * twinkle;
        }

        void main() {
          vec2 uv = vUv - 0.5;
          if (uViewAspect > uImgAspect) {
            uv.y *= uImgAspect / uViewAspect;
          } else {
            uv.x *= uViewAspect / uImgAspect;
          }
          uv = uv / uZoom + 0.5 + uPan;

          float boyProtect = smoothstep(0.14, 0.30, length((uv - vec2(0.66, 0.35)) * vec2(0.85, 1.3)));
          float grassZone = smoothstep(0.45, 0.08, uv.y);
          float breeze = sin(uTime * 1.65 + uv.x * 22.0 + uv.y * 10.0) * 0.0024;
          vec2 sampleUv = clamp(uv + vec2(breeze * grassZone * boyProtect, 0.0), 0.001, 0.999);

          vec3 stillCol = texture2D(uTex, sampleUv).rgb;
          vec3 videoCol = texture2D(uVideoTex, clamp(uv, 0.001, 0.999)).rgb;
          vec3 dayCol = mix(stillCol, videoCol, uVideoMix);

          vec2 portalCenter = vec2(0.193, 0.635);
          float portalDist = length((uv - portalCenter) * vec2(1.15, 0.72));
          float isPortalCore = 1.0 - smoothstep(0.05, 0.11, portalDist);
          float portalHalo = exp(-portalDist * 4.8);

          float skyBlue = smoothstep(0.02, 0.16, dayCol.b - dayCol.r * 0.72);
          float isSky = smoothstep(0.42, 0.62, uv.y) * max(skyBlue, smoothstep(0.70, 0.92, dot(dayCol, vec3(0.33))) * 0.65);
          isSky *= (1.0 - isPortalCore);

          vec3 nightSky = mix(vec3(0.13, 0.15, 0.30), vec3(0.035, 0.055, 0.13), smoothstep(0.48, 0.96, uv.y));
          float stars = starLayer(uv, 18.0, 0.84) + starLayer(uv + 0.37, 29.0, 0.90) * 0.7;
          nightSky += vec3(1.0, 0.96, 0.84) * stars * 0.85;

          vec3 nightGround = dayCol * vec3(0.32, 0.38, 0.56) + vec3(0.02, 0.03, 0.07);
          nightGround += vec3(1.0, 0.78, 0.42) * portalHalo * 0.46;

          vec3 nightCol = mix(nightGround, nightSky, isSky);
          nightCol = mix(nightCol, vec3(1.0, 0.93, 0.76), isPortalCore * 0.92);

          vec3 finalCol = mix(dayCol, nightCol, uNight);
          finalCol = mix(finalCol, vec3(1.0, 0.976, 0.925), uPortalGlow * 0.85);

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.renderOrder = -10;
    this.scene.add(quad);
  }

  buildDriftingSeeds() {
    const count = 65;
    const pos = new Float32Array(count * 3);
    this.seedSpeeds = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9.5;
      pos[i * 3 + 1] = Math.random() * 3.8;
      pos[i * 3 + 2] = Math.random() * 1.5;
      this.seedSpeeds.push({
        vx: 0.25 + Math.random() * 0.35,
        vy: 0.05 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.seeds = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.048, color: 0xfff8e6, transparent: true, opacity: 0.65 })
    );
    this.scene.add(this.seeds);
  }

  setupEnterVideo() {
    const video = document.createElement('video');
    video.src = './assets/hd/minhquoc-enter.mp4';
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.playsInline = true;
    video.preload = 'auto';
    video.loop = false;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    this.enterVideo = video;

    this.videoTex = new THREE.VideoTexture(video);
    this.videoTex.colorSpace = THREE.SRGBColorSpace;
    this.videoTex.minFilter = THREE.LinearFilter;
    this.videoTex.magFilter = THREE.LinearFilter;
    this.videoTex.generateMipmaps = false;
  }

  setActive(val) {
    const wasActive = this.active;
    this.active = val;
    if (val && !wasActive) {
      this.clock.getDelta();
      this.animate();
    }
  }

  setNightMode(isNight) {
    this.nightTarget = isNight ? 1 : 0;
  }

  triggerEnterMuseum() {
    if (this.boyState !== 'lying') return;
    this.boyState = 'running';
    this.seqTime = 0;
    this.videoMix = 0;
    document.body.classList.add('is-transitioning');

    this.enterVideo.muted = true;
    this.enterVideo.volume = 0;
    this.enterVideo.currentTime = 0;
    this.enterVideo.playbackRate = 1.45;
    this.enterVideo.play().catch(() => {});
  }

  resetToMeadow() {
    this.boyState = 'lying';
    this.seqTime = 0;
    this.videoMix = 0;
    this.enterVideo.pause();
    try {
      this.enterVideo.currentTime = 0;
    } catch {
      // Ignore if metadata not loaded yet
    }
    this.uniforms.uVideoMix.value = 0;
    this.uniforms.uPortalGlow.value = 0;
    this.uniforms.uZoom.value = 1.035;
    this.uniforms.uPan.value.set(0, 0);
    document.body.classList.remove('is-transitioning');
    document.getElementById('portal-flash')?.classList.remove('is-active');
    this.setActive(true);
  }

  bindEvents() {
    window.addEventListener('pointermove', (e) => {
      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    });

    window.addEventListener('resize', () => {
      const aspect = window.innerWidth / window.innerHeight;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.uniforms.uViewAspect.value = aspect;
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  animate = () => {
    if (!this.active) return;
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.nightMix += (this.nightTarget - this.nightMix) * Math.min(1, dt * 2.4);
    this.uniforms.uNight.value = this.nightMix;
    this.uniforms.uTime.value = elapsed;
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.4, 0.6, this.nightMix);
    this.sunLight.intensity = THREE.MathUtils.lerp(1.65, 0.55, this.nightMix);

    const sArr = this.seeds.geometry.attributes.position.array;
    for (let i = 0; i < this.seedSpeeds.length; i++) {
      const sp = this.seedSpeeds[i];
      sArr[i * 3] += sp.vx * dt;
      sArr[i * 3 + 1] += Math.sin(elapsed * 1.3 + sp.phase) * 0.1 * dt + sp.vy * dt;
      if (sArr[i * 3] > 5) sArr[i * 3] = -5;
      if (sArr[i * 3 + 1] > 4.2) sArr[i * 3 + 1] = 0.0;
    }
    this.seeds.geometry.attributes.position.needsUpdate = true;

    if (this.boyState === 'lying') {
      this.smoothPointer.lerp(this.pointer, Math.min(1, dt * 3.5));
      this.uniforms.uVideoMix.value = 0;
      this.uniforms.uPortalGlow.value = 0;
      this.uniforms.uZoom.value = 1.035;
      this.uniforms.uPan.value.set(
        -this.smoothPointer.x * 0.012,
        this.smoothPointer.y * 0.008
      );
    } else if (this.boyState === 'running') {
      this.seqTime += dt;

      // Crossfade from static meadow backdrop into silent running video once decoded
      if (this.enterVideo.readyState >= 2) {
        this.videoMix = Math.min(1, this.videoMix + dt * 2.6);
      }
      this.uniforms.uVideoMix.value = this.videoMix;
      this.uniforms.uPan.value.lerp(new THREE.Vector2(0, 0), Math.min(1, dt * 5.0));

      const vt = this.enterVideo.currentTime || 0;
      const enterProgress = Math.min(1, Math.max(vt / 9.0, this.seqTime / 6.8));
      const finalPush = Math.max(0, (enterProgress - 0.86) / 0.14);

      this.uniforms.uZoom.value = THREE.MathUtils.lerp(1.035, 1.0, Math.min(1, this.seqTime / 0.5)) + finalPush * 0.14;
      this.uniforms.uPortalGlow.value = finalPush;

      if (vt >= 8.2 || this.seqTime >= 6.0) {
        document.getElementById('portal-flash')?.classList.add('is-active');
      }
      if (vt >= 9.0 || this.enterVideo.ended || this.seqTime >= 6.8) {
        this.boyState = 'inside';
        this.enterVideo.pause();
        this.setActive(false);
        this.onEnterComplete?.();
      }
    }

    this.renderer.render(this.scene, this.camera);
  };
}
