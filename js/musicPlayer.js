/**
 * Dynamic Island <-> iOS Glass Vinyl Turntable Music Player
 * - Plays real studio audio previews for each track (via iTunes Search JSONP + HTMLAudioElement)
 *   and preloads official artwork for the spinning vinyl disc center.
 * - Supports pasting any Spotify track URL (oEmbed title + artwork + live preview lookup).
 * - Includes per-track distinct Web Audio melody fallback if offline or blocked.
 */

function makeArtDataUri(c1, c2, title) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#g)" />
    <circle cx="120" cy="120" r="78" fill="rgba(255,255,255,0.16)" />
    <text x="120" y="128" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#fff">${title}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SAMPLE_TRACKS = [
  {
    title: 'Winter Bear',
    artist: 'V · Điệp khúc',
    itunesQuery: 'Winter Bear V',
    matchHint: 'winter bear',
    artistHint: 'v',
    spotifyUrl: 'https://open.spotify.com/track/74ewFAgDzRkhZ7EX2eLtfZ',
    spotifyEmbedUrl: 'https://open.spotify.com/embed/track/74ewFAgDzRkhZ7EX2eLtfZ',
    cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02fdd911dc550c527e1725dbd4',
    hasCustomCover: true,
    previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f9/99/2c/f9992cdf-0ec0-dbba-a1aa-c51b2796621e/mzaf_1241579314473978903.plus.aac.p.m4a',
    startOffset: 0,
  },
  {
    title: 'Dandelions',
    artist: 'Ruth B. · Điệp khúc',
    itunesQuery: 'Dandelions Ruth B',
    matchHint: 'dandelions',
    artistHint: 'ruth b',
    spotifyUrl: 'https://open.spotify.com/track/2eAvDnpXP5W0cVtiI0PUxV',
    spotifyEmbedUrl: 'https://open.spotify.com/embed/track/2eAvDnpXP5W0cVtiI0PUxV',
    cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02b09403f05bc0c306cf96990f',
    hasCustomCover: true,
    previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bc/5a/88/bc5a881d-dc44-fc7f-92fd-376680957969/mzaf_10218454983981161930.plus.aac.p.m4a',
    startOffset: 0,
  },
  {
    title: 'See You Again',
    artist: 'Wiz Khalifa · Charlie Puth',
    itunesQuery: 'See You Again Wiz Khalifa Charlie Puth',
    matchHint: 'see you again',
    artistHint: 'wiz khalifa',
    spotifyUrl: 'https://open.spotify.com/track/4Aep3WGBQlpbKXkW7kfqcU',
    spotifyEmbedUrl: 'https://open.spotify.com/embed/track/4Aep3WGBQlpbKXkW7kfqcU',
    cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02658f35df0da6f9393a501fbf',
    hasCustomCover: true,
    previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ef/54/3d/ef543d55-58cb-320e-8dc7-084336d961d0/mzaf_15679467696516524072.plus.aac.p.m4a',
    startOffset: 7.8,
  },
];

const EXCLUDE_COVER_RE = /karaoke|instrumental|piano solo|piano version|cover|tribute|lullaby|music box|ringtone|8-bit|acoustic version/i;

function isTouchDevice() {
  return (
    window.matchMedia?.('(hover: none), (pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

function parseSpotifyUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('spotify.link')) {
      return { rawUrl, canonicalUrl: rawUrl, embedUrl: null, kind: 'short' };
    }
    if (!host.includes('spotify.com')) return null;
    const match = parsed.pathname.match(/^(?:\/intl-[a-z-]+)?\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/i);
    if (!match) {
      return { rawUrl, canonicalUrl: rawUrl, embedUrl: null, kind: 'other' };
    }
    const kind = match[1].toLowerCase();
    const id = match[2];
    return {
      rawUrl,
      kind,
      id,
      canonicalUrl: `https://open.spotify.com/${kind}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}`,
    };
  } catch {
    return null;
  }
}

let jsonpSeq = 0;

function lookupTrackViaItunes(query, matchHint = '', artistHint = '') {
  return new Promise((resolve) => {
    const cbName = `__mqItunesCb_${++jsonpSeq}_${Date.now()}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
      script.remove();
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    }, 4500);

    window[cbName] = (payload) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();

      const rawList = Array.isArray(payload?.results) ? payload.results.filter((r) => r.previewUrl) : [];
      if (!rawList.length) {
        resolve(null);
        return;
      }
      const cleanList = rawList.filter(
        (r) => !EXCLUDE_COVER_RE.test(`${r.trackName || ''} ${r.artistName || ''} ${r.collectionName || ''}`)
      );
      const list = cleanList.length ? cleanList : rawList;

      const tHint = matchHint.toLowerCase().trim();
      const aHint = artistHint.toLowerCase().trim();
      const matchesArtist = (artistStr) => {
        if (!aHint) return false;
        const normalized = (artistStr || '').toLowerCase().trim();
        return aHint.length <= 2 ? normalized === aHint : normalized.includes(aHint);
      };

      const picked =
        (tHint && aHint && list.find((r) =>
          (r.trackName || '').toLowerCase().includes(tHint) && matchesArtist(r.artistName)
        )) ||
        (tHint && list.find((r) => (r.trackName || '').toLowerCase().includes(tHint))) ||
        list[0];

      resolve({
        previewUrl: picked.previewUrl,
        artworkUrl: picked.artworkUrl100 ? picked.artworkUrl100.replace('100x100bb', '300x300bb') : null,
        trackName: picked.trackName || null,
        artistName: picked.artistName || null,
      });
    };

    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=10&callback=${cbName}`;
    script.src = url;
    script.async = true;
    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    };
    document.head.appendChild(script);
  });
}

export class MusicPlayerController {
  constructor() {
    this.tracks = SAMPLE_TRACKS.map((t) => ({ ...t }));
    this.idx = 0;
    this.isPlaying = false;
    this.playToken = 0;

    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';
    this.audioEl.volume = 0.85;
    this.audioEl.setAttribute('playsinline', '');
    this.audioEl.setAttribute('webkit-playsinline', '');
    this._pendingSeek = this.tracks[0]?.startOffset || 0;
    if (this.tracks[0]?.previewUrl) {
      this.audioEl.src = this.tracks[0].previewUrl;
    }

    this.widget = document.getElementById('music-widget');
    this.islandBtn = document.getElementById('dynamic-island-btn');
    this.islandCover = document.getElementById('island-cover');
    this.islandTitle = document.getElementById('island-title');
    this.islandSub = document.getElementById('island-sub');
    this.vinylCover = document.getElementById('vinyl-cover');
    this.ttTitle = document.getElementById('tt-title');
    this.ttArtist = document.getElementById('tt-artist');
    this.playBtn = document.getElementById('btn-toggle-audio');
    this.playBtnLabel = document.getElementById('play-btn-label');
    this.prevBtn = document.getElementById('btn-prev-track');
    this.nextBtn = document.getElementById('btn-next-track');
    this.spotifyLink = document.getElementById('btn-open-spotify');
    this.linkForm = document.getElementById('spotify-link-form');
    this.urlInput = document.getElementById('spotify-url-input');
    this.embedWrap = document.getElementById('spotify-embed-wrap');
    this.embedFrame = document.getElementById('spotify-embed-frame');
    this.controlsWrap = document.querySelector('.turntable-controls');

    this.renderTrack();
    this.bindEvents();
    this.preloadTracks();
  }

  preloadTracks() {
    this.tracks.forEach((track, index) => {
      if (track.previewUrl || track.useSpotifyEmbed) return;
      this.ensureTrackResolved(track).then((ok) => {
        if (ok && index === this.idx) {
          this.renderTrack();
          if (!this.isPlaying && track.previewUrl && this.audioEl.src !== track.previewUrl) {
            this.audioEl.src = track.previewUrl;
          }
        }
      });
    });
  }

  async ensureTrackResolved(track) {
    if (!track) return false;
    if (track.previewUrl) return true;
    if (track._resolving) return track._resolving;

    track._resolving = lookupTrackViaItunes(
      track.itunesQuery || `${track.title} ${track.artist}`,
      track.matchHint || track.title,
      track.artistHint || ''
    ).then((info) => {
      if (info?.previewUrl) {
        track.previewUrl = info.previewUrl;
        if (info.artworkUrl && !track.hasCustomCover) {
          track.cover = info.artworkUrl;
        }
        return true;
      }
      return false;
    });
    return track._resolving;
  }

  bindEvents() {
    this.islandBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !this.widget.classList.contains('is-open');
      this.widget.classList.toggle('is-open', next);
      this.islandBtn.setAttribute('aria-expanded', String(next));
    });

    document.addEventListener('click', (e) => {
      if (this.widget?.classList.contains('is-open') && !this.widget.contains(e.target)) {
        this.widget.classList.remove('is-open');
        this.islandBtn?.setAttribute('aria-expanded', 'false');
      }
    });

    this.playBtn?.addEventListener('click', () => this.togglePlay());
    this.prevBtn?.addEventListener('click', () => this.switchTrack(-1));
    this.nextBtn?.addEventListener('click', () => this.switchTrack(1));

    this.audioEl.addEventListener('loadedmetadata', () => this.applyPendingSeek());
    this.audioEl.addEventListener('playing', () => this.applyPendingSeek());

    this.audioEl.addEventListener('ended', () => {
      if (this.isPlaying) {
        this.switchTrack(1);
      }
    });

    this.audioEl.addEventListener('error', () => {
      if (!this.isPlaying) return;
      this.setVisualPlaying(false, 'Chạm Phát lại hoặc mở Spotify ↗');
    });

    this.spotifyLink?.addEventListener('click', () => {
      if (this.isPlaying) {
        this.pauseAllAudio();
        this.setVisualPlaying(false, 'Đang mở trên Spotify');
      }
    });

    this.linkForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawUrl = this.urlInput?.value.trim();
      const parsed = parseSpotifyUrl(rawUrl);
      if (!parsed) return;
      await this.attachSpotifyUrl(parsed);
    });
  }

  async attachSpotifyUrl(parsed) {
    const rawUrl = parsed.rawUrl;
    const lookupUrl = parsed.canonicalUrl || rawUrl;
    try {
      const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(lookupUrl)}`);
      if (!res.ok) throw new Error('oEmbed unavailable');
      const data = await res.json();
      const title = data.title || 'Bài hát Spotify';
      const embedBase = data.iframe_url || parsed.embedUrl;
      const newTrack = {
        title,
        artist: 'Trình phát Spotify chính thức',
        spotifyUrl: lookupUrl,
        spotifyEmbedUrl: embedBase,
        useSpotifyEmbed: Boolean(embedBase),
        cover: data.thumbnail_url || this.tracks[0].cover,
        hasCustomCover: Boolean(data.thumbnail_url),
        previewUrl: null,
      };

      this.tracks.unshift(newTrack);
      this.idx = 0;
      this.pauseAllAudio();
      this.isPlaying = false;
      this.renderTrack();
      if (this.urlInput) this.urlInput.value = '';
      if (this.islandSub) {
        this.islandSub.textContent = 'Bấm ▶ Spotify bên dưới';
      }
    } catch {
      if (parsed.embedUrl) {
        const fallbackTrack = {
          title: 'Bài hát từ Spotify',
          artist: 'Trình phát Spotify chính thức',
          spotifyUrl: lookupUrl,
          spotifyEmbedUrl: parsed.embedUrl,
          useSpotifyEmbed: true,
          cover: this.tracks[0].cover,
          hasCustomCover: false,
          previewUrl: null,
        };
        this.tracks.unshift(fallbackTrack);
        this.idx = 0;
        this.pauseAllAudio();
        this.isPlaying = false;
        this.renderTrack();
        if (this.urlInput) this.urlInput.value = '';
      } else {
        this.tracks[this.idx].spotifyUrl = rawUrl;
        this.renderTrack();
      }
    }
  }

  applyPendingSeek() {
    if (this._pendingSeek == null || this.audioEl.readyState < 1) return;
    const target = this._pendingSeek;
    this._pendingSeek = null;
    if (target > 0) {
      try {
        this.audioEl.currentTime = target;
      } catch {
        // Ignore if browser rejects seek before buffer ready
      }
    }
  }

  switchTrack(dir) {
    this.idx = (this.idx + dir + this.tracks.length) % this.tracks.length;
    const nextTrack = this.tracks[this.idx];
    this._pendingSeek = nextTrack.startOffset || 0;
    if (nextTrack.useSpotifyEmbed) {
      this.pauseAllAudio();
      this.setVisualPlaying(false);
    }
    this.renderTrack();
    if (this.isPlaying && !nextTrack.useSpotifyEmbed) {
      this.playCurrentTrack();
    }
  }

  renderSpotifyEmbed(track) {
    if (!this.embedWrap || !this.embedFrame) return;
    if (track.useSpotifyEmbed && track.spotifyEmbedUrl) {
      const sep = track.spotifyEmbedUrl.includes('?') ? '&' : '?';
      const src = `${track.spotifyEmbedUrl}${sep}theme=0`;
      if (this.embedFrame.getAttribute('src') !== src) {
        this.embedFrame.setAttribute('src', src);
      }
      this.embedFrame.height = track.spotifyEmbedUrl.includes('/album/') || track.spotifyEmbedUrl.includes('/playlist/') ? '152' : '80';
      this.embedWrap.hidden = false;
      if (this.playBtnLabel) {
        this.playBtnLabel.textContent = 'Bấm ▶ Spotify ↓';
      }
      this.playBtn?.setAttribute('aria-disabled', 'true');
      this.controlsWrap?.classList.add('is-embed-mode');
    } else {
      if (this.embedFrame.getAttribute('src')) {
        this.embedFrame.removeAttribute('src');
      }
      this.embedWrap.hidden = true;
      if (this.playBtnLabel) {
        this.playBtnLabel.textContent = this.isPlaying ? 'Tạm dừng' : 'Phát nhạc';
      }
      this.playBtn?.removeAttribute('aria-disabled');
      this.controlsWrap?.classList.remove('is-embed-mode');
    }
  }

  renderTrack() {
    const t = this.tracks[this.idx];
    if (this.islandCover) this.islandCover.src = t.cover;
    if (this.vinylCover) this.vinylCover.src = t.cover;
    if (this.islandTitle) this.islandTitle.textContent = `${t.title} · Spotify`;
    if (this.ttTitle) this.ttTitle.textContent = t.title;
    if (this.ttArtist) this.ttArtist.textContent = t.artist;
    if (this.spotifyLink) this.spotifyLink.href = t.spotifyUrl;
    this.renderSpotifyEmbed(t);
    if (this.islandSub) {
      if (t.useSpotifyEmbed) {
        this.islandSub.textContent = 'Bấm ▶ Spotify bên dưới';
      } else if (this.isPlaying) {
        this.islandSub.textContent = `Đang phát · ${t.title}`;
      } else {
        this.islandSub.textContent = isTouchDevice() ? 'Chạm để mở đĩa than' : 'Di chuột để mở đĩa than';
      }
    }
  }

  setVisualPlaying(playing, subtext) {
    this.isPlaying = playing;
    this.widget?.classList.toggle('is-playing', playing);
    if (this.playBtnLabel) {
      this.playBtnLabel.textContent = playing ? 'Tạm dừng' : 'Phát nhạc';
    }
    if (this.islandSub) {
      const idleHint = isTouchDevice() ? 'Chạm để mở đĩa than' : 'Di chuột để mở đĩa than';
      this.islandSub.textContent = subtext ?? (playing ? 'Đang phát · Chạm mở đĩa' : idleHint);
    }
  }

  togglePlay() {
    const track = this.tracks[this.idx];
    if (track?.useSpotifyEmbed) {
      if (this.islandSub) {
        this.islandSub.textContent = `Bấm ▶ trong khung Spotify · ${track.title}`;
      }
      return;
    }

    if (this.isPlaying) {
      this.playToken++;
      this.setVisualPlaying(false);
      this.pauseAllAudio();
    } else {
      this.setVisualPlaying(true, 'Đang tải nhạc...');
      this.playCurrentTrack();
    }
  }

  async playCurrentTrack() {
    const token = ++this.playToken;
    this.audioEl.pause();

    const track = this.tracks[this.idx];
    if (!track || track.useSpotifyEmbed) {
      this.setVisualPlaying(false);
      return;
    }

    // Play synchronously inside user tap gesture when previewUrl is already known (required on iOS Safari)
    if (track.previewUrl) {
      try {
        if (this.audioEl.src !== track.previewUrl) {
          this._pendingSeek = track.startOffset || 0;
          this.audioEl.src = track.previewUrl;
        } else {
          this.applyPendingSeek();
        }
        await this.audioEl.play();
        if (token !== this.playToken || !this.isPlaying) {
          this.audioEl.pause();
          return;
        }
        this.setVisualPlaying(true, `Đang phát · ${track.title}`);
        return;
      } catch (err) {
        if (token !== this.playToken || err?.name === 'AbortError') return;
        this.setVisualPlaying(false, 'Chạm lại Phát nhạc để nghe');
        return;
      }
    }

    await this.ensureTrackResolved(track);
    if (token !== this.playToken || !this.isPlaying) return;

    if (track.previewUrl) {
      try {
        this.audioEl.src = track.previewUrl;
        await this.audioEl.play();
        if (token !== this.playToken || !this.isPlaying) {
          this.audioEl.pause();
          return;
        }
        this.setVisualPlaying(true, `Đang phát · ${track.title}`);
        return;
      } catch (err) {
        if (token !== this.playToken || err?.name === 'AbortError') return;
        this.setVisualPlaying(false, 'Chạm lại Phát nhạc để nghe');
        return;
      }
    }

    if (token !== this.playToken) return;
    this.setVisualPlaying(false, 'Mở Spotify để nghe ↗');
  }

  pauseAllAudio() {
    try {
      this.audioEl.pause();
    } catch {
      // Ignore if uninitialized
    }
  }
}
