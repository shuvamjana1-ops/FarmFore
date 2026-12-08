import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
}

const LOCAL_WEBP_META: Record<string, { fullWidth: number; width: number; height: number }> = {
  '/src/assets/images/hero_smallholder_farm_1796745525972.jpg': {
    fullWidth: 1280,
    width: 1280,
    height: 714,
  },
  '/src/assets/images/feature_weather_field_1796745527021.jpg': {
    fullWidth: 1000,
    width: 1000,
    height: 747,
  },
  '/src/assets/images/feature_local_mandi_1796745528199.jpg': {
    fullWidth: 1000,
    width: 1000,
    height: 747,
  },
  '/src/assets/images/impact_farmer_smartphone_1796745523329.jpg': {
    fullWidth: 1000,
    width: 1000,
    height: 747,
  },
};

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  priority = false,
  width,
  height,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 50vw',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0E3B2E] to-[#174D38] text-[#5EBE97] p-6 ${className}`}
      >
        <Sprout className="w-10 h-10 opacity-85" aria-hidden="true" />
        {fallbackLabel && <span className="text-sm font-medium text-[#D6F7E8]">{fallbackLabel}</span>}
      </div>
    );
  }

  const localMeta = LOCAL_WEBP_META[src];
  const webpBase = localMeta ? src.replace(/\.jpg$/i, '') : null;
  const resolvedWidth = width ?? localMeta?.width;
  const resolvedHeight = height ?? localMeta?.height;

  const imgElement = (
    <img
      src={src}
      alt={alt}
      width={resolvedWidth}
      height={resolvedHeight}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`max-w-full ${className}`}
    />
  );

  if (webpBase && localMeta) {
    return (
      <picture className="block w-full h-full">
        <source
          type="image/webp"
          srcSet={`${webpBase}-640w.webp 640w, ${webpBase}.webp ${localMeta.fullWidth}w`}
          sizes={sizes}
        />
        {imgElement}
      </picture>
    );
  }

  return imgElement;
};
