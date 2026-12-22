import { DINO_SPECIES_MAP, type DinoSpecies } from '../data/dinosaurs';
import { ImageWithFallback } from './ImageWithFallback';

interface DinoArtCardProps {
  speciesIdOrName: string;
  className?: string;
  compact?: boolean;
}

function SilhouetteSvg({ type }: { type: DinoSpecies['silhouette'] }) {
  switch (type) {
    case 'sauropod':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M128 104V76c0-4-12-8-30-8-14 0-24 2-28 5L52 24c-2-5-8-9-16-9-6 0-11 2-12 5-1 3 3 5 9 5h5l12 46c-8 6-14 14-16 33h12c1-12 5-20 12-24h26c6 0 12 4 14 24h12c1-14 6-18 16-18 12 0 22 6 32 18h6c-6-16-20-26-38-28z" />
        </svg>
      );
    case 'ceratopsian':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M22 50l18-16c2-8 6-14 14-16l6 14 18-8c-4 14-8 24-12 30 14-4 32-6 48-2 22 4 38 14 48 28-14-6-26-8-40-6l-4 28H98l2-24H76l2 24H60l4-26c-8 0-16-4-22-12l-16 4-4-14z" />
        </svg>
      );
    case 'sail_theropod':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M18 46l28-6 18 12c2-22 14-34 32-34 18 0 30 14 34 36l34 14-6 10-32-6c-8 2-14 8-16 28H94l4-24H74l-6 24H54l8-28-24-8-20-8v-10z" />
        </svg>
      );
    case 'plated':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M26 70l18-8 10-18 8 10 8-22 10 14 10-24 10 18 12-18 10 22 10-10 8 20 20 12-10 8-16-2-6 28H102l2-22H78l-2 22H58l4-26-36-2z" />
        </svg>
      );
    case 'armored':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M20 74c8-18 28-28 54-28 24 0 42 8 54 22h24c8 0 14 4 14 10s-6 10-14 10h-22l-8 16H104l4-16H74l2 16H58l2-18c-16 0-30-4-40-12z" />
        </svg>
      );
    case 'ptero':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M12 36l60 22 18-18 46-2-18 14 50 18-62-4-16 20-26-22-52-28z" />
        </svg>
      );
    case 'hadrosaur':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M26 42l22-18c6-4 14-4 16 2l-10 10c10 12 24 18 44 18 24 0 46 8 62 24-18-6-32-8-46-4l-4 30H94l2-26H74l-6 26H52l8-34c-8-10-16-20-22-24l-12-4z" />
        </svg>
      );
    case 'runner':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M36 22l18 2c2 10 8 24 18 32 14 10 34 10 56 4 14-4 26-2 36 2-20 10-42 14-64 12l-6 34H80l8-30-16-4-18 34H42l14-42c-8-10-12-26-14-36l-6-8z" />
        </svg>
      );
    case 'dome':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M30 46c8-18 26-20 34-6l14 14c18 2 34 4 56 12l26 10-20 6-26-2c-8 10-10 18-12 28H88l4-24-18-4-6 28H54l8-34c-12-4-24-14-32-28z" />
        </svg>
      );
    case 'small_theropod':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M24 38l26-6 14 18c12 8 28 10 48 6l48-6-10 12-40 10c-8 12-10 22-12 34H84l4-28-14-4-10 32H50l10-38c-8-8-14-16-18-24l-18-6z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full opacity-90" fill="currentColor" aria-hidden="true">
          <path d="M22 36l34-10 16 14 8 14c16 4 36 8 64 16l18 8-22 6-32-4c-6 12-10 22-12 30H80l6-28-16-2-6 30H48l10-36c-12-8-22-18-24-28l-12-10z" />
        </svg>
      );
  }
}

export function DinoArtCard({ speciesIdOrName, className = '', compact = false }: DinoArtCardProps) {
  const key = speciesIdOrName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const species =
    DINO_SPECIES_MAP[key] ||
    Object.values(DINO_SPECIES_MAP).find(
      (s) => s.name.toLowerCase() === speciesIdOrName.toLowerCase(),
    );

  if (species?.imageUrl) {
    return (
      <ImageWithFallback
        src={species.imageUrl}
        alt={species.name}
        className={`object-cover ${className}`}
        fallbackTitle={species.name}
        fallbackColor={species.accentHex}
      />
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center text-white/95 ${className}`}
      style={{
        background: species?.bgGradient || 'linear-gradient(135deg, #173F33 0%, #2D6A4F 100%)',
      }}
      role="img"
      aria-label={species?.name || speciesIdOrName}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(255,255,255,0.22),transparent_60%)]" />
      <div className={compact ? 'w-14 h-10 relative z-10' : 'w-4/5 h-4/5 relative z-10'}>
        <SilhouetteSvg type={species?.silhouette || 'small_theropod'} />
      </div>
      {!compact && species ? (
        <span className="absolute bottom-2 left-3 text-[11px] font-medium text-white/80">
          {species.diet} · {species.size}
        </span>
      ) : null}
    </div>
  );
}
