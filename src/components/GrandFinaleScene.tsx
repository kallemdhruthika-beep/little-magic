import { RotateCcw } from 'lucide-react';
import { BirthdayCake3D } from './BirthdayCake3D';

interface GrandFinaleSceneProps {
  onCelebrateAgain: () => void;
  discoveredCount: number;
}

const LANTERN_POSITIONS = [
  { left: '8%', top: '12%', size: 'w-2 h-2', delay: '0s' },
  { left: '19%', top: '20%', size: 'w-3 h-3', delay: '1.1s' },
  { left: '32%', top: '10%', size: 'w-2.5 h-2.5', delay: '2.2s' },
  { left: '68%', top: '11%', size: 'w-2.5 h-2.5', delay: '0.6s' },
  { left: '81%', top: '22%', size: 'w-3 h-3', delay: '1.7s' },
  { left: '92%', top: '13%', size: 'w-2 h-2', delay: '2.6s' },
];

export function GrandFinaleScene({
  onCelebrateAgain,
  discoveredCount,
}: GrandFinaleSceneProps) {
  return (
    <section
      id="finale"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-5 pb-28 pt-24 text-center sm:px-6 sm:py-28"
    >
      {/* Delicate glowing garland arc / floating golden lanterns */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <svg
          viewBox="0 0 1200 180"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-12 h-28 w-full opacity-35"
        >
          <path
            d="M0,18 Q300,150 600,72 T1200,26"
            fill="none"
            stroke="#dfba5b"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        </svg>
        {LANTERN_POSITIONS.map((l, i) => (
          <div
            key={i}
            className={`animate-gentle-float absolute rounded-full bg-[#f5df98] ${l.size}`}
            style={{
              left: l.left,
              top: l.top,
              boxShadow: '0 0 22px 8px rgba(245, 223, 152, 0.35)',
              animationDelay: l.delay,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center">
        <p className="text-xs font-medium tracking-[0.32em] text-[#dfba5b]/85">
          Grand Finale · Forever Grateful
        </p>

        {/* Celebratory 3D Birthday Cake Centerpiece */}
        <div className="relative mt-6 h-[240px] w-[280px] sm:h-[260px] sm:w-[320px]">
          <BirthdayCake3D lit={true} compact={true} />
        </div>

        {/* Poetic Opening Tribute */}
        <h2 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.3rem)] font-medium leading-[1.22] text-[#f7f0e2] text-balance">
          Some People Teach Lessons.
          <br />
          Some People Inspire Lives.
          <br />
          <span className="gold-text italic">You Do Both.</span>
        </h2>

        <div className="gold-rule my-8 h-px w-36" />

        <p className="max-w-2xl font-display text-[clamp(1.25rem,2.4vw,1.65rem)] leading-relaxed text-[#ece0ce]/95 text-balance">
          May Your Life Shine Brighter With Every Passing Year.
          <br />
          Keep Inspiring, Keep Smiling, And Keep Making A Difference.
        </p>

        <h3 className="gold-text mt-10 font-display text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-tight tracking-wide text-balance">
          HAPPY BIRTHDAY,
          <br />
          SAI VAMSHITHA MA&apos;AM!
        </h3>

        <p className="mt-7 text-sm font-medium tracking-[0.14em] text-[#f3dfb0]">
          Created With Respect &amp; Gratitude By Dhruthika ❤️
        </p>

        <p className="mt-2 text-xs tracking-[0.18em] text-[#cbbec9]">
          Hidden Surprises Found · {discoveredCount} / 3
        </p>

        <button
          type="button"
          onClick={onCelebrateAgain}
          className="gold-btn sheen-sweep relative mt-10 inline-flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-9 py-3.5 text-xs font-semibold tracking-[0.22em]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>CELEBRATE AGAIN</span>
        </button>
      </div>
    </section>
  );
}
