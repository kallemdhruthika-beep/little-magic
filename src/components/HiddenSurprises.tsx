import { Flower2, Sparkles, Star, X } from 'lucide-react';

export type SecretId = 'star' | 'flower' | 'sparkle';

export interface SecretInfo {
  id: SecretId;
  title: string;
  message: string;
}

export const SECRETS: Record<SecretId, SecretInfo> = {
  star: {
    id: 'star',
    title: 'Hidden Golden Star',
    message: 'Your kindness makes learning beautiful.',
  },
  flower: {
    id: 'flower',
    title: 'Hidden Blossom',
    message: 'Thank you for being an inspiration.',
  },
  sparkle: {
    id: 'sparkle',
    title: 'Hidden Sparkle',
    message: 'Some memories stay forever.',
  },
};

interface HiddenCharmProps {
  id: SecretId;
  discovered: boolean;
  onDiscover: (id: SecretId) => void;
  className?: string;
}

export function HiddenCharm({ id, discovered, onDiscover, className = '' }: HiddenCharmProps) {
  const label = SECRETS[id].title;
  const Icon = id === 'star' ? Star : id === 'flower' ? Flower2 : Sparkles;

  return (
    <button
      type="button"
      onClick={() => onDiscover(id)}
      title={discovered ? `${label} discovered` : 'Discover a hidden surprise'}
      aria-label={discovered ? `${label}: ${SECRETS[id].message}` : `Discover ${label}`}
      className={`group flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5df98] ${
        discovered
          ? 'border-[#f5df98]/60 bg-[#dfba5b]/20 text-[#f5df98]'
          : 'animate-gentle-float border-[#dfba5b]/20 bg-[#1c0d2d]/45 text-[#dfba5b]/55 hover:scale-110 hover:border-[#f5df98]/70 hover:bg-[#dfba5b]/15 hover:text-[#f5df98]'
      } ${className}`}
    >
      <Icon
        className={`h-4 w-4 transition-transform duration-300 group-hover:scale-110 ${
          id === 'star' && discovered ? 'fill-[#f5df98]' : ''
        }`}
        strokeWidth={1.6}
      />
    </button>
  );
}

interface SecretRevealModalProps {
  secret: SecretInfo | null;
  discoveredCount: number;
  onClose: () => void;
}

export function SecretRevealModal({
  secret,
  discoveredCount,
  onClose,
}: SecretRevealModalProps) {
  if (!secret) return null;

  const Icon =
    secret.id === 'star' ? Star : secret.id === 'flower' ? Flower2 : Sparkles;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08030e]/75 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up relative w-full max-w-md rounded-2xl border border-[#dfba5b]/40 bg-[#160a24] p-8 text-center shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close hidden surprise"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[#cbbec9] transition-colors hover:bg-white/10 hover:text-[#f5df98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5df98]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#dfba5b]/45 bg-[#dfba5b]/10 text-[#f5df98]">
          <Icon className={`h-6 w-6 ${secret.id === 'star' ? 'fill-[#f5df98]/85' : ''}`} />
        </div>

        <p className="text-xs tracking-[0.22em] text-[#cbbec9]">
          Secret {discoveredCount} of 3 · {secret.title}
        </p>

        <h3
          id="secret-modal-title"
          className="gold-text mt-4 font-display text-3xl leading-snug font-medium italic text-balance"
        >
          “{secret.message}”
        </h3>

        <div className="gold-rule mx-auto my-6 h-px w-24" />

        <button
          type="button"
          onClick={onClose}
          className="gold-outline-btn whitespace-nowrap rounded-full px-7 py-2.5 text-xs font-medium tracking-[0.16em]"
        >
          Keep Exploring
        </button>
      </div>
    </div>
  );
}
