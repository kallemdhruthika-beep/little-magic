import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ImagePlus, RotateCcw } from 'lucide-react';
import { HiddenCharm, SecretId } from './HiddenSurprises';

interface PhotoRevealSceneProps {
  onRevealCelebration: () => void;
  onContinue: () => void;
  discoveredSecrets: Record<SecretId, boolean>;
  onDiscoverSecret: (id: SecretId) => void;
  /** Shown only in Creator Setup mode (?setup=1 or 3 taps on title) */
  showSetupControls?: boolean;
}

const MADAM_PHOTO_PATH = '/assets/madam-photo.jpg';
const CREST_FALLBACK_PATH = '/src/assets/images/floral_portrait_crest_1797674007273.jpg';
const PHOTO_DB_NAME = 'a_little_magic_photo_db';
const PHOTO_STORE = 'photos';
const PHOTO_KEY = 'madam_photo';

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(PHOTO_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function savePhotoBlob(blob: Blob): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).put(blob, PHOTO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully keep photo for current session if storage fails
  }
}

async function loadPhotoBlob(): Promise<Blob | null> {
  try {
    const db = await openPhotoDb();
    const res = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const req = tx.objectStore(PHOTO_STORE).get(PHOTO_KEY);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

async function clearPhotoBlob(): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).delete(PHOTO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage errors
  }
}

export function PhotoRevealScene({
  onRevealCelebration,
  onContinue,
  discoveredSecrets,
  onDiscoverSecret,
  showSetupControls = false,
}: PhotoRevealSceneProps) {
  const [revealed, setRevealed] = useState(false);
  const [photoMissing, setPhotoMissing] = useState(false);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  // Restore saved custom photo on reload
  useEffect(() => {
    let active = true;
    void loadPhotoBlob().then((blob) => {
      if (!active || !blob) return;
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setLocalPreviewUrl(url);
      setPhotoMissing(false);
    });
    return () => {
      active = false;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const handleReveal = () => {
    setRevealed(true);
    onRevealCelebration();
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setLocalPreviewUrl(url);
    setPhotoMissing(false);
    await savePhotoBlob(file);
  };

  const handleResetPhoto = async () => {
    await clearPhotoBlob();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setLocalPreviewUrl(null);
    setPhotoMissing(false);
  };

  const displaySrc = localPreviewUrl || MADAM_PHOTO_PATH;

  return (
    <section
      id="photo-reveal"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-5 pb-28 pt-24 text-center sm:px-6 sm:py-24"
    >
      {/* Hidden radial golden light rays behind the frame upon reveal */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden transition-opacity duration-1000 ${
          revealed ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        <div
          className="animate-light-rays h-[780px] w-[780px] rounded-full opacity-30"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, rgba(245,223,152,0.28) 18deg, transparent 42deg, rgba(245,223,152,0.18) 85deg, transparent 115deg, rgba(223,186,91,0.3) 170deg, transparent 205deg, rgba(245,223,152,0.2) 265deg, transparent 310deg, rgba(245,223,152,0.28) 340deg, transparent 360deg)',
            filter: 'blur(26px)',
          }}
        />
      </div>

      {/* Hidden Flower discovery charm tucked gently on right margin */}
      <HiddenCharm
        id="flower"
        discovered={discoveredSecrets.flower}
        onDiscover={onDiscoverSecret}
        className="absolute right-4 top-20 md:right-14 md:top-36"
      />

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center">
        <p className="text-xs font-medium tracking-[0.28em] text-[#dfba5b]/85">
          Chapter 01 · The Reveal
        </p>

        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.25rem)] font-medium leading-tight text-[#f7f0e2] text-balance">
          {revealed ? 'A Moment Worth Celebrating' : 'Are You Ready To Meet The Special Person?'}
        </h2>

        {/* Ornate Golden Portrait Frame */}
        <div className="relative mt-10 w-[min(370px,86vw)]">
          {/* Ambient golden rim aura */}
          <div
            className={`pointer-events-none absolute -inset-6 rounded-3xl transition-opacity duration-1000 ${
              revealed ? 'opacity-100' : 'opacity-25'
            }`}
            style={{
              background:
                'radial-gradient(circle at center, rgba(245, 223, 152, 0.32) 0%, transparent 70%)',
            }}
          />

          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-[#dfba5b]/70 bg-[#140822] p-2.5 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.9)]">
            <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#dfba5b]/35 bg-[#1b0c2e]">
              {/* Real photograph or graceful botanical fallback */}
              {!photoMissing ? (
                <img
                  src={displaySrc}
                  alt="Sai Vamshitha Ma'am"
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoMissing(true)}
                  className={`h-full w-full object-cover object-top transition-all duration-[1400ms] ease-out ${
                    revealed
                      ? 'scale-100 opacity-100 blur-0'
                      : 'scale-108 opacity-40 blur-lg'
                  }`}
                />
              ) : (
                <div className="relative h-full w-full">
                  <img
                    src={CREST_FALLBACK_PATH}
                    alt="Golden botanical portrait crest"
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition-all duration-[1200ms] ${
                      revealed ? 'scale-100 opacity-95 blur-0' : 'scale-105 opacity-45 blur-md'
                    }`}
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-[#0d0516]/90 via-[#0d0516]/25 to-transparent p-6 text-center">
                    <p className="font-display text-2xl font-medium text-[#f5df98]">
                      {revealed ? "Sai Vamshitha Ma'am" : 'Waiting To Be Revealed'}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#cbbec9]">
                      Add photo at public/assets/madam-photo.jpg
                    </p>
                  </div>
                </div>
              )}

              {/* Split Golden Shutter Doors that smoothly part open on reveal */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 border-r border-[#f5df98]/40 bg-gradient-to-r from-[#1c0c2b] via-[#341c44] to-[#56381c] transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  revealed ? '-translate-x-full' : 'translate-x-0'
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 z-20 w-1/2 border-l border-[#f5df98]/40 bg-gradient-to-l from-[#1c0c2b] via-[#341c44] to-[#56381c] transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  revealed ? 'translate-x-full' : 'translate-x-0'
                }`}
              />

              {/* Mysterious crest shown while doors are closed */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center transition-opacity duration-500 ${
                  revealed ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#f5df98]/60 bg-[#140822]/85 text-3xl text-[#f5df98] shadow-xl">
                  ✦
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Change Photo control — visible in Creator Setup mode (?setup=1 or 3 taps on title) or if photo is missing */}
        {(showSetupControls || photoMissing) && (
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="gold-outline-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[11px] font-medium tracking-[0.14em]"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[#f5df98]" />
              <span>{localPreviewUrl ? 'Change Photo' : 'Choose / Change Photo'}</span>
            </button>

            {localPreviewUrl && (
              <button
                type="button"
                onClick={() => void handleResetPhoto()}
                title="Reset to default photo"
                aria-label="Reset to default photo"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dfba5b]/35 text-[#cbbec9] transition-colors hover:border-[#f5df98]/70 hover:text-[#f5df98]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleFilePicked(e)}
          aria-label="Choose or change photo"
        />

        {/* Revealed Birthday Headline vs Reveal Button */}
        {!revealed ? (
          <button
            type="button"
            onClick={handleReveal}
            className="gold-btn sheen-sweep relative mt-8 overflow-hidden whitespace-nowrap rounded-full px-9 py-3.5 text-xs font-semibold tracking-[0.2em]"
          >
            REVEAL THE SPECIAL PERSON
          </button>
        ) : (
          <div className="animate-fade-up mt-8 flex flex-col items-center">
            <p className="text-xs font-medium tracking-[0.38em] text-[#e6c15f]">
              HAPPY BIRTHDAY!
            </p>
            <h3 className="gold-text mt-2 font-display text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-none tracking-wide text-balance">
              SAI VAMSHITHA MA&apos;AM
            </h3>
            <div className="gold-rule my-6 h-px w-28" />
            <button
              type="button"
              onClick={onContinue}
              className="gold-outline-btn inline-flex items-center gap-2.5 whitespace-nowrap rounded-full px-7 py-2.5 text-xs font-medium tracking-[0.18em]"
            >
              <span>Continue to the Cake</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
