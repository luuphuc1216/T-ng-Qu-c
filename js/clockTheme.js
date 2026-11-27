/**
 * Real-time Dual Clock (Vietnam GMT+7 & Germany Europe/Berlin)
 * + Auto Day/Night mode based on selected timezone, with manual power-o override.
 */
export class ClockThemeController {
  constructor({ onThemeChange }) {
    this.onThemeChange = onThemeChange;
    this.sourceTz = 'de'; // 'de' (Germany) or 'vn' (Vietnam)
    this.manualTheme = null; // null = auto, 'day' | 'night'
    this.currentTheme = 'day';

    this.elVn = document.getElementById('clock-vn');
    this.elDe = document.getElementById('clock-de');
    this.elDeLabel = document.getElementById('de-zone-label');
    this.elStatus = document.getElementById('theme-status-label');
    this.elKicker = document.getElementById('kicker-text');
    this.btnToggle = document.getElementById('btn-theme-toggle');
    this.tzButtons = Array.from(document.querySelectorAll('.tz-chip'));

    this.bindEvents();
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 1000);
  }

  bindEvents() {
    this.btnToggle?.addEventListener('click', () => {
      const next = this.currentTheme === 'day' ? 'night' : 'day';
      this.manualTheme = next;
      this.btnToggle.classList.add('is-lit');
      window.setTimeout(() => this.btnToggle.classList.remove('is-lit'), 850);
      this.applyTheme(next);
    });

    for (const btn of this.tzButtons) {
      btn.addEventListener('click', () => {
        this.sourceTz = btn.dataset.tz === 'vn' ? 'vn' : 'de';
        this.manualTheme = null; // return to automatic real-time sync
        for (const b of this.tzButtons) {
          b.classList.toggle('is-active', b === btn);
        }
        this.tick();
      });
    }
  }

  getParts(timeZone) {
    const now = new Date();
    const hm = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);
    const hourNum = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        hour12: false,
      }).format(now)
    );
    const tzShort = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    })
      .formatToParts(now)
      .find(p => p.type === 'timeZoneName')?.value ?? 'CET';
    return { hm, hourNum, tzShort };
  }

  tick() {
    const vn = this.getParts('Asia/Ho_Chi_Minh');
    const de = this.getParts('Europe/Berlin');

    if (this.elVn) this.elVn.textContent = vn.hm;
    if (this.elDe) this.elDe.textContent = de.hm;
    if (this.elDeLabel) this.elDeLabel.textContent = `ĐỨC · ${de.tzShort}`;

    const refHour = this.sourceTz === 'vn' ? vn.hourNum : de.hourNum;
    const autoTheme = refHour >= 6 && refHour < 18 ? 'day' : 'night';
    const nextTheme = this.manualTheme ?? autoTheme;

    this.applyTheme(nextTheme);
  }

  applyTheme(theme) {
    const changed = this.currentTheme !== theme;
    this.currentTheme = theme;
    const isNight = theme === 'night';

    document.body.classList.toggle('theme-night', isNight);
    document.body.classList.toggle('theme-day', !isNight);

    if (this.btnToggle) {
      this.btnToggle.setAttribute('aria-pressed', String(isNight));
    }

    if (this.elStatus) {
      const modeText = isNight ? 'Đêm' : 'Ngày';
      const srcText = this.manualTheme
        ? 'Thủ công'
        : this.sourceTz === 'vn'
          ? 'Theo giờ VN'
          : 'Theo giờ Đức';
      this.elStatus.textContent = `${modeText} · ${srcText}`;
    }

    if (this.elKicker) {
      this.elKicker.textContent = isNight
        ? 'ĐÊM ÁNH SAO · VIỆT NAM ↔ HERNE'
        : 'NẮNG CHIỀU KÝ ỨC · VIỆT NAM → HERNE';
    }

    if (changed) {
      this.onThemeChange?.(theme);
    }
  }
}
