import { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { HiddenCharm, SecretId } from './HiddenSurprises';

interface OpeningSceneProps {
  onEnter: () => void;
  discoveredSecrets: Record<SecretId, boolean>;
  onDiscoverSecret: (id: SecretId) => void;
}

export function OpeningScene({
  onEnter,
  discoveredSecrets,
  onDiscoverSecret,
}: OpeningSceneProps) {
  const [envelopeOpen, setEnvelopeOpen] = useState(false);

  const handleEnvelopeClick = () => {
    setEnvelopeOpen(true);
  };

  return (
    <section
      id="opening"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-5 pb-28 pt-24 text-center sm:px-6 sm:py-24"
    >
      {/* Hidden Golden Star nestled softly near top-left sky */}
      <HiddenCharm
        id="star"
        discovered={discoveredSecrets.star}
        onDiscover={onDiscoverSecret}
        className="absolute left-4 top-20 md:left-14 md:top-28"
      />

      <div className="animate-fade-up flex w-full max-w-3xl flex-col items-center">
        <p className="text-xs font-medium tracking-[0.32em] text-[#dfba5b]/85">
          A Quiet Mystery · Just For You
        </p>

        <h1 className="gold-text mt-6 font-display text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[1.12] font-medium tracking-tight text-balance">
          Not Every Beautiful Moment Is Announced...
        </h1>
        <p className="mt-3 font-display text-[clamp(1.6rem,3vw,2.4rem)] font-normal italic text-[#f0e3cf]/90 text-balance">
          Some Are Waiting To Be Discovered.
        </p>

        <div className="gold-rule my-9 h-px w-32" />

        {/* Interactive Animated Golden Envelope — 100% spoiler-free */}
        <button
          type="button"
          onClick={handleEnvelopeClick}
          aria-expanded={envelopeOpen}
          aria-label={envelopeOpen ? 'Sealed note opened' : 'Open the golden envelope'}
          className="group perspective-1200 relative mb-10 block h-52 w-[min(340px,86vw)] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#f5df98]"
        >
          {/* Soft golden back halo */}
          <div
            className="pointer-events-none absolute -inset-4 rounded-3xl opacity-50 transition-opacity duration-700 group-hover:opacity-80"
            style={{
              background:
                'radial-gradient(circle at center, rgba(223, 186, 91, 0.24), transparent 72%)',
            }}
          />

          {/* Envelope base */}
          <div className="preserve-3d relative h-full w-full rounded-xl border border-[#dfba5b]/60 bg-gradient-to-br from-[#3b2514] via-[#2c1928] to-[#1e1026] shadow-[0_26px_70px_-18px_rgba(0,0,0,0.85)] transition-transform duration-500 group-hover:-translate-y-1">
            {/* Inner peeking mysterious card */}
            <div
              className="absolute inset-x-4 bottom-3 z-10 flex h-40 flex-col items-center justify-center rounded-lg border border-[#d9be83]/60 bg-gradient-to-b from-[#fffaf0] to-[#f1e4c9] px-5 text-center shadow-lg transition-transform duration-700 ease-out"
              style={{
                transform: envelopeOpen ? 'translateY(-78px)' : 'translateY(0px)',
              }}
            >
              <p className="text-[11px] font-medium tracking-[0.26em] text-[#8c6422]">
                A Private Invitation
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-[#23102d]">
                Something Special Awaits
              </p>
              <p className="mt-1.5 text-xs text-[#694c5c]">
                Step inside to uncover the secret.
              </p>
            </div>

            {/* Envelope front side folds */}
            <svg
              viewBox="0 0 340 208"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full rounded-xl"
              aria-hidden="true"
            >
              <polygon points="0,0 170,118 0,208" fill="rgba(166, 121, 38, 0.34)" />
              <polygon points="340,0 170,118 340,208" fill="rgba(143, 100, 29, 0.38)" />
              <polygon points="0,208 170,104 340,208" fill="rgba(218, 179, 86, 0.28)" />
              <path
                d="M0 208 L170 104 L340 208"
                fill="none"
                stroke="rgba(245, 223, 152, 0.45)"
                strokeWidth="1"
              />
            </svg>

            {/* Top triangular flap */}
            <div
              className="absolute inset-x-0 top-0 z-30 h-[58%] origin-top transition-transform duration-700 ease-out"
              style={{
                transform: envelopeOpen ? 'rotateX(180deg)' : 'rotateX(0deg)',
                transformStyle: 'preserve-3d',
              }}
            >
              <svg
                viewBox="0 0 340 122"
                preserveAspectRatio="none"
                className="h-full w-full drop-shadow-md"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="openingFlapGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#c99c3c" />
                    <stop offset="50%" stopColor="#8d6220" />
                    <stop offset="100%" stopColor="#5a3c19" />
                  </linearGradient>
                </defs>
                <polygon
                  points="0,0 340,0 170,120"
                  fill="url(#openingFlapGold)"
                  stroke="rgba(245, 223, 152, 0.65)"
                  strokeWidth="1.2"
                />
              </svg>

              {/* Anonymous golden star wax seal */}
              <div
                className={`absolute bottom-0 left-1/2 flex h-12 w-12 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-[#fce8ab]/80 bg-gradient-to-br from-[#f3d988] via-[#b88628] to-[#7c5316] text-[#1c0c24] shadow-lg transition-opacity duration-300 ${
                  envelopeOpen ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <Star className="h-5 w-5 fill-[#23102d]" strokeWidth={1.6} />
              </div>
            </div>
          </div>
        </button>

        <p className="mb-6 text-xs tracking-[0.18em] text-[#cbbec9]">
          {envelopeOpen
            ? 'The seal is broken — ready when you are'
            : 'Tap the golden seal to take a closer look'}
        </p>

        <button
          type="button"
          onClick={() => {
            setEnvelopeOpen(true);
            onEnter();
          }}
          className="gold-btn sheen-sweep relative inline-flex items-center gap-3 overflow-hidden whitespace-nowrap rounded-full px-9 py-3.5 text-xs font-semibold tracking-[0.22em]"
        >
          <span>ENTER THE MAGIC</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
