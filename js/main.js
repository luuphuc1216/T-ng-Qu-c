import { ClockThemeController } from './clockTheme.js';
import { MusicPlayerController } from './musicPlayer.js';
import { Meadow3DScene } from './meadow3d.js';
import { Museum3DScene } from './museum3d.js';
import { WishesController } from './wishes.js';
import { OpenWhenController } from './openWhen.js';
import { GermanyGuideController } from './germanyGuide.js';
import { JourneyMapController } from './journeyMap.js';

const SECTION_PREVIEWS = {};

function bootstrap() {
  const meadowCanvas = document.getElementById('meadow-canvas');
  const museumCanvas = document.getElementById('museum-canvas');
  const veil = document.getElementById('intro-veil');
  const portalFlash = document.getElementById('portal-flash');
  const sheet = document.getElementById('section-sheet');
  const sheetKicker = document.getElementById('sheet-kicker');
  const sheetTitle = document.getElementById('sheet-title');
  const sheetDesc = document.getElementById('sheet-desc');

  let meadowScene;
  let wishesCtrl;
  const museumScene = new Museum3DScene(museumCanvas, {
    onBackToMeadow: () => {
      meadowScene.resetToMeadow();
    },
    onWishUnlocked: (wishId, decoded) => {
      wishesCtrl?.markWishUnlocked(wishId, decoded);
    },
  });

  meadowScene = new Meadow3DScene(meadowCanvas, {
    onEnterComplete: async () => {
      await museumScene.enter();
      window.setTimeout(() => {
        portalFlash?.classList.remove('is-active');
      }, 180);
    },
  });

  new ClockThemeController({
    onThemeChange: (theme) => {
      meadowScene.setNightMode(theme === 'night');
    },
  });

  new MusicPlayerController();
  wishesCtrl = new WishesController({
    onWishSubmitted: (wishRecord) => museumScene.addLockedWishEntry(wishRecord),
    onWishUnlocked: (wishId, decoded) => museumScene.unlockWishInMuseum(wishId, decoded),
  });
  const openWhenCtrl = new OpenWhenController();
  const guideCtrl = new GermanyGuideController();
  const mapCtrl = new JourneyMapController();

  // Intro reveal
  requestAnimationFrame(() => {
    veil?.classList.add('is-gone');
    document.body.classList.add('is-ready');
  });

  const enterMuseum = () => {
    closeSheet();
    museumScene.preload?.();
    meadowScene.triggerEnterMuseum();
  };

  document.getElementById('btn-enter-museum')?.addEventListener('click', enterMuseum);
  document.getElementById('btn-home')?.addEventListener('click', () => {
    closeSheet();
    if (museumScene.active) museumScene.exit();
    else meadowScene.resetToMeadow();
  });

  function openSheet(key) {
    const info = SECTION_PREVIEWS[key];
    if (!info || !sheet) return;
    if (sheetKicker) sheetKicker.textContent = info.kicker;
    if (sheetTitle) sheetTitle.textContent = info.title;
    if (sheetDesc) sheetDesc.textContent = info.desc;
    sheet.hidden = false;
  }

  function closeSheet() {
    if (sheet) sheet.hidden = true;
  }

  document.getElementById('btn-close-sheet')?.addEventListener('click', closeSheet);
  document.getElementById('btn-sheet-done')?.addEventListener('click', closeSheet);
  document.getElementById('sheet-backdrop')?.addEventListener('click', closeSheet);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
  });

  for (const btn of document.querySelectorAll('[data-action]')) {
    btn.addEventListener('click', () => {
      const act = btn.dataset.action;
      if (act === 'museum') {
        enterMuseum();
      } else if (act === 'section') {
        if (btn.dataset.section === 'wishes') {
          closeSheet();
          wishesCtrl.open();
        } else if (btn.dataset.section === 'openwhen') {
          closeSheet();
          openWhenCtrl.open();
        } else if (btn.dataset.section === 'guide') {
          closeSheet();
          guideCtrl.open();
        } else if (btn.dataset.section === 'map') {
          closeSheet();
          mapCtrl.open();
        } else {
          openSheet(btn.dataset.section);
        }
      }
    });
  }
}

bootstrap();
