import { useState } from 'react';
import { Compass } from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackColor?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackColor = '#173F33',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center text-white/90 select-none ${className}`}
        style={{
          background: `linear-gradient(135deg, ${fallbackColor} 0%, #0E261F 100%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-6 h-6 opacity-80 mb-1" />
        {fallbackTitle ? (
          <span className="text-xs font-medium tracking-wide px-2 text-center truncate max-w-full">
            {fallbackTitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
