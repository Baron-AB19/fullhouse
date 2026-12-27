import React, { useMemo } from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
  ariaLabel?: string;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  className = 'w-40 h-40',
  ariaLabel = 'Unified Full House QR Code',
}) => {
  const modules = useMemo(() => {
    const grid = 21;
    const cells: { x: number; y: number; color: string }[] = [];
    const seed = hashString(value);

    const isFinder = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7);

    const isCenterLogo = (r: number, c: number) => r >= 8 && r <= 12 && c >= 8 && c <= 12;

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        if (isFinder(r, c) || isCenterLogo(r, c)) continue;
        const bit = ((seed ^ Math.imul(r + 1, 73856093) ^ Math.imul(c + 1, 19349663)) >>> ((r + c) % 16)) & 3;
        if (bit === 0 || bit === 2) {
          const isAccent = (r + c + seed) % 19 === 0;
          cells.push({
            x: 8 + c * 5,
            y: 8 + r * 5,
            color: isAccent ? '#C8102E' : '#0E0E14',
          });
        }
      }
    }
    return cells;
  }, [value]);

  const drawFinder = (x: number, y: number) => (
    <g>
      <rect x={x} y={y} width="30" height="30" fill="#0E0E14" rx="2" />
      <rect x={x + 5} y={y + 5} width="20" height="20" fill="#FFFFFF" rx="1" />
      <rect x={x + 10} y={y + 10} width="10" height="10" fill="#0E0E14" rx="1" />
    </g>
  );

  return (
    <svg viewBox="0 0 121 121" className={className} role="img" aria-label={ariaLabel}>
      <rect width="121" height="121" fill="#FFFFFF" rx="4" />
      {drawFinder(8, 8)}
      {drawFinder(83, 8)}
      {drawFinder(8, 83)}
      {modules.map((m, idx) => (
        <rect key={idx} x={m.x} y={m.y} width="4.4" height="4.4" fill={m.color} rx="0.5" />
      ))}
      <rect x="48" y="48" width="25" height="25" fill="#0E0E14" rx="3" />
      <rect x="52" y="52" width="17" height="17" fill="#FFFFFF" rx="2" />
      <rect x="56" y="56" width="9" height="9" fill="#C8102E" rx="1" />
    </svg>
  );
};
