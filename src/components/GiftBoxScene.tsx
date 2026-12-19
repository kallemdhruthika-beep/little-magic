import { useState } from 'react';
import { ArrowDown, BookOpen, Compass, Gift, Sparkles } from 'lucide-react';
import { HiddenCharm, SecretId } from './HiddenSurprises';

interface GiftBoxSceneProps {
  onOpenGift: () => void;
  onContinue: () => void;
  discoveredSecrets: Record<SecretId, boolean>;
  onDiscoverSecret: (id: SecretId) => void;
}

const APPRECIATION_CARDS = [
  {
    key: 'knowledge',
    title: 'KNOWLEDGE',
    message: 'Thank you for sharing your knowledge.',
    Icon: BookOpen,
  },
  {
    key: 'guidance',
    title: 'GUIDANCE',
    message: 'Your guidance makes a meaningful difference.',
    Icon: Compass,
  },
  {
    key: 'inspiration',
    title: 'INSPIRATION',
    message: 'Your dedication inspires students.',
    Icon: Sparkles,
  },
];

export function GiftBoxScene({
  onOpenGift,
  onContinue,
  discoveredSecrets,
  onDiscoverSecret,
}: GiftBoxSceneProps) {
  const [opened, setOpened] = useState(false);

  const handleOpen = () => {
    setOpened(true);
    onOpenGift();
  };

  return (
    <section
      id="secret-gift"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-5 pb-28 pt-24 text-center sm:px-6 sm:py-24"
    >
      {/* Hidden Sparkle discovery charm tucked gently near bottom-left */}
      <HiddenCharm
        id="sparkle"
        discovered={discoveredSecrets.sparkle}
        onDiscover={onDiscoverSecret}
        className="absolute bottom-24 left-4 md:bottom-36 md:left-14"
      />

      <div className="flex w-full max-w-5xl flex-col items-center">
        <p className="text-xs font-medium tracking-[0.28em] text-[#dfba5b]/85">
          Chapter 03 · Secret Gift
        </p>

        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.3rem)] font-medium leading-tight text-[#f7f0e2] text-balance">
          Wait... Your Surprise Isn&apos;t Over Yet!
        </h2>

        {/* Animated Golden Gift Box */}
        <button
          type="button"
          onClick={handleOpen}
          aria-expanded={opened}
          aria-label={opened ? 'Golden gift box opened' : 'Open your golden gift box'}
          className="group relative mt-12 flex h-56 w-56 items-end justify-center focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#f5df98]"
        >
          {/* Golden light eruption behind lid */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-20 mx-auto h-44 w-44 rounded-full transition-all duration-1000 ${
              opened ? 'scale-125 opacity-100' : 'scale-50 opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(255, 240, 184, 0.65) 0%, rgba(223, 186, 91, 0.25) 45%, transparent 72%)',
              filter: 'blur(12px)',
            }}
          />

          {/* Box body */}
          <div className="relative h-32 w-44 overflow-hidden rounded-b-xl border border-[#dfba5b]/70 bg-gradient-to-br from-[#3e1a3d] via-[#27102f] to-[#1a0a24] shadow-[0_28px_60px_-14px_rgba(0,0,0,0.9)]">
            {/* Vertical gold satin ribbon */}
            <div className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 bg-gradient-to-r from-[#b58429] via-[#f5df98] to-[#a87822]" />
            {/* Horizontal subtle gold hairline */}
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#f5df98]/35" />
          </div>

          {/* Box Lid with bow */}
          <div
            className="absolute bottom-32 left-1/2 z-20 -translate-x-1/2 transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: opened
                ? 'translate(-50%, -68px) rotate(-14deg)'
                : 'translate(-50%, 0px) rotate(0deg)',
            }}
          >
            {/* Satin Bow */}
            <div className="relative mx-auto flex h-9 w-24 items-end justify-center">
              <div className="h-7 w-11 -rotate-18 rounded-full border-2 border-[#f5df98] bg-gradient-to-tr from-[#a87822] to-[#f3d988]" />
              <div className="h-7 w-11 rotate-18 rounded-full border-2 border-[#f5df98] bg-gradient-to-tl from-[#a87822] to-[#f3d988]" />
              <div className="absolute bottom-0 h-5 w-5 rounded-full bg-gradient-to-br from-[#fff0be] to-[#a87822] shadow" />
            </div>

            {/* Lid cap */}
            <div className="relative h-9 w-48 rounded-md border border-[#f5df98]/80 bg-gradient-to-r from-[#a97924] via-[#f3d988] to-[#9b6c1d] shadow-lg">
              <div className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 bg-gradient-to-r from-[#6c1e45] via-[#9e3361] to-[#6c1e45]" />
            </div>
          </div>
        </button>

        {!opened ? (
          <button
            type="button"
            onClick={handleOpen}
            className="gold-btn sheen-sweep relative mt-10 inline-flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-9 py-3.5 text-xs font-semibold tracking-[0.22em]"
          >
            <Gift className="h-4 w-4" />
            <span>OPEN YOUR GIFT</span>
          </button>
        ) : (
          <div className="animate-fade-up mt-8 flex w-full flex-col items-center">
            <h3 className="gold-text max-w-2xl font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-medium italic leading-snug text-balance">
              “A Wonderful Teacher Leaves A Mark That Time Can Never Erase.”
            </h3>

            <div className="gold-rule my-9 h-px w-32" />

            {/* Three Appreciation Cards */}
            <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-3">
              {APPRECIATION_CARDS.map(({ key, title, message, Icon }) => (
                <article
                  key={key}
                  className="flex flex-col items-center rounded-2xl border border-[#dfba5b]/25 bg-[#160a24]/80 px-7 py-9 text-center transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#dfba5b]/40 bg-[#dfba5b]/10 text-[#f5df98]">
                    <Icon className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <h4 className="font-display text-xl font-semibold tracking-[0.14em] text-[#f5df98]">
                    {title}
                  </h4>
                  <p className="mt-3 text-sm leading-relaxed text-[#e6d9c7]">
                    {message}
                  </p>
                </article>
              ))}
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="gold-outline-btn mt-10 inline-flex items-center gap-2.5 whitespace-nowrap rounded-full px-7 py-2.5 text-xs font-medium tracking-[0.18em]"
            >
              <span>Read My Letter</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
