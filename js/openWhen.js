/**
 * Open When... 3D Flip Cards Jar (Phase 4)
 * - 6 heartfelt & humorous 3D flip cards for Minh Quoc in Germany
 * - Custom image/meme support (graceful SVG artwork fallback if no local photo set)
 * - Persists opened/read card state in localStorage
 */

const OPENED_KEY = 'minhquoc_openwhen_opened_v1';

function makeMemeFallback(bg1, bg2, emoji, caption) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220">
    <defs>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}" />
        <stop offset="100%" stop-color="${bg2}" />
      </linearGradient>
    </defs>
    <rect width="420" height="220" rx="16" fill="url(#m)" />
    <text x="210" y="102" text-anchor="middle" font-size="56">${emoji}</text>
    <text x="210" y="162" text-anchor="middle" font-family="Georgia,serif" font-size="18" fill="#FFF9EC">${caption}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const OPEN_WHEN_CARDS = [
  {
    id: 'ow-airport',
    tag: 'THẺ 01 · HẠ CÁNH',
    icon: '🛬',
    accent: '#4A77A8',
    title: 'Mở khi vừa đặt chân xuống sân bay Đức',
    message:
      'Chào mừng đến nước Đức! Hít một hơi thật sâu không khí châu Âu nhé. Mọi thứ ban đầu có thể hơi bỡ ngỡ từ bảng chỉ dẫn tiếng Đức đến cách mua vé tàu, nhưng cậu làm được hết. Nhớ nhắn cho gia đình và tụi mình ngay khi có Wi-Fi nhé!',
    image: '',
    fallbackArt: makeMemeFallback('#3B5F87', '#89B4D8', '🛬', 'Willkommen in Deutschland!'),
  },
  {
    id: 'ow-homesick',
    tag: 'THẺ 02 · NHỚ NHÀ',
    icon: '🍲',
    accent: '#C93428',
    title: 'Mở khi nhớ nhà & nhớ cơm Việt Nam',
    message:
      'Chiều bên đó tự nhiên thèm tô phở nóng, chén nước mắm hay tiếng xe cộ ngoài ngõ hả? Bật góc nhạc ở góc màn hình lên, mở lại Bảo tàng ký ức xem mấy tấm ảnh cũ, rồi gọi về cho tụi mình — dù lệch múi giờ vẫn luôn có người nghe máy!',
    image: '',
    fallbackArt: makeMemeFallback('#A83228', '#E5A95C', '🍜', 'Hẹn một nồi lẩu ngày trở về'),
  },
  {
    id: 'ow-winter',
    tag: 'THẺ 03 · MÙA ĐÔNG',
    icon: '❄️',
    accent: '#5C7FA3',
    title: 'Mở khi mùa đông ở Đức lạnh quá',
    message:
      '4 giờ chiều trời đã tối om và gió buốt ngoài cửa sổ đúng không? Nhớ mặc đủ ấm, quàng khăn, uống một cốc cacao nóng và nhớ rằng ở Việt Nam luôn có cả một hội bạn đang gửi năng lượng ấm áp sang cho số 7.',
    image: '',
    fallbackArt: makeMemeFallback('#223354', '#5A7BA6', '🧣', 'Giữ ấm nha chàng trai số 7'),
  },
  {
    id: 'ow-exam',
    tag: 'THẺ 04 · SAU KỲ THI',
    icon: '🎓',
    accent: '#4B7D66',
    title: 'Mở khi vừa thi xong (dù kết quả thế nào)',
    message:
      'Học tập và thi cử bằng tiếng Đức hoàn toàn không dễ chút nào. Dù bài thi hôm nay mượt mà hay hơi căng, việc cậu đứng trên giảng đường ở Đức và đi tới tận hôm nay đã là điều cực kỳ đáng tự hào rồi. Tự thưởng cho mình một bữa ngon đi nào!',
    image: '',
    fallbackArt: makeMemeFallback('#2F5D48', '#83B097', '🎉', 'Bạn làm tốt lắm rồi!'),
  },
  {
    id: 'ow-laugh',
    tag: 'THẺ 05 · GÓC MEME',
    icon: '😂',
    accent: '#E5A95C',
    title: 'Mở khi cần một lý do để bật cười',
    message:
      'Cấm buồn lâu quá 5 phút nha! Hãy nhớ lại những pha tấu hài bất hủ của cả nhóm và dáng ăn mừng SIUUU của Ronaldo mỗi khi làm được việc gì đó hay ho. (Mẹo: bạn có thể bỏ ảnh dìm thật vào memories/ và gắn vào js/openWhen.js bất cứ lúc nào!)',
    image: '',
    fallbackArt: makeMemeFallback('#B86D28', '#F2C16B', '🐐', 'SIUUU! Cười lên cái coi!'),
  },
  {
    id: 'ow-timezone',
    tag: 'THẺ 06 · HAI MÚI GIỜ',
    icon: '🌙',
    accent: '#7D629E',
    title: 'Mở khi tự hỏi tụi mình ở nhà đang làm gì',
    message:
      'Nhìn đồng hồ múi giờ đôi dưới trang chủ kìa: nếu Quốc đang chuẩn bị đi học buổi sáng ở Đức thì ở Việt Nam tụi mình đang ăn trưa hoặc chuẩn bị tan làm. Tuy khác khung giờ nhưng tụi mình vẫn luôn nhìn chung một bầu trời đó!',
    image: '',
    fallbackArt: makeMemeFallback('#2F284F', '#7D629E', '✨', 'Việt Nam ↔ Đức · Cùng một bầu trời'),
  },
];

export class OpenWhenController {
  constructor() {
    this.root = document.getElementById('openwhen-view');
    this.grid = document.getElementById('openwhen-grid');
    this.countEl = document.getElementById('openwhen-count');
    this.btnFlipAll = document.getElementById('btn-flip-all');

    this.flippedIds = new Set();
    this.openedIds = this.loadOpenedSet();

    this.bindEvents();
  }

  loadOpenedSet() {
    try {
      const raw = localStorage.getItem(OPENED_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  saveOpenedSet() {
    try {
      localStorage.setItem(OPENED_KEY, JSON.stringify([...this.openedIds]));
    } catch {
      // ignore storage errors
    }
  }

  bindEvents() {
    document.getElementById('btn-close-openwhen')?.addEventListener('click', () => this.close());
    document.getElementById('openwhen-backdrop')?.addEventListener('click', () => this.close());

    this.btnFlipAll?.addEventListener('click', () => {
      const allFlipped = this.flippedIds.size === OPEN_WHEN_CARDS.length;
      if (allFlipped) {
        this.flippedIds.clear();
      } else {
        OPEN_WHEN_CARDS.forEach((c) => {
          this.flippedIds.add(c.id);
          this.openedIds.add(c.id);
        });
        this.saveOpenedSet();
      }
      this.render();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.root && !this.root.hidden) {
        this.close();
      }
    });
  }

  open() {
    if (!this.root) return;
    // Always start with all cards face-down (úp) when opening the jar
    this.flippedIds.clear();
    this.root.hidden = false;
    this.render();
  }

  close() {
    if (this.root) this.root.hidden = true;
  }

  render() {
    if (this.countEl) {
      this.countEl.textContent = `Đã mở ${this.openedIds.size} / ${OPEN_WHEN_CARDS.length} thẻ`;
    }
    if (this.btnFlipAll) {
      this.btnFlipAll.textContent =
        this.flippedIds.size === OPEN_WHEN_CARDS.length ? 'Úp lại tất cả' : 'Lật tất cả thẻ';
    }
    if (!this.grid) return;

    this.grid.innerHTML = '';
    OPEN_WHEN_CARDS.forEach((card) => {
      const isFlipped = this.flippedIds.has(card.id);
      const isOpened = this.openedIds.has(card.id);

      const el = document.createElement('div');
      el.className = `ow-card-scene${isFlipped ? ' is-flipped' : ''}`;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', String(isFlipped));
      el.dataset.cardId = card.id;

      el.innerHTML = `
        <div class="ow-card-inner">
          <div class="ow-face ow-front glass-surface">
            <div class="ow-front-top">
              <span class="ow-tag">${card.tag}</span>
              <span class="ow-status">${isOpened ? '✓ Đã mở' : 'Chưa mở'}</span>
            </div>
            <div class="ow-icon-badge" style="--ow-accent:${card.accent}">${card.icon}</div>
            <h3 class="ow-title">${card.title}</h3>
            <span class="ow-flip-hint">Chạm để lật mở ↻</span>
          </div>

          <div class="ow-face ow-back">
            <div class="ow-back-art">
              <img src="${card.image || card.fallbackArt}" alt="${card.title}" />
            </div>
            <p class="ow-back-msg">${card.message}</p>
            <span class="ow-flip-hint">↻ Chạm để úp thẻ lại</span>
          </div>
        </div>
      `;

      const toggleCard = () => {
        const next = !this.flippedIds.has(card.id);
        if (next) {
          this.flippedIds.add(card.id);
          this.openedIds.add(card.id);
          this.saveOpenedSet();
        } else {
          this.flippedIds.delete(card.id);
        }
        el.classList.toggle('is-flipped', next);
        el.setAttribute('aria-pressed', String(next));
        const st = el.querySelector('.ow-status');
        if (st && next) st.textContent = '✓ Đã mở';
        if (this.countEl) {
          this.countEl.textContent = `Đã mở ${this.openedIds.size} / ${OPEN_WHEN_CARDS.length} thẻ`;
        }
        if (this.btnFlipAll) {
          this.btnFlipAll.textContent =
            this.flippedIds.size === OPEN_WHEN_CARDS.length ? 'Úp lại tất cả' : 'Lật tất cả thẻ';
        }
      };

      el.addEventListener('click', toggleCard);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCard();
        }
      });

      this.grid.appendChild(el);
    });
  }
}
