import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Flame, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { BirthdayCake3D } from './BirthdayCake3D';
import {
  MusicBoxFallback,
  preloadSpeechVoices,
  speakBirthdayWish,
  stopBirthdaySpeech,
} from '../utils/celebration';
import { DEFAULT_CAKE_SONG_PATH, loadCakeSong } from '../utils/cakeAudio';

interface CakeSceneProps {
  onWishMade: () => void;
  onContinue: () => void;
  /** Changed whenever Creator Setup uploads/clears a custom cake song */
  cakeSongVersion?: number;
}

const BIRTHDAY_LYRICS = [
  { text: 'Happy Birthday to you...', startSec: 0 },
  { text: 'Happy Birthday to you...', startSec: 3.4 },
  { text: "Happy Birthday, dear Sai Vamshitha Ma'am!", startSec: 6.7 },
  { text: 'Happy Birthday to you!', startSec: 10.6 },
];

export function CakeScene({
  onWishMade,
  onContinue,
  cakeSongVersion = 0,
}: CakeSceneProps) {
  const [candlesLit, setCandlesLit] = useState(true);
  const [wishRevealed, setWishRevealed] = useState(false);
  const [cakeCut, setCakeCut] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [activeLyric, setActiveLyric] = useState(0);
  const [cakeSongSrc, setCakeSongSrc] = useState<string>(DEFAULT_CAKE_SONG_PATH);
  const [hasCustomCakeSong, setHasCustomCakeSong] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const customUrlRef = useRef<string | null>(null);
  const cakeMusicRef = useRef<MusicBoxFallback | null>(null);
  const wasVisibleRef = useRef(false);
  const mediaFailedRef = useRef(false);
  const isPlayingRef = useRef(false);
  const usingFallbackRef = useRef(false);

  isPlayingRef.current = isMusicPlaying;

  const stopCakeCelebrationAudio = () => {
    mediaRef.current?.pause();
    if (mediaRef.current) {
      try {
        mediaRef.current.currentTime = 0;
      } catch {
        // Ignore seek errors on unloaded media
      }
    }
    cakeMusicRef.current?.pause();
    stopBirthdaySpeech();
    usingFallbackRef.current = false;
    isPlayingRef.current = false;
    setIsMusicPlaying(false);
  };

  // Load saved custom cake-cutting song from IndexedDB (if uploaded in Creator Setup)
  useEffect(() => {
    let active = true;
    void loadCakeSong().then((saved) => {
      if (!active) return;
      if (customUrlRef.current) {
        URL.revokeObjectURL(customUrlRef.current);
        customUrlRef.current = null;
      }
      if (saved?.blob) {
        const url = URL.createObjectURL(saved.blob);
        customUrlRef.current = url;
        setCakeSongSrc(url);
        setHasCustomCakeSong(true);
      } else if (saved?.remoteUrl) {
        setCakeSongSrc(saved.remoteUrl);
        setHasCustomCakeSong(true);
      } else {
        setCakeSongSrc(DEFAULT_CAKE_SONG_PATH);
        setHasCustomCakeSong(false);
      }
    });
    return () => {
      active = false;
    };
  }, [cakeSongVersion]);

  useEffect(() => {
    return () => {
      if (customUrlRef.current) {
        URL.revokeObjectURL(customUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    preloadSpeechVoices();
    // Built-in rich harmonic piano/harp Happy Birthday song plays once & stops automatically
    const music = new MusicBoxFallback(
      (currentSec) => {
        let idx = 0;
        for (let i = 0; i < BIRTHDAY_LYRICS.length; i++) {
          if (currentSec >= BIRTHDAY_LYRICS[i].startSec) idx = i;
        }
        setActiveLyric(idx);
      },
      {
        playOnce: true,
        onComplete: () => {
          setIsMusicPlaying(false);
        },
      }
    );
    music.setVolume(0.5);
    cakeMusicRef.current = music;

    return () => {
      stopCakeCelebrationAudio();
      music.destroy();
      cakeMusicRef.current = null;
    };
  }, []);

  // Automatically update lyrics, handle missing default file, & turn OFF audio when custom cake song ends
  useEffect(() => {
    mediaFailedRef.current = false;
    const media = mediaRef.current;
    if (!media) return;
    media.volume = 0.65;

    const handleTime = () => {
      if (usingFallbackRef.current) return;
      let idx = 0;
      for (let i = 0; i < BIRTHDAY_LYRICS.length; i++) {
        if (media.currentTime >= BIRTHDAY_LYRICS[i].startSec) idx = i;
      }
      setActiveLyric(idx);
    };
    const handleError = () => {
      mediaFailedRef.current = true;
      if (isPlayingRef.current && !usingFallbackRef.current) {
        usingFallbackRef.current = true;
        cakeMusicRef.current?.seek(0);
        cakeMusicRef.current?.setVolume(0.38);
        cakeMusicRef.current?.start();
      }
    };
    const handleEnded = () => {
      stopCakeCelebrationAudio();
    };
    media.addEventListener('timeupdate', handleTime);
    media.addEventListener('error', handleError);
    media.addEventListener('ended', handleEnded);
    return () => {
      media.removeEventListener('timeupdate', handleTime);
      media.removeEventListener('error', handleError);
      media.removeEventListener('ended', handleEnded);
    };
  }, [cakeSongSrc]);

  // Automatically turn OFF cake music if user scrolls away from the cake section
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          wasVisibleRef.current = true;
        } else if (wasVisibleRef.current) {
          wasVisibleRef.current = false;
          stopCakeCelebrationAudio();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const playBuiltInSongAndVoice = () => {
    usingFallbackRef.current = true;
    cakeMusicRef.current?.seek(0);
    cakeMusicRef.current?.setVolume(0.36);
    cakeMusicRef.current?.start();
    speakBirthdayWish(
      "Happy Birthday, Sai Vamshitha Ma'am! May your life always shine with happiness and smiles.",
      () => {
        cakeMusicRef.current?.setVolume(0.62);
      }
    );
  };

  const playBirthdayVoiceAndMusic = () => {
    stopCakeCelebrationAudio();
    setActiveLyric(0);
    isPlayingRef.current = true;
    setIsMusicPlaying(true);

    const media = mediaRef.current;
    // If custom cake song or /assets/cake-song.mp3 exists and hasn't failed, play it synchronously inside tap gesture; otherwise fall back instantly to lush built-in piano/harp birthday song!
    if (media && !mediaFailedRef.current) {
      media.volume = hasCustomCakeSong ? 0.45 : 0.42;
      try {
        const playPromise = media.play();
        speakBirthdayWish(
          "Happy Birthday, Sai Vamshitha Ma'am! May your life always shine with happiness and smiles.",
          () => {
            if (mediaRef.current && !mediaRef.current.paused) {
              mediaRef.current.volume = 0.78;
            } else {
              cakeMusicRef.current?.setVolume(0.62);
            }
          }
        );
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (!usingFallbackRef.current && isPlayingRef.current) {
              usingFallbackRef.current = true;
              cakeMusicRef.current?.seek(0);
              cakeMusicRef.current?.setVolume(0.38);
              cakeMusicRef.current?.start();
            }
          });
        }
        return;
      } catch {
        // Fallback below
      }
    }

    playBuiltInSongAndVoice();
  };

  const handleMakeWish = () => {
    if (!candlesLit) {
      stopCakeCelebrationAudio();
      setCandlesLit(true);
      setWishRevealed(false);
      setCakeCut(false);
      return;
    }
    setCandlesLit(false);
    setWishRevealed(true);
    onWishMade();
    playBirthdayVoiceAndMusic();
  };

  const handleCutCake = () => {
    setCakeCut(true);
    onWishMade();
    playBirthdayVoiceAndMusic();
  };

  const handleContinueNext = () => {
    stopCakeCelebrationAudio();
    onContinue();
  };

  return (
    <section
      ref={sectionRef}
      id="birthday-cake"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-5 pb-28 pt-24 text-center sm:px-6 sm:py-24"
    >
      {/* Hidden playsInline cake-cutting song element (plays custom cake song or /assets/cake-song.mp3, or falls back to built-in piano/harp Happy Birthday song) */}
      <video
        ref={mediaRef}
        src={cakeSongSrc}
        preload="metadata"
        playsInline
        className="hidden"
      />

      <div className="flex w-full max-w-4xl flex-col items-center">
        <p className="text-xs font-medium tracking-[0.28em] text-[#dfba5b]/85">
          Chapter 02 · Make A Wish
        </p>

        <h2 className="gold-text mt-4 font-display text-[clamp(2rem,4.2vw,3.4rem)] font-medium leading-tight text-balance">
          LET&apos;S MAKE THIS BIRTHDAY MAGICAL!
        </h2>

        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#cbbec9]">
          Drag gently to admire the cake, close your eyes for a moment, and make a wish.
        </p>

        {/* Interactive 3D Cake Viewport — side gutters keep phone scrolling easy */}
        <div className="relative mt-6 h-[300px] w-[86vw] max-w-[540px] sm:h-[400px] sm:w-full">
          <div
            className="pointer-events-none absolute inset-x-10 bottom-6 top-16 rounded-full opacity-55"
            aria-hidden="true"
            style={{
              background: candlesLit
                ? 'radial-gradient(circle at 50% 42%, rgba(255, 198, 92, 0.24), rgba(114, 52, 128, 0.14) 52%, transparent 74%)'
                : 'radial-gradient(circle at 50% 50%, rgba(223, 186, 91, 0.22), transparent 70%)',
              transition: 'background 700ms ease',
            }}
          />
          <BirthdayCake3D lit={candlesLit} />
        </div>

        {/* Action Button, Spoken Sweet Wish & Written Lyrics */}
        <div className="mt-4 flex flex-col items-center gap-5">
          {wishRevealed ? (
            <div className="animate-fade-up flex flex-col items-center">
              <p className="text-xs font-medium tracking-[0.34em] text-[#e6c15f]">
                {cakeCut ? 'Cake Cut With Love & Respect' : 'Wish Made'}
              </p>

              <h3 className="gold-text mt-2 font-display text-[clamp(2.1rem,4.6vw,3.6rem)] font-semibold leading-tight tracking-wide text-balance">
                Happy Birthday, Sai Vamshitha Ma&apos;am!
              </h3>

              {/* Written Birthday Song Lyrics Panel */}
              <div className="mt-4 w-full max-w-md rounded-2xl border border-[#dfba5b]/30 bg-[#170b26]/85 px-6 py-4 text-center shadow-xl">
                <div className="space-y-1.5 font-display text-lg leading-snug sm:text-xl">
                  {BIRTHDAY_LYRICS.map((line, i) => (
                    <p
                      key={i}
                      className={`transition-all duration-500 ${
                        isMusicPlaying && activeLyric === i
                          ? 'scale-[1.03] font-semibold text-[#f7e3a2]'
                          : 'text-[#cbbec9]/75'
                      }`}
                    >
                      {line.text}
                    </p>
                  ))}
                </div>
              </div>

              <p className="mt-3 font-display text-2xl font-medium italic text-[#f0e3cf] sm:text-3xl">
                May All Your Dreams Come True!
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {!cakeCut && (
                  <button
                    type="button"
                    onClick={handleCutCake}
                    className="gold-btn sheen-sweep relative inline-flex min-h-[42px] items-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-7 py-2.5 text-xs font-semibold tracking-[0.18em]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>CUT THE CAKE</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isMusicPlaying) stopCakeCelebrationAudio();
                    else playBirthdayVoiceAndMusic();
                  }}
                  className="gold-outline-btn inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em]"
                >
                  {isMusicPlaying ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-[#f5df98]" />
                      <span>Stop Wish Song</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#f5df98]" />
                      <span>Play Wish &amp; Song</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleMakeWish}
                  className="gold-outline-btn inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Relight</span>
                </button>

                <button
                  type="button"
                  onClick={handleContinueNext}
                  className="gold-outline-btn inline-flex min-h-[42px] items-center gap-2.5 whitespace-nowrap rounded-full px-6 py-2.5 text-xs font-medium tracking-[0.16em]"
                >
                  <span>Open Next Surprise</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleMakeWish}
              className="gold-btn sheen-sweep relative inline-flex min-h-[46px] items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-9 py-3.5 text-xs font-semibold tracking-[0.22em]"
            >
              <Flame className="h-4 w-4" />
              <span>MAKE A WISH</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
