/**
 * Journey Map (Vietnam -> Herne, NRW) & Interactive Germany Bucket List (Phase 6)
 * - Highlights Herne (North Rhine-Westphalia) as Minh Quoc's home base in Germany
 * - Clickable city pins on a stylized Germany map
 * - Interactive Bucket List with progress bar + custom item composer (persisted in localStorage)
 */

const BUCKET_KEY = 'minhquoc_bucket_list_v1';

const GERMANY_CITIES = [
  {
    id: 'herne',
    name: 'Herne (NRW)',
    badge: '★ ĐIỂM ĐẾN CHÍNH · NHÀ MỚI',
    x: 112,
    y: 222,
    isHome: true,
    note: 'Thành phố yên bình ngay trung tâm vùng Ruhr (Nordrhein-Westfalen), đi tàu rất nhanh sang Bochum, Dortmund, Essen và Düsseldorf.',
  },
  {
    id: 'koeln',
    name: 'Köln (Cologne)',
    badge: 'CÁCH HERNE ~1H TÀU',
    x: 102,
    y: 266,
    note: 'Nổi tiếng với Nhà thờ lớn Kölner Dom sừng sững ngay cửa ga trung tâm, cầu khóa tình yêu Hohenzollern và chợ Giáng sinh lung linh.',
  },
  {
    id: 'hamburg',
    name: 'Hamburg',
    badge: 'PHƯƠNG BẮC NƯỚC ĐỨC',
    x: 196,
    y: 96,
    note: 'Thành phố cảng sôi động với khu kho gạch đỏ Speicherstadt, nhà hát Elbphilharmonie và không khí biển mát lành.',
  },
  {
    id: 'berlin',
    name: 'Berlin',
    badge: 'THỦ ĐÔ NƯỚC ĐỨC',
    x: 312,
    y: 158,
    note: 'Cổng Brandenburg, Bức tường Berlin (East Side Gallery), bảo tàng lịch sử và nhịp sống trẻ trung đa văn hóa.',
  },
  {
    id: 'heidelberg',
    name: 'Heidelberg',
    badge: 'PHỐ CỔ THƠ MỘNG',
    x: 146,
    y: 344,
    note: 'Thành phố đại học cổ kính với lâu đài đỏ trên triền đồi và cây cầu đá bắc qua dòng sông Neckar êm đềm.',
  },
  {
    id: 'muenchen',
    name: 'München (Munich)',
    badge: 'MIỀN NAM · BAVARIA',
    x: 258,
    y: 416,
    note: 'Cửa ngõ tới dãy núi Alps, lâu đài cổ tích Neuschwanstein, công viên Englischer Garten và sân Allianz Arena.',
  },
];

const DEFAULT_BUCKET = [
  {
    id: 'bl-herne',
    title: 'Dạo phố & check-in ngày đầu tại Herne (NRW)',
    meta: 'Herne · Điểm khởi đầu',
    done: false,
  },
  {
    id: 'bl-dortmund',
    title: 'Xem một trận Bundesliga ngay sân Dortmund / vùng Ruhr',
    meta: 'Cách Herne ~20 phút đi tàu',
    done: false,
  },
  {
    id: 'bl-koeln',
    title: 'Ngắm Nhà thờ Kölner Dom bên bờ sông Rhine',
    meta: 'Köln · Chuyến đi cuối tuần đầu tiên',
    done: false,
  },
  {
    id: 'bl-snow',
    title: 'Đón đợt tuyết rơi đầu mùa trên đất Đức',
    meta: 'Mùa đông châu Âu',
    done: false,
  },
  {
    id: 'bl-xmas',
    title: 'Đi chợ Giáng sinh (Weihnachtsmarkt) uống cacao nóng',
    meta: 'Tháng 12 · Không khí lễ hội',
    done: false,
  },
  {
    id: 'bl-berlin',
    title: 'Chụp ảnh trước Cổng Brandenburg ở Berlin',
    meta: 'Berlin · Cột mốc thủ đô',
    done: false,
  },
  {
    id: 'bl-cook',
    title: 'Tự nấu một bữa cơm Việt thật ngon ở nhà mới tại Herne',
    meta: 'Chống nhớ nhà',
    done: false,
  },
  {
    id: 'bl-home',
    title: 'Gửi ảnh về khung 09 Bảo tàng & hẹn ngày bay về ăn lẩu',
    meta: 'Herne ↔ Việt Nam',
    done: false,
  },
];

export class JourneyMapController {
  constructor() {
    this.root = document.getElementById('map-view');
    this.cityButtons = Array.from(document.querySelectorAll('[data-city-id]'));
    this.cityBadgeEl = document.getElementById('map-city-badge');
    this.cityTitleEl = document.getElementById('map-city-title');
    this.cityDescEl = document.getElementById('map-city-desc');

    this.listEl = document.getElementById('bucket-list-items');
    this.progressFillEl = document.getElementById('bucket-progress-fill');
    this.progressTextEl = document.getElementById('bucket-progress-text');
    this.addForm = document.getElementById('bucket-add-form');
    this.addInput = document.getElementById('bucket-add-input');

    this.selectedCityId = 'herne';
    this.items = this.loadItems();

    this.bindEvents();
  }

  loadItems() {
    try {
      const raw = localStorage.getItem(BUCKET_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_BUCKET.map(i => ({ ...i }));
  }

  saveItems() {
    try {
      localStorage.setItem(BUCKET_KEY, JSON.stringify(this.items));
    } catch {
      // ignore
    }
  }

  bindEvents() {
    document.getElementById('btn-close-map')?.addEventListener('click', () => this.close());
    document.getElementById('map-backdrop')?.addEventListener('click', () => this.close());

    for (const btn of this.cityButtons) {
      btn.addEventListener('click', () => {
        this.selectedCityId = btn.dataset.cityId;
        this.renderCityInfo();
      });
    }

    this.addForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = this.addInput?.value.trim();
      if (!title) return;
      this.items.unshift({
        id: `bl-${Date.now()}`,
        title,
        meta: 'Mục tiêu tự thêm · Đức',
        done: false,
      });
      this.saveItems();
      if (this.addInput) this.addInput.value = '';
      this.renderBucketList();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.root && !this.root.hidden) {
        this.close();
      }
    });
  }

  open() {
    if (!this.root) return;
    this.root.hidden = false;
    this.renderCityInfo();
    this.renderBucketList();
  }

  close() {
    if (this.root) this.root.hidden = true;
  }

  renderCityInfo() {
    const city = GERMANY_CITIES.find(c => c.id === this.selectedCityId) || GERMANY_CITIES[0];
    for (const btn of this.cityButtons) {
      btn.classList.toggle('is-selected', btn.dataset.cityId === city.id);
    }
    if (this.cityBadgeEl) this.cityBadgeEl.textContent = city.badge;
    if (this.cityTitleEl) this.cityTitleEl.textContent = city.name;
    if (this.cityDescEl) this.cityDescEl.textContent = city.note;
  }

  renderBucketList() {
    const doneCount = this.items.filter(i => i.done).length;
    const total = this.items.length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

    if (this.progressFillEl) this.progressFillEl.style.width = `${pct}%`;
    if (this.progressTextEl) {
      this.progressTextEl.textContent = `Đã hoàn thành ${doneCount} / ${total} cột mốc (${pct}%)`;
    }

    if (!this.listEl) return;
    this.listEl.innerHTML = '';

    this.items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bucket-item glass-surface${item.done ? ' is-done' : ''}`;
      btn.setAttribute('aria-pressed', String(item.done));
      btn.innerHTML = `
        <span class="food-check">${item.done ? '✓' : ''}</span>
        <div class="food-text">
          <strong>${this.escapeHtml(item.title)}</strong>
          <span>${this.escapeHtml(item.meta)}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        item.done = !item.done;
        this.saveItems();
        this.renderBucketList();
      });
      this.listEl.appendChild(btn);
    });
  }

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
