/**
 * Dynamic Island <-> iOS Glass Vinyl Turntable Music Player
 * - Plays curated chorus highlights for built-in tracks via HTMLAudioElement.
 * - Supports pasting any Spotify track, album, playlist, episode URL, short link,
 *   or spotify: URI using the official Spotify Embed IFrame API.
 * - Syncs turntable spin, tonearm, equalizer, Play/Pause button, and auto-advances
 *   seamlessly to the next track when a Spotify track or audio preview finishes.
 */

const SAMPLE_TRACKS = [
  {
    title: 'Winter Bear',
    artist: 'V · Điệp khúc',
    itunesQuery: 'Winter Bear V',
    matchHint: 'winter bear',
    artistHint: 'v',
    kind: 'track',
    spotifyUri: 'spotify:track:74ewFAgDzRkhZ7EX2eLtfZ',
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
    kind: 'track',
    spotifyUri: 'spotify:track:2eAvDnpXP5W0cVtiI0PUxV',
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
    kind: 'track',
    spotifyUri: 'spotify:track:4Aep3WGBQlpbKXkW7kfqcU',
    spotifyUrl: 'https://open.spotify.com/track/4Aep3WGBQlpbKXkW7kfqcU',
    spotifyEmbedUrl: 'https://open.spotify.com/embed/track/4Aep3WGBQlpbKXkW7kfqcU',
    cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02658f35df0da6f9393a501fbf',
    hasCustomCover: true,
    previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ef/54/3d/ef543d55-58cb-320e-8dc7-084336d961d0/mzaf_15679467696516524072.plus.aac.p.m4a',
    startOffset: 7.8,
  },
];

const EXCLUDE_COVER_RE = /karaoke|instrumental|piano solo|piano version|cover|tribute|lullaby|music box|ringtone|8-bit|acoustic version/i;
const SPOTIFY_ENTITY_RE = /^(?:\/embed)?(?:\/intl-[a-z-]+)?\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/i;
const SPOTIFY_URI_RE = /spotify:(track|album|playlist|episode|show):([A-Za-z0-9]+)/i;
const SPOTIFY_URL_EXTRACT_RE = /(https?:\/\/[^\s"'<>]*?(?:spotify\.com|spotify\.link|spoti\.fi)[^\s"'<>]*|(?:open|play)\.spotify\.com\/[^\s"'<>]*|spotify\.link\/[^\s"'<>]*)/i;

const KIND_LABELS = {
  track: 'Spotify · Bài hát',
  album: 'Spotify · Album',
  playlist: 'Spotify · Playlist',
  episode: 'Spotify · Podcast',
  show: 'Spotify · Podcast',
};

function isTouchDevice() {
  return (
    window.matchMedia?.('(hover: none), (pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

function isCollectionKind(kind) {
  return kind === 'album' || kind === 'playlist' || kind === 'show';
}

function buildParsedSpotifyEntity(rawUrl, kind, id) {
  const normalizedKind = kind.toLowerCase();
  return {
    rawUrl,
    kind: normalizedKind,
    id,
    uri: `spotify:${normalizedKind}:${id}`,
    canonicalUrl: `https://open.spotify.com/${normalizedKind}/${id}`,
    embedUrl: `https://open.spotify.com/embed/${normalizedKind}/${id}`,
  };
}

function parseSpotifyUrl(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Support direct Spotify URI (e.g. spotify:track:74ewFAgDzRkhZ7EX2eLtfZ)
  const uriMatch = trimmed.match(SPOTIFY_URI_RE);
  if (uriMatch) {
    return buildParsedSpotifyEntity(trimmed, uriMatch[1], uriMatch[2]);
  }

  // Extract a Spotify URL even if pasted inside mobile share text
  const extractedMatch = trimmed.match(SPOTIFY_URL_EXTRACT_RE);
  const candidate = extractedMatch ? extractedMatch[1] : trimmed;
  const normalizedUrl = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;

  try {
    const parsed = new URL(normalizedUrl);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('spotify.link') || host === 'spoti.fi' || host.endsWith('.spoti.fi')) {
      return {
        rawUrl: normalizedUrl,
        kind: 'short',
        id: null,
        uri: null,
        canonicalUrl: normalizedUrl,
        embedUrl: null,
      };
    }
    if (!host.includes('spotify.com')) return null;

    const match = parsed.pathname.match(SPOTIFY_ENTITY_RE);
    if (!match) {
      return {
        rawUrl: normalizedUrl,
        kind: 'other',
        id: null,
        uri: null,
        canonicalUrl: normalizedUrl,
        embedUrl: null,
      };
    }
    return buildParsedSpotifyEntity(normalizedUrl, match[1], match[2]);
  } catch {
    return null;
  }
}

let spotifyIframeApiPromise = null;

function loadSpotifyIframeApi() {
  if (window.__mqSpotifyIFrameAPI) {
    return Promise.resolve(window.__mqSpotifyIFrameAPI);
  }
  if (spotifyIframeApiPromise) {
    return spotifyIframeApiPromise;
  }

  spotifyIframeApiPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (api) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (api) {
        window.__mqSpotifyIFrameAPI = api;
      } else {
        spotifyIframeApiPromise = null;
      }
      resolve(api || null);
    };

    const timer = window.setTimeout(() => finish(null), 8000);

    const prevHandler = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      if (typeof prevHandler === 'function') {
        try {
          prevHandler(IFrameAPI);
        } catch {
          // Ignore errors in external handlers
        }
      }
      finish(IFrameAPI);
    };

    if (!document.querySelector('script[data-mq-spotify-iframe-api]')) {
      const script = document.createElement('script');
      script.src = 'https://open.spotify.com/embed/iframe-api/v1';
      script.async = true;
      script.dataset.mqSpotifyIframeApi = '1';
      script.onerror = () => finish(null);
      document.head.appendChild(script);
    }
  });

  return spotifyIframeApiPromise;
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

function createEmptyEmbedPlaybackState() {
  return {
    playingUri: null,
    position: 0,
    maxPosition: 0,
    duration: 0,
    isPaused: true,
    isBuffering: false,
    hasStarted: false,
    lastActiveAt: 0,
    endedSignature: null,
  };
}

export class MusicPlayerController {
  constructor() {
    this.tracks = SAMPLE_TRACKS.map((t) => ({ ...t }));
    this.idx = 0;
    this.isPlaying = false;
    this.playToken = 0;

    // Spotify Embed IFrame API state
    this.spotifyController = null;
    this._spotifyControllerPromise = null;
    this._embedReady = false;
    this._loadedEmbedUri = null;
    this._pendingEmbedUri = null;
    this._pendingEmbedAutoPlay = false;
    this._embedFallbackMode = false;
    this._embedDesiredPlaying = false;
    this._activeEmbedFallbackForTrack = false;
    this._embedEndGraceTimer = null;
    this._embedWatchdogTimer = null;
    this._embedPlayRetryTimer = null;
    this._embedPlayRetryTimer2 = null;
    this._embedVerifyTimer = null;
    this.embedPlayback = createEmptyEmbedPlaybackState();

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
    this.controlsWrap = document.querySelector('.turntable-controls');

    this.renderTrack();
    this.bindEvents();
    this.preloadTracks();
  }

  isTrackUsingEmbed(track) {
    return Boolean(track && (track.useSpotifyEmbed || this._activeEmbedFallbackForTrack) && (track.spotifyUri || track.spotifyEmbedUrl));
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
      track._resolving = null;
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
      const current = this.tracks[this.idx];
      if (this.isPlaying && !this.isTrackUsingEmbed(current)) {
        this.switchTrack(1, { autoPlay: true });
      }
    });

    this.audioEl.addEventListener('error', async () => {
      const track = this.tracks[this.idx];
      if (!this.isPlaying || !track || this.isTrackUsingEmbed(track)) return;

      // Try re-resolving an expired iTunes preview once before giving up
      if (!track._retriedResolve) {
        track._retriedResolve = true;
        track.previewUrl = null;
        const ok = await this.ensureTrackResolved(track);
        if (ok && this.isPlaying && this.tracks[this.idx] === track) {
          this.playCurrentTrack();
          return;
        }
      }
      this.setVisualPlaying(false, 'Chạm Phát lại hoặc mở Spotify ↗');
    });

    this.spotifyLink?.addEventListener('click', () => {
      if (this.isPlaying) {
        this.pauseAllAudio();
        this.setVisualPlaying(false, 'Đang mở trên Spotify');
      }
    });

    // Warm up Spotify IFrame API as soon as user focuses the link input
    this.urlInput?.addEventListener('focus', () => {
      this.urlInput?.classList.remove('is-invalid');
      loadSpotifyIframeApi();
    });

    this.urlInput?.addEventListener('input', () => {
      this.urlInput?.classList.remove('is-invalid');
    });

    this.linkForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawUrl = this.urlInput?.value.trim();
      const parsed = parseSpotifyUrl(rawUrl);
      if (!parsed) {
        this.urlInput?.classList.add('is-invalid');
        if (this.islandSub) {
          this.islandSub.textContent = 'Hãy dán link bài hát/playlist Spotify hợp lệ';
        }
        return;
      }
      this.urlInput?.classList.remove('is-invalid');
      await this.attachSpotifyUrl(parsed);
    });
  }

  clearEmbedTimers() {
    window.clearTimeout(this._embedEndGraceTimer);
    window.clearTimeout(this._embedWatchdogTimer);
    window.clearTimeout(this._embedPlayRetryTimer);
    window.clearTimeout(this._embedPlayRetryTimer2);
    window.clearTimeout(this._embedVerifyTimer);
    this._embedEndGraceTimer = null;
    this._embedWatchdogTimer = null;
    this._embedPlayRetryTimer = null;
    this._embedPlayRetryTimer2 = null;
    this._embedVerifyTimer = null;
  }

  resetEmbedPlaybackState() {
    this.clearEmbedTimers();
    this.embedPlayback = createEmptyEmbedPlaybackState();
  }

  getEmbedHeightForTrack(track) {
    if (isCollectionKind(track?.kind)) return 152;
    const url = track?.spotifyEmbedUrl || '';
    if (url.includes('/album/') || url.includes('/playlist/') || url.includes('/show/')) {
      return 152;
    }
    return 80;
  }

  syncEmbedIframeHeight(track) {
    const iframe = this.embedWrap?.querySelector('iframe');
    if (!iframe) return;
    const h = String(this.getEmbedHeightForTrack(track));
    if (iframe.getAttribute('height') !== h) {
      iframe.setAttribute('height', h);
      iframe.style.height = `${h}px`;
    }
  }

  async ensureSpotifyController(initialTrack) {
    if (this.spotifyController) return this.spotifyController;
    if (this._spotifyControllerPromise) return this._spotifyControllerPromise;

    this._spotifyControllerPromise = (async () => {
      const IFrameAPI = await loadSpotifyIframeApi();
      if (!IFrameAPI || !this.embedWrap) {
        this._embedFallbackMode = true;
        this._spotifyControllerPromise = null;
        return null;
      }

      // Prepare a clean mount element for IFrameAPI.createController
      this.embedWrap.innerHTML = '';
      const mountEl = document.createElement('div');
      mountEl.id = 'spotify-embed-mount';
      this.embedWrap.appendChild(mountEl);

      const initialUri = initialTrack?.spotifyUri || SAMPLE_TRACKS[0].spotifyUri;
      const options = {
        width: '100%',
        height: this.getEmbedHeightForTrack(initialTrack),
        uri: initialUri,
        theme: 0,
      };

      return new Promise((resolve) => {
        let resolved = false;
        const safetyTimer = window.setTimeout(() => {
          if (!resolved) {
            resolved = true;
            this._embedFallbackMode = true;
            this._spotifyControllerPromise = null;
            resolve(null);
          }
        }, 8000);

        IFrameAPI.createController(mountEl, options, (controller) => {
          window.clearTimeout(safetyTimer);
          this.spotifyController = controller;
          this._embedFallbackMode = false;
          this._loadedEmbedUri = initialUri;

          controller.addListener('ready', () => {
            this._embedReady = true;
            const current = this.tracks[this.idx];
            if (current && this.isTrackUsingEmbed(current)) {
              this.syncEmbedIframeHeight(current);
              this.updatePlayButtonForEmbed(current);
            }

            if (this._pendingEmbedUri && this._pendingEmbedUri !== this._loadedEmbedUri) {
              const nextUri = this._pendingEmbedUri;
              this._loadedEmbedUri = nextUri;
              this._pendingEmbedUri = null;
              try {
                controller.loadUri(nextUri);
              } catch {
                // Ignore transient errors
              }
            } else {
              this._pendingEmbedUri = null;
            }

            if (this._pendingEmbedAutoPlay && this.isTrackUsingEmbed(this.tracks[this.idx])) {
              this._pendingEmbedAutoPlay = false;
              this.startSpotifyControllerPlayback(controller, this.tracks[this.idx], this.playToken, false);
            }
          });

          controller.addListener('playback_started', (e) => {
            this.handleSpotifyPlaybackStarted(e);
          });

          controller.addListener('playback_update', (e) => {
            this.handleSpotifyPlaybackUpdate(e);
          });

          if (!resolved) {
            resolved = true;
            resolve(controller);
          }
        });
      });
    })();

    return this._spotifyControllerPromise;
  }

  handleSpotifyPlaybackStarted(e) {
    const track = this.tracks[this.idx];
    if (!this.isTrackUsingEmbed(track)) return;

    const playingURI = e?.data?.playingURI || null;
    if (playingURI && !isCollectionKind(track.kind) && track.spotifyUri && playingURI !== track.spotifyUri) {
      return;
    }

    this.clearEmbedTimers();
    this._embedDesiredPlaying = true;
    this.embedPlayback.playingUri = playingURI || this.embedPlayback.playingUri;
    this.embedPlayback.hasStarted = true;
    this.embedPlayback.isPaused = false;
    this.embedPlayback.isBuffering = false;
    this.embedPlayback.position = 0;
    this.embedPlayback.maxPosition = 0;
    this.embedPlayback.endedSignature = null;
    this.embedPlayback.lastActiveAt = performance.now();

    // Ensure HTMLAudioElement is silent while Spotify embed plays
    this.pauseHtmlAudioOnly();
    this.setVisualPlaying(true, `Đang phát · ${track.title}`);
  }

  handleSpotifyPlaybackUpdate(e) {
    const track = this.tracks[this.idx];
    if (!this.isTrackUsingEmbed(track)) return;

    const data = e?.data;
    if (!data) return;

    const position = Number(data.position) || 0;
    const duration = Number(data.duration) || 0;
    const isPaused = Boolean(data.isPaused);
    const isBuffering = Boolean(data.isBuffering);
    const playingURI = data.playingURI || null;

    // Ignore stale events from a previously loaded single track during loadUri() transition
    if (playingURI && !isCollectionKind(track.kind) && track.spotifyUri && playingURI !== track.spotifyUri) {
      return;
    }

    const now = performance.now();
    const prev = { ...this.embedPlayback };

    // Inside a playlist or album, Spotify may advance to another track on its own
    if (playingURI && prev.playingUri && playingURI !== prev.playingUri) {
      this.clearEmbedTimers();
      this.embedPlayback = createEmptyEmbedPlaybackState();
      this.embedPlayback.playingUri = playingURI;
    } else if (playingURI) {
      this.embedPlayback.playingUri = playingURI;
    }

    if (!isPaused) {
      window.clearTimeout(this._embedEndGraceTimer);
      this._embedEndGraceTimer = null;
      window.clearTimeout(this._embedPlayRetryTimer);
      this._embedPlayRetryTimer = null;
      window.clearTimeout(this._embedPlayRetryTimer2);
      this._embedPlayRetryTimer2 = null;
      window.clearTimeout(this._embedVerifyTimer);
      this._embedVerifyTimer = null;

      this._embedDesiredPlaying = true;
      this.embedPlayback.hasStarted = true;
      this.embedPlayback.isPaused = false;
      this.embedPlayback.isBuffering = isBuffering;
      this.embedPlayback.position = position;
      if (duration > 0) this.embedPlayback.duration = duration;
      if (position > this.embedPlayback.maxPosition) {
        this.embedPlayback.maxPosition = position;
      }
      this.embedPlayback.lastActiveAt = now;

      this.pauseHtmlAudioOnly();
      if (!this.isPlaying) {
        this.setVisualPlaying(true, `Đang phát · ${track.title}`);
      }

      this.scheduleEmbedWatchdog(track);
      return;
    }

    // isPaused === true
    window.clearTimeout(this._embedWatchdogTimer);
    this._embedWatchdogTimer = null;

    const effectiveDuration = duration > 0 ? duration : prev.duration;
    const elapsedSinceActive = prev.lastActiveAt ? Math.min(Math.max(0, now - prev.lastActiveAt), 5000) : 0;
    const estimatedPos = prev.isPaused ? prev.position : prev.position + elapsedSinceActive;
    const estimatedMax = Math.max(prev.maxPosition, position, estimatedPos);

    this.embedPlayback.isPaused = true;
    this.embedPlayback.isBuffering = isBuffering;
    this.embedPlayback.position = position;
    if (duration > 0) this.embedPlayback.duration = duration;

    // Detect natural end of track across all Spotify Embed reporting styles:
    // 1. Paused right at duration (e.g. position === duration or within 1.2s)
    // 2. Paused and cursor reset back to 0 right after approaching duration
    // 3. Unauthenticated 30s preview ended and cursor snapped back to 0 (~26s-33s)
    const reachedDuration = effectiveDuration > 0 && position >= effectiveDuration - 1200;
    const resetAfterDuration =
      effectiveDuration > 0 &&
      position <= 1200 &&
      estimatedMax >= effectiveDuration - 2500;
    const resetAfterPreviewCap =
      !prev.isPaused &&
      position === 0 &&
      estimatedMax >= 26000 &&
      estimatedMax <= 33000;

    if (prev.hasStarted && (reachedDuration || resetAfterDuration || resetAfterPreviewCap)) {
      this.triggerEmbedAutoAdvance(track);
      return;
    }

    // Otherwise this is a genuine manual pause (or initial paused state before play)
    this._embedDesiredPlaying = false;
    if (this.isPlaying) {
      this.setVisualPlaying(false, `Đã tạm dừng · ${track.title}`);
    }
  }

  scheduleEmbedWatchdog(track) {
    window.clearTimeout(this._embedWatchdogTimer);
    this._embedWatchdogTimer = null;

    if (this.embedPlayback.isBuffering) return;
    const dur = this.embedPlayback.duration;
    if (!dur || dur <= 0) return;

    const remaining = Math.max(500, dur - this.embedPlayback.position + 1500);
    const trackSnapshot = track;
    const playingUriSnapshot = this.embedPlayback.playingUri;

    this._embedWatchdogTimer = window.setTimeout(() => {
      if (this.tracks[this.idx] !== trackSnapshot) return;
      if (!this.embedPlayback.hasStarted) return;
      if (this.embedPlayback.playingUri !== playingUriSnapshot) return;
      if (this.embedPlayback.isBuffering) return;

      // Only advance via watchdog if track was still active and time ran past duration
      const elapsed = performance.now() - this.embedPlayback.lastActiveAt;
      if (!this.embedPlayback.isPaused && this.embedPlayback.position + elapsed >= dur - 600) {
        this.triggerEmbedAutoAdvance(trackSnapshot);
      }
    }, remaining);
  }

  triggerEmbedAutoAdvance(track) {
    const signature = `${this.idx}:${track.spotifyUri || track.spotifyEmbedUrl}:${this.embedPlayback.playingUri || ''}`;
    if (this.embedPlayback.endedSignature === signature) return;
    this.embedPlayback.endedSignature = signature;

    window.clearTimeout(this._embedWatchdogTimer);
    this._embedWatchdogTimer = null;
    window.clearTimeout(this._embedEndGraceTimer);

    // Give playlists/albums a brief window so Spotify's own internal queue can
    // advance to the next item; if it does, playback_started cancels this timer.
    const delayMs = isCollectionKind(track.kind) ? 1800 : 350;
    const expectedIdx = this.idx;

    this._embedEndGraceTimer = window.setTimeout(() => {
      this._embedEndGraceTimer = null;
      if (this.idx !== expectedIdx) return;
      this.switchTrack(1, { autoPlay: true, fromSpotifyEnd: true });
    }, delayMs);
  }

  renderStaticFallbackIframe(track) {
    if (!this.embedWrap) return;
    const embedUrl = track.spotifyEmbedUrl || (track.kind && track.id ? `https://open.spotify.com/embed/${track.kind}/${track.id}` : null);
    if (!embedUrl) return;

    let iframe = this.embedWrap.querySelector('iframe[data-mq-fallback-iframe]');
    if (!iframe) {
      this.embedWrap.innerHTML = '';
      iframe = document.createElement('iframe');
      iframe.dataset.mqFallbackIframe = '1';
      iframe.title = 'Trình phát Spotify';
      iframe.width = '100%';
      iframe.frameBorder = '0';
      iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      iframe.loading = 'lazy';
      this.embedWrap.appendChild(iframe);
    }

    const sep = embedUrl.includes('?') ? '&' : '?';
    const src = `${embedUrl}${sep}theme=0`;
    if (iframe.getAttribute('src') !== src) {
      iframe.setAttribute('src', src);
    }
    iframe.height = String(this.getEmbedHeightForTrack(track));
  }

  updatePlayButtonForEmbed(track) {
    if (!this.playBtnLabel) return;
    if (this._embedFallbackMode && !this.spotifyController) {
      this.playBtnLabel.textContent = 'Bấm ▶ Spotify ↓';
      this.playBtn?.setAttribute('aria-disabled', 'true');
      this.controlsWrap?.classList.add('is-embed-mode');
    } else {
      this.playBtnLabel.textContent = this.isPlaying ? 'Tạm dừng' : 'Phát nhạc';
      this.playBtn?.removeAttribute('aria-disabled');
      this.controlsWrap?.classList.remove('is-embed-mode');
    }
    if (track && this.isTrackUsingEmbed(track)) {
      this.syncEmbedIframeHeight(track);
    }
  }

  async syncSpotifyEmbed(track, { autoPlay = false, restartFromStart = false } = {}) {
    if (!this.embedWrap) return;
    const token = this.playToken;

    if (!this.isTrackUsingEmbed(track)) {
      this.embedWrap.hidden = true;
      if (this.playBtnLabel) {
        this.playBtnLabel.textContent = this.isPlaying ? 'Tạm dừng' : 'Phát nhạc';
      }
      this.playBtn?.removeAttribute('aria-disabled');
      this.controlsWrap?.classList.remove('is-embed-mode');
      return;
    }

    this.embedWrap.hidden = false;
    this.updatePlayButtonForEmbed(track);

    if (!track.spotifyUri) {
      this._embedFallbackMode = true;
      this.renderStaticFallbackIframe(track);
      this.updatePlayButtonForEmbed(track);
      return;
    }

    if (autoPlay) {
      this._embedDesiredPlaying = true;
      this._pendingEmbedAutoPlay = true;
      if (this.islandSub) {
        this.islandSub.textContent = `Đang chuyển sang · ${track.title}`;
      }
    }

    const controller = await this.ensureSpotifyController(track);
    if (token !== this.playToken || this.tracks[this.idx] !== track) return;

    if (!controller) {
      this.renderStaticFallbackIframe(track);
      this.updatePlayButtonForEmbed(track);
      if (autoPlay) {
        this.setVisualPlaying(false, 'Bấm ▶ Spotify bên dưới');
      }
      return;
    }

    this.syncEmbedIframeHeight(track);
    this.updatePlayButtonForEmbed(track);

    const uriChanged = this._loadedEmbedUri !== track.spotifyUri;
    if (uriChanged) {
      this.resetEmbedPlaybackState();
      if (this._embedReady) {
        this._loadedEmbedUri = track.spotifyUri;
        this._pendingEmbedUri = null;
        try {
          controller.loadUri(track.spotifyUri);
        } catch {
          // Ignore transient load error
        }
      } else {
        this._pendingEmbedUri = track.spotifyUri;
      }
    } else if (restartFromStart && this._embedReady) {
      try {
        controller.seek?.(0);
      } catch {
        // Ignore if seek is unavailable before playback starts
      }
    }

    if (autoPlay) {
      this.startSpotifyControllerPlayback(controller, track, token, uriChanged);
    }
  }

  startSpotifyControllerPlayback(controller, track, token, uriChanged) {
    if (!this._embedReady) {
      // Ready listener will call controller.play() once initialized
      this._pendingEmbedAutoPlay = true;
      return;
    }

    this._pendingEmbedAutoPlay = false;
    try {
      controller.play();
    } catch {
      // Ignore if browser blocks autoplay
    }

    // After loadUri(), Spotify's iframe occasionally needs a beat before accepting play()
    if (uriChanged) {
      const retryPlay = () => {
        if (token !== this.playToken || this.tracks[this.idx] !== track) return;
        if (this._embedDesiredPlaying && this.embedPlayback.isPaused && !this.embedPlayback.hasStarted) {
          try {
            controller.play();
          } catch {
            // Ignore
          }
        }
      };
      window.clearTimeout(this._embedPlayRetryTimer);
      window.clearTimeout(this._embedPlayRetryTimer2);
      this._embedPlayRetryTimer = window.setTimeout(retryPlay, 450);
      this._embedPlayRetryTimer2 = window.setTimeout(retryPlay, 1150);
    }

    // Verify playback actually started (handles strict browser autoplay blocks cleanly)
    window.clearTimeout(this._embedVerifyTimer);
    this._embedVerifyTimer = window.setTimeout(() => {
      if (token !== this.playToken || this.tracks[this.idx] !== track) return;
      if (this.embedPlayback.isPaused) {
        this._embedDesiredPlaying = false;
        this.setVisualPlaying(false, 'Bấm ▶ hoặc Phát nhạc để nghe');
      }
    }, 3500);
  }

  async attachSpotifyUrl(parsed) {
    const rawUrl = parsed.rawUrl;
    const lookupUrl = parsed.canonicalUrl || rawUrl;

    if (this.islandSub) {
      this.islandSub.textContent = 'Đang lấy thông tin Spotify...';
    }

    let data = null;
    try {
      const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = abortCtrl ? window.setTimeout(() => abortCtrl.abort(), 6000) : null;
      const res = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(lookupUrl)}`,
        abortCtrl ? { signal: abortCtrl.signal } : undefined
      );
      if (timeoutId) window.clearTimeout(timeoutId);
      if (res.ok) {
        data = await res.json();
      }
    } catch {
      data = null;
    }

    const resolvedFromEmbed = data?.iframe_url ? parseSpotifyUrl(data.iframe_url) : null;
    const kind = parsed.id ? parsed.kind : (resolvedFromEmbed?.kind || parsed.kind || 'track');
    const id = parsed.id || resolvedFromEmbed?.id || null;
    const spotifyUri = parsed.uri || resolvedFromEmbed?.uri || (id ? `spotify:${kind}:${id}` : null);
    const embedBase = data?.iframe_url || parsed.embedUrl || resolvedFromEmbed?.embedUrl || null;
    const canonicalUrl = id ? `https://open.spotify.com/${kind}/${id}` : lookupUrl;

    if (!embedBase && !spotifyUri) {
      this.tracks[this.idx].spotifyUrl = rawUrl;
      this.renderTrack();
      if (this.islandSub) {
        this.islandSub.textContent = 'Không nhận diện được bài hát Spotify';
      }
      return;
    }

    // Deduplicate if this Spotify link is already in the playlist
    const existingIndex = spotifyUri
      ? this.tracks.findIndex((t) => t.spotifyUri === spotifyUri)
      : this.tracks.findIndex((t) => t.spotifyEmbedUrl === embedBase);

    const title = data?.title || (existingIndex >= 0 ? this.tracks[existingIndex].title : 'Bài hát từ Spotify');
    const artist = KIND_LABELS[kind] || 'Trình phát Spotify chính thức';

    const newTrack = {
      title,
      artist,
      kind,
      id,
      spotifyUri,
      spotifyUrl: canonicalUrl,
      spotifyEmbedUrl: embedBase,
      useSpotifyEmbed: true,
      cover: data?.thumbnail_url || (existingIndex >= 0 ? this.tracks[existingIndex].cover : this.tracks[0].cover),
      hasCustomCover: Boolean(data?.thumbnail_url),
      previewUrl: null,
    };

    if (existingIndex >= 0) {
      this.tracks.splice(existingIndex, 1);
    }

    this.tracks.unshift(newTrack);
    this.idx = 0;
    this.playToken++;
    this._activeEmbedFallbackForTrack = false;
    this.pauseAllAudio();
    this.resetEmbedPlaybackState();
    this.isPlaying = false;
    if (this.urlInput) this.urlInput.value = '';

    this.renderTrack({ autoPlayEmbed: true, restartEmbed: true });
  }

  applyPendingSeek() {
    if (this._pendingSeek == null || this.audioEl.readyState < 1) return;
    const target = this._pendingSeek;
    if (target <= 0) {
      this._pendingSeek = null;
      return;
    }
    try {
      this.audioEl.currentTime = target;
      this._pendingSeek = null;
    } catch {
      // Keep _pendingSeek so 'playing' event can retry once buffered
    }
  }

  switchTrack(dir, options = {}) {
    const shouldAutoPlay = options.autoPlay ?? this.isPlaying;
    this.playToken++;
    this.resetEmbedPlaybackState();
    this._activeEmbedFallbackForTrack = false;

    this.pauseAllAudio();

    this.idx = (this.idx + dir + this.tracks.length) % this.tracks.length;
    const nextTrack = this.tracks[this.idx];
    this._pendingSeek = nextTrack.startOffset || 0;

    if (nextTrack.useSpotifyEmbed) {
      this.isPlaying = false;
      this.widget?.classList.remove('is-playing');
      this.renderTrack({ autoPlayEmbed: shouldAutoPlay, restartEmbed: true });
      return;
    }

    if (shouldAutoPlay) {
      this.isPlaying = true;
      this.renderTrack();
      this.playCurrentTrack({ fromAutoAdvance: Boolean(options.autoPlay) });
    } else {
      this.setVisualPlaying(false);
      this.renderTrack();
    }
  }

  renderTrack({ autoPlayEmbed = false, restartEmbed = false } = {}) {
    const t = this.tracks[this.idx];
    if (!t) return;

    if (this.islandCover) this.islandCover.src = t.cover;
    if (this.vinylCover) this.vinylCover.src = t.cover;
    if (this.islandTitle) this.islandTitle.textContent = `${t.title} · Spotify`;
    if (this.ttTitle) this.ttTitle.textContent = t.title;
    if (this.ttArtist) this.ttArtist.textContent = t.artist;
    if (this.spotifyLink) this.spotifyLink.href = t.spotifyUrl;

    this.syncSpotifyEmbed(t, { autoPlay: autoPlayEmbed, restartFromStart: restartEmbed });

    if (this.islandSub) {
      if (this.isTrackUsingEmbed(t)) {
        if (this.isPlaying) {
          this.islandSub.textContent = `Đang phát · ${t.title}`;
        } else if (autoPlayEmbed) {
          this.islandSub.textContent = `Đang tải · ${t.title}`;
        } else {
          this.islandSub.textContent = 'Bấm Phát nhạc hoặc ▶ Spotify';
        }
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
    const current = this.tracks[this.idx];
    if (this.playBtnLabel) {
      if (this.isTrackUsingEmbed(current) && this._embedFallbackMode && !this.spotifyController) {
        this.playBtnLabel.textContent = 'Bấm ▶ Spotify ↓';
      } else {
        this.playBtnLabel.textContent = playing ? 'Tạm dừng' : 'Phát nhạc';
      }
    }
    if (this.islandSub) {
      const idleHint = isTouchDevice() ? 'Chạm để mở đĩa than' : 'Di chuột để mở đĩa than';
      this.islandSub.textContent = subtext ?? (playing ? 'Đang phát · Chạm mở đĩa' : idleHint);
    }
  }

  togglePlay() {
    const track = this.tracks[this.idx];
    if (!track) return;

    if (this.isTrackUsingEmbed(track)) {
      if (this.spotifyController && this._embedReady) {
        if (this.isPlaying) {
          this._embedDesiredPlaying = false;
          this.clearEmbedTimers();
          try {
            this.spotifyController.pause();
          } catch {
            // Ignore
          }
          this.setVisualPlaying(false, `Đã tạm dừng · ${track.title}`);
        } else {
          this._embedDesiredPlaying = true;
          this.pauseHtmlAudioOnly();
          this.playToken++;
          this.startSpotifyControllerPlayback(this.spotifyController, track, this.playToken, false);
          if (this.islandSub) {
            this.islandSub.textContent = `Đang phát · ${track.title}`;
          }
        }
      } else if (!this._embedFallbackMode) {
        this.playToken++;
        this.syncSpotifyEmbed(track, { autoPlay: true });
      } else if (this.islandSub) {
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

  async playCurrentTrack({ fromAutoAdvance = false } = {}) {
    const token = ++this.playToken;
    this.pauseAllAudio();

    const track = this.tracks[this.idx];
    if (!track || this.isTrackUsingEmbed(track)) {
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
          if (this.audioEl.ended || this.audioEl.currentTime === 0) {
            this._pendingSeek = track.startOffset || 0;
          }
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
        // If browser blocked HTMLAudioElement autoplay after a Spotify iframe finished,
        // seamlessly continue playback inside the already-active Spotify Embed controller!
        if (fromAutoAdvance && err?.name === 'NotAllowedError' && track.spotifyUri && this.spotifyController) {
          this._activeEmbedFallbackForTrack = true;
          this.isPlaying = false;
          this.syncSpotifyEmbed(track, { autoPlay: true });
          return;
        }
        this.setVisualPlaying(false, 'Chạm lại Phát nhạc để nghe');
        return;
      }
    }

    await this.ensureTrackResolved(track);
    if (token !== this.playToken || !this.isPlaying) return;

    if (track.previewUrl) {
      try {
        this._pendingSeek = track.startOffset || 0;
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

  pauseHtmlAudioOnly() {
    try {
      this.audioEl.pause();
    } catch {
      // Ignore if uninitialized
    }
  }

  pauseSpotifyEmbedOnly() {
    this._embedDesiredPlaying = false;
    this._pendingEmbedAutoPlay = false;
    this.clearEmbedTimers();
    if (this.spotifyController) {
      try {
        this.spotifyController.pause();
      } catch {
        // Ignore if not yet ready
      }
    }
  }

  pauseAllAudio() {
    this.pauseHtmlAudioOnly();
    this.pauseSpotifyEmbedOnly();
  }
}
