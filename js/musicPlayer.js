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
    artist: 'V · Spotify Soundtrack',
    itunesQuery: 'Winter Bear V',
    matchHint: 'winter bear',
    artistHint: 'v',
    spotifyUrl: 'https://open.spotify.com/track/3Xb4bL614iG92P8n0A8e2X',
    cover: makeArtDataUri('#4B7D66', '#E0B973', 'Winter Bear'),
    previewUrl: null,
    // Slow lullaby 6/8 feel (offline fallback only)
    tempoMs: 2800,
    waveType: 'sine',
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    melody: [523.25, 659.25, 587.33, 523.25],
  },
  {
    title: 'Dandelions',
    artist: 'Ruth B. · Đồng cỏ lau',
    itunesQuery: 'Dandelions Ruth B',
    matchHint: 'dandelions',
    artistHint: 'ruth b',
    spotifyUrl: 'https://open.spotify.com/track/2eAvcgtsCBbznL27T3Z260',
    cover: makeArtDataUri('#7DA6CC', '#F2D399', 'Dandelions'),
    previewUrl: null,
    // Bright rhythmic pop arpeggio in D (offline fallback only)
    tempoMs: 1850,
    waveType: 'triangle',
    chords: [
      [293.66, 369.99, 440.0],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 293.66],
      [220.0, 277.18, 329.63],
    ],
    melody: [587.33, 739.99, 880.0, 659.25],
  },
  {
    title: 'See You Again',
    artist: 'Wiz Khalifa · Hẹn ngày về',
    itunesQuery: 'See You Again Wiz Khalifa Charlie Puth',
    matchHint: 'see you again',
    artistHint: 'wiz khalifa',
    spotifyUrl: 'https://open.spotify.com/track/4Aep3WGBQlpbKXkW7kfqcU',
    cover: makeArtDataUri('#354A75', '#E6A76C', 'See You'),
    previewUrl: null,
    // Rising emotional Bb/Gm piano motif (offline fallback only)
    tempoMs: 2100,
    waveType: 'triangle',
    chords: [
      [196.0, 233.08, 293.66],
      [233.08, 293.66, 349.23],
      [155.56, 196.0, 233.08],
      [174.61, 220.0, 261.63],
    ],
    melody: [466.16, 523.25, 587.33, 698.46],
  },
];

const EXCLUDE_COVER_RE = /karaoke|instrumental|piano solo|piano version|cover|tribute|lullaby|music box|ringtone|8-bit|acoustic version/i;

function isTouchDevice() {
  return window.matchMedia?.('(hover: none)').matches || 'ontouchstart' in window;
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

      const tHint = matchHint.toLowerCase();
      const aHint = artistHint.toLowerCase();
      const picked =
        (tHint && aHint && list.find((r) =>
          (r.trackName || '').toLowerCase().includes(tHint) &&
          (r.artistName || '').toLowerCase().includes(aHint)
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

    this.audioCtx = null;
    this.masterGain = null;
    this.lowpass = null;
    this.chordTimer = null;
    this.activeOscs = new Set();
    this.step = 0;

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

    this.renderTrack();
    this.bindEvents();
    this.preloadTracks();
  }

  preloadTracks() {
    this.tracks.forEach((track, index) => {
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

    this.audioEl.addEventListener('ended', () => {
      if (this.isPlaying) {
        this.switchTrack(1);
      }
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
      if (!rawUrl || !rawUrl.includes('spotify.com')) return;
      await this.attachSpotifyUrl(rawUrl);
    });
  }

  async attachSpotifyUrl(url) {
    try {
      const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error('oEmbed unavailable');
      const data = await res.json();
      const title = data.title || 'Spotify Track';
      const newTrack = {
        title,
        artist: 'Liên kết từ Spotify',
        itunesQuery: title.replace(/\s*-\s*song.*$/i, '').replace(/[()]/g, ' '),
        matchHint: title.split('-')[0].trim(),
        spotifyUrl: url,
        cover: data.thumbnail_url || this.tracks[0].cover,
        hasCustomCover: Boolean(data.thumbnail_url),
        previewUrl: null,
        tempoMs: 2000,
        waveType: 'triangle',
        chords: SAMPLE_TRACKS[0].chords,
        melody: SAMPLE_TRACKS[0].melody,
      };

      this.tracks.unshift(newTrack);
      this.idx = 0;
      this.step = 0;
      this.renderTrack();
      if (this.urlInput) this.urlInput.value = '';

      this.setVisualPlaying(true, 'Đang tải bản nghe thử...');
      await this.playCurrentTrack();
    } catch {
      this.tracks[this.idx].spotifyUrl = url;
      this.renderTrack();
    }
  }

  switchTrack(dir) {
    this.idx = (this.idx + dir + this.tracks.length) % this.tracks.length;
    this.step = 0;
    this.renderTrack();
    if (this.isPlaying) {
      this.playCurrentTrack();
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
    if (!this.isPlaying && this.islandSub) {
      this.islandSub.textContent = isTouchDevice() ? 'Chạm để mở đĩa than' : 'Di chuột để mở đĩa than';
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
    this.pauseAllAudio();

    const track = this.tracks[this.idx];

    // If previewUrl is already cached, play SYNCHRONOUSLY inside user tap gesture (critical for iOS Safari)
    if (track.previewUrl) {
      try {
        if (this.audioEl.src !== track.previewUrl) {
          this.audioEl.src = track.previewUrl;
        }
        this.audioEl.volume = 0.85;
        await this.audioEl.play();
        if (token !== this.playToken || !this.isPlaying) {
          this.audioEl.pause();
          return;
        }
        this.setVisualPlaying(true, `Đang phát · ${track.title}`);
        return;
      } catch {
        if (token !== this.playToken) return;
        // Mobile Safari blocked late gesture; keep real URL ready for immediate replay on next tap
        this.setVisualPlaying(false, 'Chạm lại Phát nhạc để nghe');
        return;
      }
    }

    await this.ensureTrackResolved(track);
    if (token !== this.playToken || !this.isPlaying) return;

    if (track.previewUrl) {
      try {
        this.audioEl.src = track.previewUrl;
        this.audioEl.volume = 0.85;
        await this.audioEl.play();
        if (token !== this.playToken || !this.isPlaying) {
          this.audioEl.pause();
          return;
        }
        this.setVisualPlaying(true, `Đang phát · ${track.title}`);
        return;
      } catch {
        if (token !== this.playToken) return;
        this.setVisualPlaying(false, 'Chạm lại Phát nhạc để nghe');
        return;
      }
    }

    if (token !== this.playToken || !this.isPlaying) return;
    this.setVisualPlaying(true, `Đang phát mẫu · ${track.title}`);
    await this.startFallbackAudio();
  }

  pauseAllAudio() {
    try {
      this.audioEl.pause();
      if (this.audioEl.readyState >= 1) {
        this.audioEl.currentTime = 0;
      }
    } catch {
      // Ignore if uninitialized
    }
    this.stopAmbientAudio();
  }

  async startFallbackAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
      this.lowpass = this.audioCtx.createBiquadFilter();
      this.lowpass.type = 'lowpass';
      this.lowpass.frequency.value = 1850;
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0.75;
      this.lowpass.connect(this.masterGain);
      this.masterGain.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }
    if (!this.isPlaying) return;

    const now = this.audioCtx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.75, now);

    const track = this.tracks[this.idx];
    this.playChord();
    window.clearInterval(this.chordTimer);
    this.chordTimer = window.setInterval(() => this.playChord(), track.tempoMs || 2200);
  }

  playChord() {
    if (!this.audioCtx || !this.lowpass || !this.isPlaying) return;
    const track = this.tracks[this.idx];
    const chords = track.chords || SAMPLE_TRACKS[0].chords;
    const melody = track.melody || SAMPLE_TRACKS[0].melody;
    const chord = chords[this.step % chords.length];
    const durSec = (track.tempoMs || 2200) / 1000;
    this.step++;
    const now = this.audioCtx.currentTime;

    chord.forEach((freq, i) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = i === 0 ? 'sine' : track.waveType || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14 / chord.length, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec - 0.08);
      osc.connect(gain);
      gain.connect(this.lowpass);
      this.activeOscs.add(osc);
      osc.onended = () => this.activeOscs.delete(osc);
      osc.start(now);
      osc.stop(now + durSec);
    });

    melody.forEach((freq, idx) => {
      const t = now + idx * (durSec / melody.length);
      const bell = this.audioCtx.createOscillator();
      const bellGain = this.audioCtx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, t);
      bellGain.gain.setValueAtTime(0.0001, t);
      bellGain.gain.exponentialRampToValueAtTime(0.095, t + 0.03);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      bell.connect(bellGain);
      bellGain.connect(this.lowpass);
      this.activeOscs.add(bell);
      bell.onended = () => this.activeOscs.delete(bell);
      bell.start(t);
      bell.stop(t + 0.8);
    });
  }

  stopAmbientAudio() {
    window.clearInterval(this.chordTimer);
    this.chordTimer = null;
    for (const osc of this.activeOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeOscs.clear();
  }
}
