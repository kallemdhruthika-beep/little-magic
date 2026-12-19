import { useState } from 'react';
import { ArrowDown, MailOpen } from 'lucide-react';

interface LetterSceneProps {
  onOpenLetter: () => void;
  onContinue: () => void;
}

const LETTER_PARAGRAPHS = [
  'On your special day, I wish you endless happiness, good health, success, and countless beautiful moments.',
  'A great teacher does more than teach lessons. A great teacher inspires students, builds confidence, and makes a difference in their lives.',
  'Thank you for sharing your knowledge, guidance, patience, and encouragement.',
  'Your dedication and kindness make you truly special.',
  'May this new year of your life bring countless reasons to smile and many wonderful achievements.',
  "Wishing you a very Happy Birthday, Ma'am!",
];

export function LetterScene({ onOpenLetter, onContinue }: LetterSceneProps) {
  const [opened, setOpened] = useState(false);

  const handleOpen = () => {
    setOpened(true);
    onOpenLetter();
  };

  return (
    <section
      id="letter"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-5 pb-28 pt-24 sm:px-6 sm:py-24"
    >
      <div className="flex w-full max-w-3xl flex-col items-center text-center">
        <p className="text-xs font-medium tracking-[0.28em] text-[#dfba5b]/85">
          Chapter 04 · A Personal Note
        </p>

        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.3rem)] font-medium leading-tight text-[#f7f0e2] text-balance">
          Something I Truly Wanted To Tell You...
        </h2>

        {!opened ? (
          <div className="mt-12 flex flex-col items-center">
            {/* Digital Wax-Sealed Letter Envelope */}
            <button
              type="button"
              onClick={handleOpen}
              aria-label="Open heartfelt birthday letter"
              className="group perspective-1200 relative h-56 w-[min(360px,88vw)] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#f5df98]"
            >
              <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#dfba5b]/60 bg-gradient-to-br from-[#2d1736] via-[#21102a] to-[#3a2217] shadow-[0_30px_70px_-18px_rgba(0,0,0,0.9)] transition-transform duration-500 group-hover:-translate-y-1.5">
                {/* Envelope flaps */}
                <svg
                  viewBox="0 0 360 224"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <polygon points="0,0 180,122 0,224" fill="rgba(223, 186, 91, 0.1)" />
                  <polygon points="360,0 180,122 360,224" fill="rgba(223, 186, 91, 0.12)" />
                  <polygon
                    points="0,224 180,112 360,224"
                    fill="rgba(223, 186, 91, 0.16)"
                    stroke="rgba(245, 223, 152, 0.35)"
                    strokeWidth="1"
                  />
                  <polygon
                    points="0,0 360,0 180,130"
                    fill="rgba(166, 121, 38, 0.42)"
                    stroke="rgba(245, 223, 152, 0.55)"
                    strokeWidth="1"
                  />
                </svg>

                {/* Deep crimson wax seal */}
                <div className="absolute left-1/2 top-[56%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5df98]/70 bg-gradient-to-br from-[#a3334e] via-[#781f38] to-[#4f1224] text-[#f5df98] shadow-[0_8px_24px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-105">
                  <MailOpen className="h-5 w-5" />
                </div>

                <p className="absolute inset-x-0 bottom-5 text-[11px] font-medium tracking-[0.26em] text-[#f5df98]/85">
                  FOR SAI VAMSHITHA MA&apos;AM
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleOpen}
              className="gold-btn sheen-sweep relative mt-10 inline-flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-9 py-3.5 text-xs font-semibold tracking-[0.22em]"
            >
              <MailOpen className="h-4 w-4" />
              <span>OPEN MY LETTER</span>
            </button>
          </div>
        ) : (
          <div className="animate-fade-up mt-10 w-full">
            {/* Warm Ivory Parchment Letter */}
            <article className="relative mx-auto w-full max-w-2xl rounded-2xl border border-[#e3c782]/60 bg-gradient-to-b from-[#fffaf0] via-[#faf1df] to-[#f1e4c9] px-7 py-10 text-left text-[#2b1a2f] shadow-[0_36px_90px_-20px_rgba(0,0,0,0.85)] sm:px-12 sm:py-14">
              {/* Hairline inner ornamental border */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-xl border border-[#c5a155]/35"
              />

              <div className="relative">
                <p className="text-[11px] font-semibold tracking-[0.26em] text-[#8d6424]">
                  With Respect &amp; Gratitude
                </p>

                <h3 className="mt-4 font-display text-3xl font-semibold text-[#23102d] sm:text-4xl">
                  Dear Sai Vamshitha Ma&apos;am,
                </h3>

                <div className="mt-6 space-y-4 font-display text-[1.22rem] leading-[1.68] text-[#352039] sm:text-[1.32rem]">
                  {LETTER_PARAGRAPHS.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                <div className="my-7 h-px w-24 bg-[#c5a155]/50" />

                <p className="font-display text-xl italic text-[#5c3d59]">
                  With heartfelt respect and warm wishes,
                </p>
                <p className="mt-2 font-display text-3xl font-semibold text-[#23102d]">
                  Dhruthika ❤️
                </p>
              </div>
            </article>

            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={onContinue}
                className="gold-btn inline-flex items-center gap-2.5 whitespace-nowrap rounded-full px-8 py-3 text-xs font-semibold tracking-[0.2em]"
              >
                <span>Enter The Grand Finale</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
