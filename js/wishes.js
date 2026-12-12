import { SUPABASE_CONFIG, isSupabaseConfigured, getSupabaseHeaders } from './supabaseConfig.js';

/**
 * Encrypted Secret Wishes Controller (Phase 3)
 * - Encrypts message body client-side using WebCrypto PBKDF2 + AES-GCM 256-bit (key derived from sender's MK pass)
 * - Verifies password via salted SHA-256 hash; never stores plaintext passwords anywhere
 * - Syncs with Supabase REST API when configured, and falls back to encrypted local Demo mode when keys are empty
 */

const LOCAL_STORAGE_KEY = 'minhquoc_wishes_v2';
const LEGACY_STORAGE_KEYS = ['minhquoc_wishes_v1', 'minhquoc_museum_wishes_v1'];

const WAX_LABELS = {
  '#C93428': 'Đỏ số 7',
  '#E5A95C': 'Vàng mật ong',
  '#4A77A8': 'Xanh trời Âu',
  '#7D629E': 'Tím oải hương',
};

const DEMO_SEEDS = [
  {
    sender_name: 'Lưu Phúc',
    hint: 'Số áo bóng đá yêu thích của Quốc (ví dụ: ronaldo7)',
    pass: 'ronaldo7',
    wax_color: '#C93428',
    created_at: '2026-11-26T14:20:00Z',
    message:
      'Quốc ơi, chúc mừng cậu chính thức mở ra hành trình mới tại Đức! Xa nhà nửa vòng trái đất nhưng nhớ lúc nào mệt hay nhớ Việt Nam thì mở trang web này lên nghe lại bài hát cũ, xem lại đống ảnh tụi mình nha. Chân cứng đá mềm, giữ mãi tinh thần số 7 không bỏ cuộc!',
  },
];

function bufToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bufToHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(lenBytes = 8) {
  const arr = new Uint8Array(lenBytes);
  crypto.getRandomValues(arr);
  return bufToHex(arr.buffer);
}

async function sha256Hex(text) {
  const enc = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', enc);
  return bufToHex(digest);
}

async function deriveAesKey(password, saltStr) {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltStr),
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptWish({ sender_name, hint, wax_color, pass, message, image, created_at }) {
  const pass_salt = randomHex(8);
  const pass_hash = await sha256Hex(`${pass_salt}:${pass}`);
  const ivBytes = new Uint8Array(12);
  crypto.getRandomValues(ivBytes);
  const key = await deriveAesKey(pass, pass_salt);
  const payload = JSON.stringify({ text: message, image: image || '' });
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    new TextEncoder().encode(payload)
  );
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : randomHex(12),
    sender_name,
    hint: hint || '',
    wax_color: wax_color || '#C93428',
    pass_salt,
    pass_hash,
    iv: bufToBase64(ivBytes.buffer),
    ciphertext: bufToBase64(cipherBuf),
    created_at: created_at || new Date().toISOString(),
  };
}

export async function decryptWish(record, passAttempt) {
  const candidateHash = await sha256Hex(`${record.pass_salt}:${passAttempt}`);
  if (candidateHash !== record.pass_hash) return null;
  const key = await deriveAesKey(passAttempt, record.pass_salt);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBuf(record.iv) },
    key,
    base64ToBuf(record.ciphertext)
  );
  const plain = new TextDecoder().decode(plainBuf);
  try {
    const parsed = JSON.parse(plain);
    if (parsed && typeof parsed.text === 'string') {
      return { text: parsed.text, image: parsed.image || '' };
    }
  } catch {
    // Legacy plaintext format
  }
  return { text: plain, image: '' };
}

async function getOrCreateLuuPhucSeed() {
  const SEED_CACHE_KEY = 'minhquoc_luuphuc_seed_v2';
  try {
    const cached = localStorage.getItem(SEED_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.ciphertext && parsed.pass_hash) return parsed;
    }
  } catch {
    // Re-generate below
  }
  const seed = await encryptWish(DEMO_SEEDS[0]);
  try {
    localStorage.setItem(SEED_CACHE_KEY, JSON.stringify(seed));
  } catch {
    // Ignore
  }
  return seed;
}

const SUPABASE_FETCH_TIMEOUT_MS = 18000;
const MAX_COMPRESSED_IMAGE_CHARS = 420000;

async function fetchWithTimeout(url, options = {}, timeoutMs = SUPABASE_FETCH_TIMEOUT_MS) {
  if (typeof AbortController === 'undefined') {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function formatSaveWishError(err) {
  const msg = String(err?.message || '');
  if (err?.name === 'AbortError') {
    return 'Kết nối tới máy chủ lưu thư bị quá thời gian. Vui lòng thử lại nhé!';
  }
  if (/failed to fetch|networkerror|load failed/i.test(msg)) {
    return 'Không kết nối được tới máy chủ lưu thư (mạng yếu hoặc máy chủ đang khởi động lại). Vui lòng thử gửi lại sau vài giây!';
  }
  if (/413|payload too large|too large/i.test(msg)) {
    return 'Ảnh đính kèm hơi nặng — bạn hãy thử chọn ảnh khác nhẹ hơn nhé!';
  }
  return msg || 'Lỗi không xác định khi lưu thư.';
}

export async function loadEncryptedWishes() {
  try {
    // Clear obsolete test/v1 storage keys so only Lưu Phúc + real wishes remain
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(oldKey);
    }
  } catch {
    // Ignore
  }

  if (isSupabaseConfigured()) {
    try {
      const endpoint = `${SUPABASE_CONFIG.url.replace(/\/$/, '')}/rest/v1/${SUPABASE_CONFIG.table}?select=*&order=created_at.desc`;
      const res = await fetchWithTimeout(
        endpoint,
        { headers: getSupabaseHeaders() },
        10000
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          if (rows.some((r) => r.sender_name === 'Lưu Phúc')) return rows;
          const luuPhucSeed = await getOrCreateLuuPhucSeed();
          return [...rows, luuPhucSeed];
        }
      }
    } catch {
      // Fall back to local encrypted store
    }
  }

  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // re-seed below
    }
  }

  const seeded = [await getOrCreateLuuPhucSeed()];
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function compressWishImage(file, maxEdge = 960, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Vui lòng chọn tệp hình ảnh hợp lệ.'));
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const encodeAt = (edge, q) => {
          const scale = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          return canvas.toDataURL('image/jpeg', q);
        };

        let dataUrl = encodeAt(maxEdge, quality);
        if (dataUrl.length > MAX_COMPRESSED_IMAGE_CHARS) {
          dataUrl = encodeAt(Math.min(maxEdge, 820), 0.72);
        }
        if (dataUrl.length > MAX_COMPRESSED_IMAGE_CHARS) {
          dataUrl = encodeAt(680, 0.64);
        }

        URL.revokeObjectURL(objUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('Không thể đọc ảnh này.'));
    };
    img.src = objUrl;
  });
}

export function formatViDate(iso) {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return 'Hôm nay';
  }
}

export class WishesController {
  constructor({ onWishSubmitted, onWishUnlocked } = {}) {
    this.onWishSubmitted = onWishSubmitted;
    this.onWishUnlocked = onWishUnlocked;
    this.wishes = [];
    this.unlockedIds = new Set();
    this.activeWish = null;
    this.useCloud = isSupabaseConfigured();
    this.pendingPhotoDataUrl = '';
    this.pendingPhotoName = '';

    this.root = document.getElementById('wishes-view');
    this.grid = document.getElementById('wishes-grid');
    this.countEl = document.getElementById('wishes-count');

    // Unlock modal elements
    this.unlockModal = document.getElementById('wish-unlock-modal');
    this.unlockBox = document.getElementById('wish-envelope-stage');
    this.unlockSender = document.getElementById('unlock-sender');
    this.unlockHint = document.getElementById('unlock-hint');
    this.unlockForm = document.getElementById('wish-unlock-form');
    this.unlockInput = document.getElementById('wish-pass-input');
    this.unlockError = document.getElementById('wish-pass-error');
    this.unlockSeal = document.getElementById('unlock-wax-seal');
    this.letterBody = document.getElementById('wish-letter-body');
    this.letterPhoto = document.getElementById('wish-letter-photo');
    this.letterDate = document.getElementById('wish-letter-date');
    this.letterSign = document.getElementById('wish-letter-sign');
    this.togglePassEye = document.getElementById('btn-toggle-pass-eye');

    // Compose modal elements
    this.composeModal = document.getElementById('wish-compose-modal');
    this.composeForm = document.getElementById('wish-compose-form');
    this.composeStatus = document.getElementById('compose-status');
    this.photoInput = document.getElementById('compose-photo');
    this.photoDropBtn = document.getElementById('btn-pick-compose-photo');
    this.photoPreview = document.getElementById('compose-photo-preview');
    this.photoPreviewImg = document.getElementById('compose-photo-img');
    this.photoPreviewName = document.getElementById('compose-photo-name');
    this.photoRemoveBtn = document.getElementById('btn-remove-compose-photo');

    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('btn-close-wishes')?.addEventListener('click', () => this.close());
    document.getElementById('wishes-backdrop')?.addEventListener('click', () => this.close());

    document.getElementById('btn-open-compose')?.addEventListener('click', () => this.openCompose());
    document.getElementById('btn-close-compose')?.addEventListener('click', () => this.closeCompose());
    document.getElementById('compose-backdrop')?.addEventListener('click', () => this.closeCompose());

    document.getElementById('btn-close-unlock')?.addEventListener('click', () => this.closeUnlock());
    document.getElementById('unlock-backdrop')?.addEventListener('click', () => this.closeUnlock());

    this.togglePassEye?.addEventListener('click', () => {
      if (!this.unlockInput) return;
      const isHidden = this.unlockInput.type === 'password';
      this.unlockInput.type = isHidden ? 'text' : 'password';
      this.togglePassEye.textContent = isHidden ? 'Ẩn' : 'Hiện';
    });

    this.unlockForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.activeWish) return;
      const attempt = this.unlockInput?.value ?? '';
      if (!attempt) return;

      const decoded = await decryptWish(this.activeWish, attempt).catch(() => null);
      if (decoded === null) {
        this.unlockError.textContent = 'Mật khẩu chưa đúng rồi — thử lại theo gợi ý nhé!';
        this.unlockBox?.classList.remove('is-shaking');
        void this.unlockBox?.offsetWidth;
        this.unlockBox?.classList.add('is-shaking');
        return;
      }

      this.unlockError.textContent = '';
      this.unlockedIds.add(this.activeWish.id);
      this.onWishUnlocked?.(this.activeWish.id, decoded);
      if (this.letterBody) this.letterBody.textContent = decoded.text;
      if (this.letterPhoto) {
        if (decoded.image) {
          this.letterPhoto.src = decoded.image;
          this.letterPhoto.hidden = false;
        } else {
          this.letterPhoto.removeAttribute('src');
          this.letterPhoto.hidden = true;
        }
      }
      if (this.letterDate) this.letterDate.textContent = formatViDate(this.activeWish.created_at);
      if (this.letterSign) this.letterSign.textContent = `— ${this.activeWish.sender_name}`;
      this.unlockBox?.classList.add('is-opened');
      this.renderGrid();
    });

    this.photoDropBtn?.addEventListener('click', () => this.photoInput?.click());
    this.photoRemoveBtn?.addEventListener('click', () => this.clearComposePhoto());

    this.photoInput?.addEventListener('change', async () => {
      const file = this.photoInput.files?.[0];
      if (file) await this.handlePhotoSelected(file);
    });

    this.photoDropBtn?.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.photoDropBtn.classList.add('is-dragover');
    });
    this.photoDropBtn?.addEventListener('dragleave', () => {
      this.photoDropBtn.classList.remove('is-dragover');
    });
    this.photoDropBtn?.addEventListener('drop', async (e) => {
      e.preventDefault();
      this.photoDropBtn.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) await this.handlePhotoSelected(file);
    });

    this.composeForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sender_name = document.getElementById('compose-name')?.value.trim();
      const pass = document.getElementById('compose-pass')?.value;
      const hint = document.getElementById('compose-hint')?.value.trim();
      const message = document.getElementById('compose-message')?.value.trim();
      const wax_color = document.querySelector('input[name="wax_color"]:checked')?.value || '#C93428';
      const image = this.pendingPhotoDataUrl || '';

      if (!sender_name || !pass || !message) return;

      const submitBtn = this.composeForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (this.composeStatus) this.composeStatus.textContent = 'Đang mã hóa và niêm phong lá thư...';

      try {
        const record = await encryptWish({ sender_name, hint, wax_color, pass, message, image });
        const saved = await this.saveWish(record);
        this.onWishSubmitted?.(saved);

        this.composeForm.reset();
        this.clearComposePhoto();
        this.closeCompose();
        this.renderGrid();
      } catch (err) {
        if (this.composeStatus) {
          this.composeStatus.textContent = `Không thể gửi thư: ${formatSaveWishError(err)}`;
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!this.unlockModal?.hidden) this.closeUnlock();
      else if (!this.composeModal?.hidden) this.closeCompose();
      else if (!this.root?.hidden) this.close();
    });
  }

  async open() {
    if (!this.root) return;
    this.root.hidden = false;
    await this.loadWishes();
    this.renderGrid();
  }

  close() {
    if (this.root) this.root.hidden = true;
  }

  async loadWishes() {
    this.wishes = await loadEncryptedWishes();
  }

  markWishUnlocked(wishId) {
    if (!wishId) return;
    this.unlockedIds.add(wishId);
    if (!this.root?.hidden) {
      this.renderGrid();
    }
  }

  async saveWish(record) {
    if (this.useCloud) {
      const endpoint = `${SUPABASE_CONFIG.url.replace(/\/$/, '')}/rest/v1/${SUPABASE_CONFIG.table}`;
      const body = JSON.stringify({
        sender_name: record.sender_name,
        hint: record.hint,
        wax_color: record.wax_color,
        pass_salt: record.pass_salt,
        pass_hash: record.pass_hash,
        iv: record.iv,
        ciphertext: record.ciphertext,
      });

      let lastErr = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetchWithTimeout(endpoint, {
            method: 'POST',
            headers: getSupabaseHeaders({
              'Content-Type': 'application/json',
              Prefer: 'return=representation',
            }),
            body,
          });
          if (!res.ok) {
            const msg = await res.text();
            const httpErr = new Error(msg || `HTTP ${res.status}`);
            if (res.status >= 500 && attempt === 0) {
              lastErr = httpErr;
              await new Promise((r) => window.setTimeout(r, 1200));
              continue;
            }
            throw httpErr;
          }
          const inserted = await res.json();
          const saved = inserted[0] ?? record;
          this.wishes.unshift(saved);
          return saved;
        } catch (err) {
          lastErr = err;
          const isTransient =
            err?.name === 'AbortError' ||
            /failed to fetch|networkerror|load failed/i.test(String(err?.message || ''));
          if (isTransient && attempt === 0) {
            await new Promise((r) => window.setTimeout(r, 1200));
            continue;
          }
          throw err;
        }
      }
      throw lastErr || new Error('Không thể lưu thư.');
    }

    this.wishes.unshift(record);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this.wishes));
    return record;
  }

  async handlePhotoSelected(file) {
    try {
      const dataUrl = await compressWishImage(file);
      this.pendingPhotoDataUrl = dataUrl;
      this.pendingPhotoName = file.name || 'anh-ky-niem.jpg';
      if (this.photoPreviewImg) this.photoPreviewImg.src = dataUrl;
      if (this.photoPreviewName) this.photoPreviewName.textContent = this.pendingPhotoName;
      if (this.photoPreview) this.photoPreview.hidden = false;
      if (this.photoDropBtn) this.photoDropBtn.hidden = true;
      if (this.composeStatus) this.composeStatus.textContent = '';
    } catch (err) {
      if (this.composeStatus) this.composeStatus.textContent = err.message;
    }
  }

  clearComposePhoto() {
    this.pendingPhotoDataUrl = '';
    this.pendingPhotoName = '';
    if (this.photoInput) this.photoInput.value = '';
    if (this.photoPreviewImg) this.photoPreviewImg.removeAttribute('src');
    if (this.photoPreview) this.photoPreview.hidden = true;
    if (this.photoDropBtn) this.photoDropBtn.hidden = false;
  }

  renderGrid() {
    if (this.countEl) {
      this.countEl.textContent = `${this.wishes.length} lá thư đã niêm phong`;
    }
    if (!this.grid) return;
    this.grid.innerHTML = '';

    this.wishes.forEach((wish) => {
      const isOpened = this.unlockedIds.has(wish.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `envelope-card glass-surface${isOpened ? ' is-unlocked' : ''}`;
      card.innerHTML = `
        <div class="env-flap-decor" aria-hidden="true"></div>
        <span class="env-wax-seal" style="--wax:${wish.wax_color || '#C93428'}" title="${WAX_LABELS[wish.wax_color] || 'Niêm phong'}">
          ${isOpened ? '🔓' : '🔒'}
        </span>
        <div class="env-content">
          <span class="env-date">${formatViDate(wish.created_at)}</span>
          <strong class="env-sender">${this.escapeHtml(wish.sender_name)}</strong>
          <span class="env-hint">${wish.hint ? `Gợi ý MK: ${this.escapeHtml(wish.hint)}` : 'Thư có mật khẩu riêng'}</span>
        </div>
        <span class="env-cta">${isOpened ? 'Mở đọc lại →' : 'Nhập MK mở thư →'}</span>
      `;
      card.addEventListener('click', () => this.openUnlock(wish));
      this.grid.appendChild(card);
    });
  }

  openUnlock(wish) {
    this.activeWish = wish;
    if (!this.unlockModal) return;

    this.unlockBox?.classList.remove('is-opened', 'is-shaking');
    if (this.unlockSender) this.unlockSender.textContent = `Thư từ ${wish.sender_name}`;
    if (this.unlockHint) {
      this.unlockHint.textContent = wish.hint
        ? `Gợi ý mật khẩu: ${wish.hint}`
        : 'Nhập đúng mật khẩu (MK pass) của người gửi để bóc niêm phong.';
    }
    if (this.unlockSeal) this.unlockSeal.style.setProperty('--wax', wish.wax_color || '#C93428');
    if (this.unlockInput) {
      this.unlockInput.value = '';
      this.unlockInput.type = 'password';
    }
    if (this.togglePassEye) this.togglePassEye.textContent = 'Hiện';
    if (this.unlockError) this.unlockError.textContent = '';

    this.unlockModal.hidden = false;
    window.setTimeout(() => this.unlockInput?.focus(), 60);
  }

  closeUnlock() {
    if (this.unlockModal) this.unlockModal.hidden = true;
    this.activeWish = null;
  }

  openCompose() {
    if (!this.composeModal) return;
    if (this.composeStatus) this.composeStatus.textContent = '';
    this.clearComposePhoto();
    this.composeModal.hidden = false;
    window.setTimeout(() => document.getElementById('compose-name')?.focus(), 60);
  }

  closeCompose() {
    if (this.composeModal) this.composeModal.hidden = true;
  }

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
