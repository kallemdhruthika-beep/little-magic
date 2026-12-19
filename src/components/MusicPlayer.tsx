import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Link2,
  ListMusic,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MusicBoxFallback, MELODY_TOTAL_DURATION } from '../utils/celebration';
import { clearCakeSong, loadCakeSong, saveCakeSong } from '../utils/cakeAudio';

export interface MusicPlayerHandle {
  /** Unlocks audio context silently on an earlier tap (keeps music paused until photo opens) */
  unlockSilently: () => void;
  /** Synchronously starts playback inside a user tap handler for mobile reliability */
  playNow: () => void;
  /** Immediately stops/pauses playback */
  stopNow: () => void;
}

interface MusicPlayerProps {
  /** Keeps the default track title spoiler-free until the surprise reveal has occurred */
  isRevealed?: boolean;
  /** Hidden from normal viewers; shown only in Creator Setup mode (?setup=1 or 3 taps on title) */
  visible?: boolean;
  /** Optional close callback when closing Creator Setup */
  onClose?: () => void;
  /** Called whenever the custom cake-cutting song is updated or reset */
  onCakeSongChange?: () => void;
}

const DEFAULT_SONG_SRC = '/assets/birthday-song.mp3';
const IDB_NAME = 'a_little_magic_playlist_db';
const IDB_STORE = 'songs';

interface StoredSong {
  id: string;
  name: string;
  blob?: Blob;
  remoteUrl?: string;
  addedAt: number;
}

interface PlaylistSong {
  id: string;
  name: string;
  url: string;
  isObjectUrl: boolean;
}

function isValidAudioUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function guessNameFromUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    const last = u.pathname.split('/').filter(Boolean).pop();
    if (last) return cleanTrackName(decodeURIComponent(last));
    return u.hostname.replace(/^www\./, '') || 'Audio Link';
  } catch {
    return 'Audio Link';
  }
}

function openPlaylistDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveSongToDb(song: StoredSong): Promise<void> {
  try {
    const db = await openPlaylistDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(song);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully skip persistence if storage is unavailable
  }
}

async function loadSongsFromDb(): Promise<StoredSong[]> {
  try {
    const db = await openPlaylistDb();
    const list = await new Promise<StoredSong[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve((req.result as StoredSong[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => a.addedAt - b.addedAt);
  } catch {
    return [];
  }
}

async function deleteSongFromDb(id: string): Promise<void> {
  try {
    const db = await openPlaylistDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage errors
  }
}

function cleanTrackName(filename: string): string {
  return (
    filename
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Favorite Song'
  );
}

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const MusicPlayer = forwardRef<MusicPlayerHandle, MusicPlayerProps>(
  function MusicPlayer({ isRevealed = false, visible = false, onClose, onCakeSongChange }, ref) {
    const audioRef = useRef<HTMLVideoElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const cakeFileInputRef = useRef<HTMLInputElement | null>(null);
    const fallbackRef = useRef<MusicBoxFallback | null>(null);
    const playlistRef = useRef<PlaylistSong[]>([]);
    const startedOnceRef = useRef(false);
    const isPlayingRef = useRef(false);

    const [playlist, setPlaylist] = useState<PlaylistSong[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [volume, setVolume] = useState(0.7);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(MELODY_TOTAL_DURATION);
    const [useFallback, setUseFallback] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [showLinkInput, setShowLinkInput] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [linkName, setLinkName] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [cakeSongName, setCakeSongName] = useState<string | null>(null);

    playlistRef.current = playlist;
    isPlayingRef.current = isPlaying;

    const hasCustomSongs = playlist.length > 0;
    const activeSong = hasCustomSongs ? playlist[activeIndex % playlist.length] : null;
    const currentAudioSrc = activeSong ? activeSong.url : DEFAULT_SONG_SRC;

    const useFallbackRef = useRef(useFallback);
    const hasCustomSongsRef = useRef(hasCustomSongs);
    useFallbackRef.current = useFallback;
    hasCustomSongsRef.current = hasCustomSongs;

    const startPlaybackSync = (forceAudioElement = false) => {
      if (!forceAudioElement && useFallbackRef.current && !hasCustomSongsRef.current) {
        fallbackRef.current?.start();
        setIsPlaying(true);
        startedOnceRef.current = true;
        return;
      }

      const media = audioRef.current;
      if (!media) {
        fallbackRef.current?.start();
        setIsPlaying(true);
        startedOnceRef.current = true;
        return;
      }

      fallbackRef.current?.pause();
      try {
        // Call play() directly inside the user gesture stack so iOS/Android never blocks it
        const promise = media.play();
        setIsPlaying(true);
        startedOnceRef.current = true;
        if (promise && typeof promise.then === 'function') {
          promise
            .then(() => {
              setUseFallback(false);
            })
            .catch(() => {
              if (!hasCustomSongsRef.current) {
                setUseFallback(true);
                fallbackRef.current?.start();
                setIsPlaying(true);
              } else {
                // Retry fallback gently if custom media failed
                setUseFallback(true);
                fallbackRef.current?.start();
                setStatusMessage('Tap Play if your browser paused audio.');
                window.setTimeout(() => setStatusMessage(null), 3200);
              }
            });
        }
      } catch {
        setUseFallback(true);
        fallbackRef.current?.start();
        setIsPlaying(true);
        startedOnceRef.current = true;
      }
    };

    const pausePlaybackSync = () => {
      fallbackRef.current?.pause();
      audioRef.current?.pause();
      setIsPlaying(false);
    };

    // Expose synchronous imperative methods for mobile tap autoplay & auto-stop
    useImperativeHandle(ref, () => ({
      unlockSilently: () => {
        // Pre-warm HTML5 media element quietly on mobile without audible sound
        const media = audioRef.current;
        if (media && !startedOnceRef.current) {
          media.load();
        }
      },
      playNow: () => {
        startPlaybackSync(hasCustomSongsRef.current);
      },
      stopNow: () => {
        pausePlaybackSync();
      },
    }));

    // Revoke object URLs on unmount
    useEffect(() => {
      return () => {
        playlistRef.current.forEach((song) => {
          if (song.isObjectUrl) URL.revokeObjectURL(song.url);
        });
      };
    }, []);

    // Load saved favorite songs playlist from IndexedDB
    useEffect(() => {
      let mounted = true;
      void loadSongsFromDb().then((stored) => {
        if (!mounted || stored.length === 0) return;
        const hydrated: PlaylistSong[] = [];
        for (const s of stored) {
          if (s.blob) {
            hydrated.push({
              id: s.id,
              name: s.name,
              url: URL.createObjectURL(s.blob),
              isObjectUrl: true,
            });
          } else if (s.remoteUrl) {
            hydrated.push({
              id: s.id,
              name: s.name,
              url: s.remoteUrl,
              isObjectUrl: false,
            });
          }
        }
        if (hydrated.length === 0) return;
        setPlaylist(hydrated);
        setActiveIndex(0);
        setUseFallback(false);
      });
      void loadCakeSong().then((saved) => {
        if (mounted && saved?.name) setCakeSongName(saved.name);
      });
      return () => {
        mounted = false;
      };
    }, []);

    // Initialize gentle music-box fallback controller
    useEffect(() => {
      const fallback = new MusicBoxFallback((cur, tot) => {
        setCurrentTime(cur);
        setDuration(tot);
      });
      fallback.setVolume(volume);
      fallbackRef.current = fallback;

      return () => {
        fallback.destroy();
        fallbackRef.current = null;
      };
    }, []);

    // Keep media element synced & auto-advance through favorite songs
    useEffect(() => {
      const media = audioRef.current;
      if (!media) return;
      media.volume = volume;
      media.muted = isMuted;

      const handleError = () => {
        if (!hasCustomSongsRef.current) {
          setUseFallback(true);
        } else {
          setStatusMessage('Skipped unreadable audio file.');
          window.setTimeout(() => setStatusMessage(null), 2600);
          if (playlistRef.current.length > 1) {
            setActiveIndex((prev) => (prev + 1) % playlistRef.current.length);
          } else {
            setUseFallback(true);
          }
        }
      };
      const handleTimeUpdate = () => setCurrentTime(media.currentTime);
      const handleLoadedMeta = () => {
        if (Number.isFinite(media.duration) && media.duration > 0) {
          setDuration(media.duration);
          setUseFallback(false);
        }
      };
      const handleEnded = () => {
        if (playlistRef.current.length > 1) {
          setActiveIndex((prev) => (prev + 1) % playlistRef.current.length);
        } else {
          media.currentTime = 0;
          void media.play().catch(() => undefined);
        }
      };
      const handlePlay = () => setIsPlaying(true);
      const handlePause = () => setIsPlaying(false);

      media.addEventListener('error', handleError);
      media.addEventListener('timeupdate', handleTimeUpdate);
      media.addEventListener('loadedmetadata', handleLoadedMeta);
      media.addEventListener('ended', handleEnded);
      media.addEventListener('play', handlePlay);
      media.addEventListener('pause', handlePause);

      return () => {
        media.removeEventListener('error', handleError);
        media.removeEventListener('timeupdate', handleTimeUpdate);
        media.removeEventListener('loadedmetadata', handleLoadedMeta);
        media.removeEventListener('ended', handleEnded);
        media.removeEventListener('play', handlePlay);
        media.removeEventListener('pause', handlePause);
      };
    }, [currentAudioSrc]);

    // Reload & continue playing when switching tracks while already playing
    const lastLoadedSrcRef = useRef<string>(DEFAULT_SONG_SRC);
    useEffect(() => {
      if (lastLoadedSrcRef.current === currentAudioSrc) return;
      lastLoadedSrcRef.current = currentAudioSrc;

      const media = audioRef.current;
      if (!media) return;
      media.load();
      setCurrentTime(0);
      if (isPlayingRef.current) {
        startPlaybackSync(true);
      }
    }, [currentAudioSrc]);

    const togglePlay = () => {
      if (isPlaying) {
        pausePlaybackSync();
      } else {
        startPlaybackSync(hasCustomSongs);
      }
    };

    const toggleMute = () => {
      const next = !isMuted;
      setIsMuted(next);
      if (audioRef.current) audioRef.current.muted = next;
      fallbackRef.current?.setMuted(next);
    };

    const handleVolumeChange = (val: number) => {
      setVolume(val);
      if (val > 0 && isMuted) {
        setIsMuted(false);
        if (audioRef.current) audioRef.current.muted = false;
        fallbackRef.current?.setMuted(false);
      }
      if (audioRef.current) audioRef.current.volume = val;
      fallbackRef.current?.setVolume(val);
    };

    const handleSeek = (val: number) => {
      setCurrentTime(val);
      if (useFallback && !hasCustomSongs) {
        fallbackRef.current?.seek(val);
      } else if (audioRef.current) {
        audioRef.current.currentTime = val;
      }
    };

    const ingestFiles = async (files: File[]) => {
      if (files.length === 0) return;

      const added: PlaylistSong[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const id = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`;
        const name = cleanTrackName(file.name);
        const url = URL.createObjectURL(file);
        added.push({ id, name, url, isObjectUrl: true });
        try {
          await saveSongToDb({ id, name, blob: file, addedAt: Date.now() + i });
        } catch {
          // Keep playing in session even if storage quota is full
        }
      }

      const firstNewIndex = playlist.length;
      setPlaylist((prev) => [...prev, ...added]);
      setUseFallback(false);
      setExpanded(true);
      setActiveIndex(firstNewIndex);
      if (isRevealed) {
        startedOnceRef.current = true;
        setIsPlaying(true);
      }

      setStatusMessage(
        isRevealed
          ? added.length === 1
            ? `Added "${added[0].name}"`
            : `Added ${added.length} favorite songs`
          : added.length === 1
            ? `Saved "${added[0].name}" — plays when photo opens`
            : `Saved ${added.length} songs — plays when photo opens`
      );
      window.setTimeout(() => setStatusMessage(null), 3600);
    };

    const handleAddSongs = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      e.target.value = '';
      await ingestFiles(files);
    };

    const handleAddAudioLink = async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = linkUrl.trim();
      if (!isValidAudioUrl(trimmed)) {
        setStatusMessage('Please paste a valid https:// audio link.');
        window.setTimeout(() => setStatusMessage(null), 2800);
        return;
      }

      const id = `link-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const name = linkName.trim() || guessNameFromUrl(trimmed);
      const newSong: PlaylistSong = { id, name, url: trimmed, isObjectUrl: false };

      await saveSongToDb({ id, name, remoteUrl: trimmed, addedAt: Date.now() });

      const firstNewIndex = playlist.length;
      setPlaylist((prev) => [...prev, newSong]);
      setUseFallback(false);
      setActiveIndex(firstNewIndex);
      if (isRevealed) {
        startedOnceRef.current = true;
        setIsPlaying(true);
      }
      setLinkUrl('');
      setLinkName('');
      setShowLinkInput(false);
      setStatusMessage(
        isRevealed
          ? `Added "${name}"`
          : `Saved "${name}" — plays when photo opens`
      );
      window.setTimeout(() => setStatusMessage(null), 3600);
    };

    const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files ?? []);
      void ingestFiles(files);
    };

    const handleSelectSong = (index: number) => {
      setActiveIndex(index);
      setUseFallback(false);
      startedOnceRef.current = true;
      setIsPlaying(true);
      if (index === activeIndex) {
        startPlaybackSync(true);
      }
    };

    const handlePrevSong = () => {
      if (playlist.length < 2) return;
      setActiveIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
    };

    const handleNextSong = () => {
      if (playlist.length < 2) return;
      setActiveIndex((prev) => (prev + 1) % playlist.length);
    };

    const handleRemoveSong = async (id: string, index: number) => {
      const target = playlist[index];
      if (target?.isObjectUrl) URL.revokeObjectURL(target.url);
      await deleteSongFromDb(id);

      setPlaylist((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (next.length === 0) {
          setActiveIndex(0);
          setUseFallback(false);
        } else if (index < activeIndex) {
          setActiveIndex((curr) => Math.max(0, curr - 1));
        } else if (index === activeIndex) {
          setActiveIndex((curr) => curr % next.length);
        }
        return next;
      });
    };

    const displayTitle = activeSong
      ? activeSong.name
      : isRevealed
        ? useFallback
          ? 'Birthday Music Box'
          : 'Birthday Melody'
        : useFallback
          ? 'Music Box'
          : 'Ambient Melody';

    return (
      <>
        {/* Always-mounted hidden playsInline media element so photo-reveal song plays automatically with zero visible audio UI */}
        <video
          ref={audioRef}
          src={currentAudioSrc}
          preload="metadata"
          playsInline
          loop={playlist.length <= 1}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => void handleAddSongs(e)}
          aria-label="Choose any audio or video file for photo reveal music"
        />
        <input
          ref={cakeFileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const name = cleanTrackName(file.name);
            void saveCakeSong({ name, blob: file }).then(() => {
              setCakeSongName(name);
              onCakeSongChange?.();
              setStatusMessage(`Cake song saved: "${name}"`);
              window.setTimeout(() => setStatusMessage(null), 3200);
            });
          }}
          aria-label="Choose any audio or video file for cake cutting song"
        />

        {/* Visible ONLY in Creator Setup mode (?setup=1 or 3 taps on title) */}
        {visible && (
          <div className="fixed bottom-3 right-3 z-50 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-2 sm:bottom-4 sm:right-4">
            {/* Expanded Playlist & Controls Panel */}
            {(expanded || visible) && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDropFiles}
                className={`animate-fade-up w-[min(340px,calc(100vw-1.5rem))] rounded-2xl border bg-[#140921]/96 px-4 py-3.5 text-xs shadow-2xl transition-colors ${
                  isDragging ? 'border-[#f5df98] bg-[#211036]/96' : 'border-[#dfba5b]/35'
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#f5df98]">
                    <ListMusic className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate font-medium tracking-wide">
                      Hidden Audio Setup {playlist.length > 0 ? `(${playlist.length})` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowLinkInput((prev) => !prev)}
                      title="Add audio link"
                      aria-label="Add audio link"
                      className="gold-outline-btn inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium"
                    >
                      <Link2 className="h-3 w-3 text-[#f5df98]" />
                      <span>Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="gold-outline-btn inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium"
                    >
                      <Plus className="h-3 w-3 text-[#f5df98]" />
                      <span>File</span>
                    </button>
                    {onClose && (
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label="Hide audio setup"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#cbbec9] transition-colors hover:bg-white/10 hover:text-[#f5df98]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

            {showLinkInput && (
              <form
                onSubmit={(e) => void handleAddAudioLink(e)}
                className="mb-3 space-y-2 rounded-xl border border-[#dfba5b]/25 bg-[#0e0618]/80 p-2.5"
              >
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="Paste direct audio URL (https://...mp3)"
                  className="w-full rounded-lg border border-[#dfba5b]/25 bg-[#190c29] px-2.5 py-2 text-xs text-[#f7f0e2] placeholder:text-[#9c8ea0] focus:border-[#f5df98]/70 focus:outline-none"
                  required
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={linkName}
                    onChange={(e) => setLinkName(e.target.value)}
                    placeholder="Song title (optional)"
                    className="min-w-0 flex-1 rounded-lg border border-[#dfba5b]/25 bg-[#190c29] px-2.5 py-2 text-xs text-[#f7f0e2] placeholder:text-[#9c8ea0] focus:border-[#f5df98]/70 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="gold-btn min-h-[36px] whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}

            {/* Saved Songs Playlist */}
            {playlist.length > 0 ? (
              <ul className="mb-3 max-h-40 space-y-1 overflow-y-auto pr-1">
                {playlist.map((song, idx) => {
                  const isActive = idx === activeIndex % playlist.length;
                  return (
                    <li
                      key={song.id}
                      className={`flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                        isActive
                          ? 'bg-[#dfba5b]/18 text-[#fff3cf]'
                          : 'text-[#d9cbbf] hover:bg-white/5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSong(idx)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="w-4 shrink-0 text-[10px] tabular-nums text-[#dfba5b]/80">
                          {isActive && isPlaying ? '♪' : `${idx + 1}.`}
                        </span>
                        <span className="truncate text-xs font-medium">{song.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveSong(song.id, idx)}
                        aria-label={`Remove ${song.name}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#cbbec9]/70 transition-colors hover:bg-white/10 hover:text-[#f2a6b8]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mb-3 rounded-lg border border-dashed border-[#dfba5b]/25 px-3 py-2.5 text-center text-[11px] leading-relaxed text-[#cbbec9]">
                Tap <strong>File</strong> to pick <strong>any file</strong> (MP3, M4A, MP4, WAV, voice note, etc.), drag &amp; drop here, or tap <strong>Link</strong>.
              </p>
            )}

            {statusMessage && (
              <p className="mb-2.5 text-center text-[11px] text-[#f5df98]">{statusMessage}</p>
            )}

            {playlist.length > 1 && (
              <div className="mb-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePrevSong}
                  aria-label="Previous song"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dfba5b]/30 text-[#f5df98] transition-colors hover:bg-white/10"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] tabular-nums text-[#cbbec9]">
                  {(activeIndex % playlist.length) + 1} / {playlist.length}
                </span>
                <button
                  type="button"
                  onClick={handleNextSong}
                  aria-label="Next song"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dfba5b]/30 text-[#f5df98] transition-colors hover:bg-white/10"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="mb-3 flex flex-col gap-1.5 border-t border-[#dfba5b]/15 pt-3">
              <div className="flex items-center justify-between text-[11px] tabular-nums text-[#cbbec9]">
                <span>Progress</span>
                <span>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(currentTime, duration || 1)}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="gold-slider h-5 w-full"
                aria-label="Song progress"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="w-12 text-[11px] text-[#cbbec9]">Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="gold-slider h-5 flex-1"
                aria-label="Volume"
              />
              <span className="w-8 text-right text-[11px] tabular-nums text-[#e8d9be]">
                {Math.round((isMuted ? 0 : volume) * 100)}%
              </span>
            </div>

            {/* Dedicated Cake Cutting Song Picker (Optional — falls back to built-in piano/harp Happy Birthday song) */}
            <div className="mt-3 border-t border-[#dfba5b]/15 pt-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-[#f5df98]">Cake Cutting Song</p>
                  <p className="truncate text-[10.5px] text-[#cbbec9]">
                    {cakeSongName ?? 'Built-in Happy Birthday Piano'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => cakeFileInputRef.current?.click()}
                    className="gold-outline-btn inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-medium"
                  >
                    <Plus className="h-3 w-3 text-[#f5df98]" />
                    <span>{cakeSongName ? 'Change' : 'Set Song'}</span>
                  </button>
                  {cakeSongName && (
                    <button
                      type="button"
                      onClick={() => {
                        void clearCakeSong().then(() => {
                          setCakeSongName(null);
                          onCakeSongChange?.();
                          setStatusMessage('Cake song reset to built-in melody');
                          window.setTimeout(() => setStatusMessage(null), 2600);
                        });
                      }}
                      aria-label="Remove custom cake song"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#cbbec9]/70 transition-colors hover:bg-white/10 hover:text-[#f2a6b8]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-center text-[10.5px] text-[#a99aa9]">
                Tip: Tap title 3× or add <span className="text-[#f5df98]">?setup=1</span> to open/hide this panel.
              </p>
            </div>
          </div>
        )}

        {/* Compact Floating Music Bar — touch-friendly & fits narrow phones */}
        <div
          className={`flex items-center gap-2 rounded-2xl border border-[#dfba5b]/30 bg-[#140921]/92 px-2.5 py-2 text-[#f7f0e2] shadow-2xl transition-all duration-200 sm:gap-2.5 sm:px-3 ${
            expanded ? 'w-[min(340px,calc(100vw-1.5rem))]' : 'max-w-[calc(100vw-1.5rem)]'
          }`}
        >
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f3d988] to-[#b58429] text-[#170921] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5df98]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex min-w-0 max-w-[165px] flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5df98] sm:max-w-[200px]"
            aria-expanded={expanded}
            aria-label="Open music playlist and controls"
          >
            <div className="flex h-4 shrink-0 items-end gap-[2.5px]" aria-hidden="true">
              {[0, 150, 320, 90].map((delay, i) => (
                <span
                  key={i}
                  className={`w-[2.5px] rounded-full bg-[#e6c15f] transition-all ${
                    isPlaying ? 'eq-bar h-full opacity-95' : 'h-[35%] opacity-50'
                  }`}
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium tracking-wide text-[#f7e6b8]">
                {displayTitle}
              </p>
              <p className="truncate text-[11px] tabular-nums text-[#cbbec9]">
                {formatTime(currentTime)} · {formatTime(duration)}
                {playlist.length > 1 ? ` · ${(activeIndex % playlist.length) + 1}/${playlist.length}` : ''}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Add favorite songs"
            aria-label="Add favorite songs"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#f5df98] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5df98]"
          >
            <Plus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute music' : 'Mute music'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#e8d9be] transition-colors hover:bg-white/10 hover:text-[#f5df98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5df98]"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
          </div>
        )}
      </>
    );
  }
);
