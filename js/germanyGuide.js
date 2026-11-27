/**
 * Germany Pocket Guide — Bí kíp sinh tồn ở Đức (Phase 5)
 * 4 tabs:
 * - phrases: Essential German phrases with phonetic Vietnamese readouts + Web Speech (de-DE) audio
 * - transit: DB Navigator, Gleis changes, Deutschlandticket, Ruhetag tips
 * - pfand: 0.25€ Pfandautomat bottle return + 4-bin waste sorting guide
 * - food: Interactive "Hẹn ngày về" Vietnamese food cravings checklist (saved in localStorage)
 */

const FOOD_KEY = 'minhquoc_food_cravings_v1';

const PHRASES = [
  {
    de: 'Hallo! Ich bin neu hier und lerne noch Deutsch.',
    vi: 'Chào bạn! Mình mới tới đây và vẫn đang học tiếng Đức.',
    phonetic: 'Ha-lô! Ích bin noi hia un le-nơ nóch Đoi-ch.',
  },
  {
    de: 'Entschuldigung, können Sie das bitte langsamer sagen?',
    vi: 'Xin lỗi, bạn nói lại chậm hơn một chút được không ạ?',
    phonetic: 'En-su-đi-gung, cơn-nần di đát-x bít-tơ lang-da-mơ da-gần?',
  },
  {
    de: 'Mit Karte, bitte. Brauche ich keinen Kassenbon.',
    vi: 'Mình trả bằng thẻ ạ. Không cần lấy hóa đơn đâu.',
    phonetic: 'Mít Ca-tơ, bít-tơ. Brao-khơ ích kai-nần Kát-sần-bon.',
  },
  {
    de: 'Entschuldigung, wo ist Gleis sieben?',
    vi: 'Cho mình hỏi sân ga (đường ray) số 7 ở đâu vậy?',
    phonetic: 'En-su-đi-gung, vô ít-xt Glai-x di-bần?',
  },
  {
    de: 'Einmal zum Mitnehmen, bitte!',
    vi: 'Cho mình gói mang về nhé!',
    phonetic: 'Ain-man tum Mít-nê-mần, bít-tơ!',
  },
  {
    de: 'Schönen Tag noch! Tschüss!',
    vi: 'Chúc một ngày tốt lành nhé! Tạm biệt!',
    phonetic: 'Sơ-nần Tác nóch! Chút-x!',
  },
];

const TRANSIT_TIPS = [
  {
    badge: 'APP BẮT BUỘC',
    title: 'DB Navigator là "vật bất ly thân"',
    body: 'Tải sẵn DB Navigator để tra giờ tàu, xem số sân ga (Gleis) và nhận thông báo nếu tàu bị đổi ga hoặc trễ giờ (Verspätung — chuyện rất bình thường ở Đức!).',
  },
  {
    badge: 'VÉ THÁNG SINH VIÊN',
    title: 'Deutschlandticket (hoặc Semesterticket)',
    body: 'Đi không giới hạn toàn bộ tàu vùng (RE, RB, S-Bahn), tàu điện ngầm (U-Bahn), tram và bus trên khắp nước Đức — nhớ để ý không lên nhầm tàu cao tốc ICE/IC nếu dùng vé vùng.',
  },
  {
    badge: 'CHỦ NHẬT ĐÓNG CỬA',
    title: 'Quy tắc Ruhetag ngày Chủ Nhật',
    body: 'Hầu hết siêu thị (Rewe, Aldi, Lidl, Edeka) ở Đức đóng cửa hoàn toàn vào Chủ Nhật. Nhớ đi chợ từ thứ Bảy để không phải ăn mì gói qua ngày nhé!',
  },
  {
    badge: 'YÊN TĨNH TRÊN TÀU',
    title: 'Để ý biển "Ruhebereich"',
    body: 'Nếu thấy chữ Ruhebereich trên toa tàu thì đó là khu yên tĩnh (hạn chế nói chuyện điện thoại). Còn khi chuẩn bị xuống bến, nhiều cửa tàu cần tự bấm nút xanh trên cửa mới mở.',
  },
];

const PFAND_TIPS = [
  {
    color: '#4A77A8',
    badge: 'HOÀN TIỀN 0,25€',
    title: 'Đổi chai Pfand ở siêu thị',
    body: 'Chai nhựa hoặc lon nước có biểu tượng mũi tên vòng quanh chai (Pfand) khi mua bạn đã trả thêm 0,15€–0,25€ tiền cược. Đừng vứt đi — giữ nguyên hình dạng (không bóp méo!) rồi nhét vào máy Pfandautomat ở cửa siêu thị để lấy phiếu trừ tiền mua đồ.',
  },
  {
    color: '#E5A95C',
    badge: 'GELBE TONNE · THÙNG VÀNG',
    title: 'Bao bì nhựa, hộp sữa, đồ kim loại',
    body: 'Đựng vỏ hộp sữa, bao bì nhựa, hộp thiếc, giấy bạc — những thứ có bao bì đóng gói sạch.',
  },
  {
    color: '#3B6E9C',
    badge: 'PAPIERTONNE · THÙNG XANH',
    title: 'Giấy, bìa carton (gấp phẳng)',
    body: 'Thùng hàng Amazon/DHL nhớ bóc băng keo lớn và gấp dẹt trước khi bỏ vào thùng xanh dương.',
  },
  {
    color: '#5C4A3D',
    badge: 'BIOTONNE & RESTMÜLL',
    title: 'Rác hữu cơ (Nâu) & Rác còn lại (Đen)',
    body: 'Thức ăn thừa/vỏ trái cây vào thùng nâu (Biotonne); phần rác không tái chế được vào thùng đen (Restmüll). Nước Đức rất kỹ vụ phân loại rác đó!',
  },
];

const VIET_FOODS = [
  { id: 'pho', name: 'Phở bò tái nạm nóng hổi', note: 'Thêm quẩy giòn & chút tương ớt' },
  { id: 'buncha', name: 'Bún chả quạt than thơm lừng', note: 'Nước mắm chua ngọt đầy đủ đu đủ' },
  { id: 'banhmi', name: 'Bánh mì giòn rụm đầy đủ topping', note: 'Pate, thịt nướng, đồ chua' },
  { id: 'lau', name: 'Nồi lẩu tụ tập cả hội bạn', note: 'Kèo bắt buộc ngay ngày Quốc về!' },
  { id: 'bacxiu', name: 'Ly bạc xỉu / cà phê sữa đá vỉa hè', note: 'Ngồi tám chuyện tới khuya' },
  { id: 'comtam', name: 'Cơm tấm sườn bì chả trứng ốp la', note: 'Chén nước mắm kẹo & mỡ hành' },
  { id: 'bunbo', name: 'Bún bò Huế cay nồng đậm đà', note: 'Ăn cho đã cơn thèm mùa đông' },
  { id: 'che', name: 'Chè / Trà sữa full thạch', note: 'Món tráng miệng không thể thiếu' },
];

export class GermanyGuideController {
  constructor() {
    this.root = document.getElementById('guide-view');
    this.body = document.getElementById('guide-body');
    this.tabButtons = Array.from(document.querySelectorAll('[data-guide-tab]'));
    this.activeTab = 'phrases';
    this.cravings = this.loadCravings();

    this.bindEvents();
  }

  loadCravings() {
    try {
      const raw = localStorage.getItem(FOOD_KEY);
      return new Set(raw ? JSON.parse(raw) : ['pho', 'lau']);
    } catch {
      return new Set(['pho', 'lau']);
    }
  }

  saveCravings() {
    try {
      localStorage.setItem(FOOD_KEY, JSON.stringify([...this.cravings]));
    } catch {
      // ignore
    }
  }

  bindEvents() {
    document.getElementById('btn-close-guide')?.addEventListener('click', () => this.close());
    document.getElementById('guide-backdrop')?.addEventListener('click', () => this.close());

    for (const btn of this.tabButtons) {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.guideTab;
        this.render();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.root && !this.root.hidden) {
        this.close();
      }
    });
  }

  open() {
    if (!this.root) return;
    this.root.hidden = false;
    this.render();
  }

  close() {
    if (this.root) this.root.hidden = true;
    window.speechSynthesis?.cancel();
  }

  speakGerman(text, btn) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'de-DE';
    utter.rate = 0.92;
    const orig = btn.textContent;
    btn.textContent = 'Đang đọc...';
    utter.onend = () => {
      btn.textContent = orig;
    };
    utter.onerror = () => {
      btn.textContent = orig;
    };
    window.speechSynthesis.speak(utter);
  }

  render() {
    for (const b of this.tabButtons) {
      b.classList.toggle('is-active', b.dataset.guideTab === this.activeTab);
    }
    if (!this.body) return;
    this.body.innerHTML = '';

    if (this.activeTab === 'phrases') {
      const grid = document.createElement('div');
      grid.className = 'guide-grid';
      PHRASES.forEach((p) => {
        const card = document.createElement('article');
        card.className = 'guide-card glass-surface';
        card.innerHTML = `
          <div class="guide-phrase-head">
            <span class="guide-badge">TIẾNG ĐỨC · DE</span>
            <button type="button" class="speak-btn">🔊 Nghe</button>
          </div>
          <h3 class="guide-de">${p.de}</h3>
          <p class="guide-vi">${p.vi}</p>
          <span class="guide-phonetic">Đọc vui: ${p.phonetic}</span>
        `;
        const speakBtn = card.querySelector('.speak-btn');
        speakBtn?.addEventListener('click', () => this.speakGerman(p.de, speakBtn));
        grid.appendChild(card);
      });
      this.body.appendChild(grid);
      return;
    }

    if (this.activeTab === 'transit') {
      const grid = document.createElement('div');
      grid.className = 'guide-grid';
      TRANSIT_TIPS.forEach((tip) => {
        const card = document.createElement('article');
        card.className = 'guide-card glass-surface';
        card.innerHTML = `
          <span class="guide-badge">${tip.badge}</span>
          <h3>${tip.title}</h3>
          <p>${tip.body}</p>
        `;
        grid.appendChild(card);
      });
      this.body.appendChild(grid);
      return;
    }

    if (this.activeTab === 'pfand') {
      const grid = document.createElement('div');
      grid.className = 'guide-grid';
      PFAND_TIPS.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'guide-card glass-surface';
        card.innerHTML = `
          <div class="guide-phrase-head">
            <span class="guide-badge">${item.badge}</span>
            <span class="pfand-dot" style="background:${item.color}"></span>
          </div>
          <h3>${item.title}</h3>
          <p>${item.body}</p>
        `;
        grid.appendChild(card);
      });
      this.body.appendChild(grid);
      return;
    }

    if (this.activeTab === 'food') {
      const wrap = document.createElement('div');
      wrap.className = 'food-wrap';

      const summary = document.createElement('div');
      summary.className = 'food-summary glass-surface';
      summary.innerHTML = `
        <strong>Hội đồng món Việt "Hẹn ngày Quốc về ăn bù"</strong>
        <span id="food-count-label">Đã chọn ${this.cravings.size} / ${VIET_FOODS.length} món đang thèm</span>
      `;
      wrap.appendChild(summary);

      const grid = document.createElement('div');
      grid.className = 'food-grid';
      VIET_FOODS.forEach((food) => {
        const checked = this.cravings.has(food.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `food-item glass-surface${checked ? ' is-checked' : ''}`;
        btn.setAttribute('aria-pressed', String(checked));
        btn.innerHTML = `
          <span class="food-check">${checked ? '✓' : ''}</span>
          <div class="food-text">
            <strong>${food.name}</strong>
            <span>${food.note}</span>
          </div>
        `;
        btn.addEventListener('click', () => {
          if (this.cravings.has(food.id)) this.cravings.delete(food.id);
          else this.cravings.add(food.id);
          this.saveCravings();
          this.render();
        });
        grid.appendChild(btn);
      });
      wrap.appendChild(grid);
      this.body.appendChild(wrap);
    }
  }
}
