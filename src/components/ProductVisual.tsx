import { useEffect, useState } from 'react';
import { getDefaultCategoryImage } from '../lib/demoSeed';

interface ProductVisualProps {
  imageUrl?: string;
  name: string;
  category: string;
  unit?: string;
  className?: string;
  compact?: boolean;
}

const CATEGORY_THEMES: Record<string, { bg: string; accent: string; text: string }> = {
  'Atta & Rice': { bg: 'from-amber-50 to-orange-100', accent: 'bg-amber-700', text: 'text-amber-950' },
  'Dal & Pulses': { bg: 'from-yellow-50 to-amber-100', accent: 'bg-yellow-700', text: 'text-yellow-950' },
  'Oils & Ghee': { bg: 'from-orange-50 to-amber-100', accent: 'bg-orange-700', text: 'text-orange-950' },
  'Chai & Beverages': { bg: 'from-emerald-50 to-teal-100', accent: 'bg-teal-800', text: 'text-teal-950' },
  'Spices & Masalas': { bg: 'from-rose-50 to-orange-100', accent: 'bg-rose-700', text: 'text-rose-950' },
  'Snacks & Dry Fruits': { bg: 'from-stone-100 to-amber-100', accent: 'bg-stone-700', text: 'text-stone-900' },
  'Daily Essentials': { bg: 'from-slate-100 to-teal-50', accent: 'bg-slate-700', text: 'text-slate-900' },
};

export function ProductVisual({
  imageUrl,
  name,
  category,
  unit,
  className = '',
  compact = false,
}: ProductVisualProps) {
  const fallbackCategoryPhoto = getDefaultCategoryImage(category);
  const resolvedInitial = imageUrl && imageUrl.trim().length > 0 ? imageUrl : fallbackCategoryPhoto;
  const [activeSrc, setActiveSrc] = useState(resolvedInitial);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const nextSrc = imageUrl && imageUrl.trim().length > 0 ? imageUrl : fallbackCategoryPhoto;
    setActiveSrc(nextSrc);
    setImgFailed(false);
  }, [imageUrl, fallbackCategoryPhoto]);

  const theme = CATEGORY_THEMES[category] || CATEGORY_THEMES['Daily Essentials'];

  if (activeSrc && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#F5F3EF] ${className}`}>
        <img
          src={activeSrc}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (activeSrc !== fallbackCategoryPhoto) {
              setActiveSrc(fallbackCategoryPhoto);
            } else {
              setImgFailed(true);
            }
          }}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} flex flex-col justify-between ${
        compact ? 'p-2.5' : 'p-5'
      } ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-[11px] font-medium tracking-tight opacity-75 ${theme.text}`}>
          {category}
        </span>
        {unit && !compact && (
          <span className={`text-[11px] font-mono opacity-70 ${theme.text}`}>{unit}</span>
        )}
      </div>
      <div className="my-auto py-1">
        <div className={`w-8 h-1 rounded-full mb-2 ${theme.accent} opacity-75`} />
        <p className={`font-display font-semibold leading-snug ${compact ? 'text-xs line-clamp-2' : 'text-lg line-clamp-2'} ${theme.text}`}>
          {name}
        </p>
      </div>
      {!compact && (
        <span className={`text-[11px] opacity-60 ${theme.text}`}>Apna Bazaar Fresh Stock</span>
      )}
    </div>
  );
}
