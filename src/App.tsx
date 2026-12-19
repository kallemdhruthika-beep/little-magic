import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { MusicPlayer, MusicPlayerHandle } from './components/MusicPlayer';
import { OpeningScene } from './components/OpeningScene';
import { PhotoRevealScene } from './components/PhotoRevealScene';
import { CakeScene } from './components/CakeScene';
import { GiftBoxScene } from './components/GiftBoxScene';
import { LetterScene } from './components/LetterScene';
import { GrandFinaleScene } from './components/GrandFinaleScene';
import { SecretId, SecretRevealModal, SECRETS } from './components/HiddenSurprises';
import { fireGoldenConfetti } from './utils/celebration';

const REVEALED_NAV_LINKS = [
  { id: 'photo-reveal', label: 'Reveal' },
  { id: 'birthday-cake', label: 'Cake' },
  { id: 'secret-gift', label: 'Gift' },
  { id: 'letter', label: 'Letter' },
  { id: 'finale', label: 'Finale' },
];

const MYSTERY_NAV_LINKS = [
  { id: 'photo-reveal', label: 'Chapter 1' },
  { id: 'birthday-cake', label: 'Chapter 2' },
  { id: 'secret-gift', label: 'Chapter 3' },
  { id: 'letter', label: 'Chapter 4' },
  { id: 'finale', label: 'Finale' },
];

export default function App() {
  const [hasEntered, setHasEntered] = useState(false);
  const [isPhotoRevealed, setIsPhotoRevealed] = useState(false);
  const [setupOpen, setSetupOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('setup') === '1';
  });
  const [cakeSongVersion, setCakeSongVersion] = useState(0);
  const [fireworkTrigger, setFireworkTrigger] = useState(0);
  const [intensity, setIntensity] = useState<'calm' | 'celebration' | 'finale'>('calm');
  const [photoDimmed, setPhotoDimmed] = useState(false);

  const [discoveredSecrets, setDiscoveredSecrets] = useState<Record<SecretId, boolean>>({
    star: false,
    flower: false,
    sparkle: false,
  });
  const [activeSecret, setActiveSecret] = useState<SecretId | null>(null);

  const musicRef = useRef<MusicPlayerHandle | null>(null);
  const finaleSectionRef = useRef<HTMLDivElement | null>(null);
  const photoSectionRef = useRef<HTMLDivElement | null>(null);
  const photoWasVisibleRef = useRef(false);
  const titleTapCountRef = useRef(0);
  const titleTapTimerRef = useRef<number | null>(null);

  const discoveredCount = Object.values(discoveredSecrets).filter(Boolean).length;
  const navLinks = isPhotoRevealed ? REVEALED_NAV_LINKS : MYSTERY_NAV_LINKS;

  // Automatically boost ambient celebration atmosphere when scrolled into Grand Finale
  useEffect(() => {
    if (!hasEntered) return;
    const el = finaleSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIntensity('finale');
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntered]);

  // Automatically turn the song off once the user finishes viewing the photo section
  useEffect(() => {
    if (!hasEntered || !isPhotoRevealed) return;
    const el = photoSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          photoWasVisibleRef.current = true;
        } else if (photoWasVisibleRef.current) {
          photoWasVisibleRef.current = false;
          musicRef.current?.stopNow();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntered, isPhotoRevealed]);

  const scrollToSection = (id: string) => {
    if (isPhotoRevealed && id !== 'photo-reveal') {
      musicRef.current?.stopNow();
    }
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const triggerFireworks = () => {
    setFireworkTrigger((prev) => prev + 1);
  };

  const handleEnterMagic = () => {
    // Pre-warm audio quietly on mobile tap so reveal playback is instant
    musicRef.current?.unlockSilently();
    setHasEntered(true);
    window.setTimeout(() => {
      scrollToSection('photo-reveal');
    }, 120);
  };

  const handlePhotoReveal = () => {
    // Synchronously start playback inside the tap handler for mobile Safari/Chrome autoplay!
    musicRef.current?.playNow();
    setIsPhotoRevealed(true);
    setPhotoDimmed(true);
    setIntensity('celebration');
    triggerFireworks();
    fireGoldenConfetti('celebration');
  };

  const handleWishMade = () => {
    musicRef.current?.stopNow();
    setIntensity('celebration');
    triggerFireworks();
    fireGoldenConfetti('celebration');
  };

  const handleOpenGift = () => {
    fireGoldenConfetti('soft');
  };

  const handleOpenLetter = () => {
    // Letter opens quietly
  };

  const handleDiscoverSecret = (id: SecretId) => {
    setDiscoveredSecrets((prev) => ({ ...prev, [id]: true }));
    setActiveSecret(id);
    fireGoldenConfetti('soft');
  };

  const handleCelebrateAgain = () => {
    setIntensity('finale');
    triggerFireworks();
    fireGoldenConfetti('finale');
    scrollToSection('photo-reveal');
  };

  return (
    <div className="relative min-h-[100svh] w-full overflow-x-hidden bg-[#0c0614] text-[#f7f0e2]">
      {/* Fixed Velvet Sky, Falling Rose Petals, Golden Dust & Fireworks Canvas */}
      <AmbientBackdrop
        fireworkTrigger={fireworkTrigger}
        intensity={intensity}
        dimmed={photoDimmed}
      />

      {/* Minimal Spoiler-Free Header — mobile-friendly single row (3 quick taps on title toggles hidden Creator Setup) */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 border-b border-[#dfba5b]/15 bg-[#0c0614]/92 px-4 py-3 sm:gap-8 sm:px-6 sm:py-4 md:px-10">
        <a
          href="#opening"
          onClick={(e) => {
            e.preventDefault();
            titleTapCountRef.current += 1;
            if (titleTapTimerRef.current !== null) {
              window.clearTimeout(titleTapTimerRef.current);
            }
            if (titleTapCountRef.current >= 3) {
              titleTapCountRef.current = 0;
              setSetupOpen((prev) => !prev);
            } else {
              titleTapTimerRef.current = window.setTimeout(() => {
                titleTapCountRef.current = 0;
              }, 900);
              scrollToSection('opening');
            }
          }}
          className="gold-text min-w-0 truncate font-display text-lg font-semibold tracking-wide sm:shrink-0 sm:text-xl"
        >
          A Little Magic Awaits
        </a>

        {hasEntered && (
          <nav className="hidden items-center gap-6 text-xs font-medium tracking-[0.14em] text-[#d9cbbf] md:flex">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.id);
                }}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-[#f5df98]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}

        <button
          type="button"
          onClick={() => {
            triggerFireworks();
            fireGoldenConfetti('soft');
          }}
          className="gold-outline-btn inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium tracking-[0.1em] sm:px-4 sm:tracking-[0.12em]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#f5df98]" />
          <span>{discoveredCount > 0 ? `${discoveredCount}/3 Secrets` : 'Sparkle'}</span>
        </button>
      </header>

      {/* Main Seamless Cinematic Journey */}
      <main className="relative z-10 w-full">
        <OpeningScene
          onEnter={handleEnterMagic}
          discoveredSecrets={discoveredSecrets}
          onDiscoverSecret={handleDiscoverSecret}
        />

        {hasEntered && (
          <>
            <div className="gold-rule mx-auto h-px w-[min(760px,80vw)] opacity-35" />

            <div ref={photoSectionRef}>
              <PhotoRevealScene
                onRevealCelebration={handlePhotoReveal}
                onContinue={() => {
                  musicRef.current?.stopNow();
                  scrollToSection('birthday-cake');
                }}
                discoveredSecrets={discoveredSecrets}
                onDiscoverSecret={handleDiscoverSecret}
                showSetupControls={setupOpen}
              />
            </div>

            <div className="gold-rule mx-auto h-px w-[min(760px,80vw)] opacity-35" />

            <CakeScene
              onWishMade={handleWishMade}
              onContinue={() => scrollToSection('secret-gift')}
              cakeSongVersion={cakeSongVersion}
            />

            <div className="gold-rule mx-auto h-px w-[min(760px,80vw)] opacity-35" />

            <GiftBoxScene
              onOpenGift={handleOpenGift}
              onContinue={() => scrollToSection('letter')}
              discoveredSecrets={discoveredSecrets}
              onDiscoverSecret={handleDiscoverSecret}
            />

            <div className="gold-rule mx-auto h-px w-[min(760px,80vw)] opacity-35" />

            <LetterScene
              onOpenLetter={handleOpenLetter}
              onContinue={() => scrollToSection('finale')}
            />

            <div className="gold-rule mx-auto h-px w-[min(760px,80vw)] opacity-35" />

            <div ref={finaleSectionRef}>
              <GrandFinaleScene
                onCelebrateAgain={handleCelebrateAgain}
                discoveredCount={discoveredCount}
              />
            </div>
          </>
        )}
      </main>

      {/* Quiet Footer */}
      {isPhotoRevealed && (
        <footer className="relative z-10 border-t border-[#dfba5b]/15 px-5 py-10 text-center text-xs leading-loose tracking-[0.12em] text-[#cbbec9] sm:px-6 sm:tracking-[0.14em]">
          <span>A Little Magic Awaits</span>
          <span className="mx-2.5 sm:mx-3" aria-hidden="true">
            ·
          </span>
          <span>Dedicated to Sai Vamshitha Ma&apos;am</span>
          <span className="mx-2.5 sm:mx-3" aria-hidden="true">
            ·
          </span>
          <span>By Dhruthika</span>
          <span className="mx-2.5 sm:mx-3" aria-hidden="true">
            ·
          </span>
          <a
            href="/a-little-magic-awaits.zip"
            download="a-little-magic-awaits.zip"
            className="underline decoration-[#dfba5b]/45 underline-offset-4 transition-colors hover:text-[#f5df98]"
          >
            Download Project ZIP
          </a>
        </footer>
      )}

      {/* Hidden Audio Engine (invisible to viewers; auto-plays synchronously on photo open and stops when leaving photo) */}
      <MusicPlayer
        ref={musicRef}
        isRevealed={isPhotoRevealed}
        visible={setupOpen}
        onClose={() => setSetupOpen(false)}
        onCakeSongChange={() => setCakeSongVersion((v) => v + 1)}
      />

      {/* Hidden Surprise Discovery Modal */}
      <SecretRevealModal
        secret={activeSecret ? SECRETS[activeSecret] : null}
        discoveredCount={discoveredCount}
        onClose={() => setActiveSecret(null)}
      />
    </div>
  );
}
