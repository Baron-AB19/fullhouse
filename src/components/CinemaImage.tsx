import React, { useState } from 'react';

interface CinemaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const CinemaImage: React.FC<CinemaImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-midnight-black via-[#2C1515] to-dark-surface-container-high text-center p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-4xl text-metallic-gold/80 mb-2" aria-hidden="true">
          movie
        </span>
        {fallbackTitle && (
          <span className="font-headline text-sm text-dark-on-surface tracking-wider">
            {fallbackTitle}
          </span>
        )}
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
};
