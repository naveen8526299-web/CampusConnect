import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackText?: string;
  width?: number;
  height?: number;
  eager?: boolean;
}

function inferImageDimensions(className: string, width?: number, height?: number) {
  if (width && height) {
    const fetchWidth = Math.min(1200, Math.max(width <= 32 ? 64 : width * 2, 64));
    return { w: width, h: height, fetchWidth, quality: width <= 64 ? 65 : 75 };
  }
  const heightToken = className.match(/\bh-(5|6|7|8|9|10|11|12|14|16)\b/);
  if (heightToken) {
    const px = Number(heightToken[1]) * 4;
    const fetchWidth = px <= 24 ? 64 : px <= 40 ? 96 : 128;
    return { w: width || px, h: height || px, fetchWidth, quality: 65 };
  }
  if (className.includes('h-24')) {
    return { w: width || 96, h: height || 96, fetchWidth: 192, quality: 70 };
  }
  return { w: width || 720, h: height || 450, fetchWidth: 720, quality: 75 };
}

function optimizeImageUrl(rawUrl: string, targetWidth: number, quality: number): string {
  if (!rawUrl || !rawUrl.startsWith('https://images.unsplash.com/')) return rawUrl;
  try {
    const url = new URL(rawUrl);
    url.searchParams.set('auto', 'format');
    url.searchParams.set('fm', 'webp');
    url.searchParams.set('fit', 'crop');
    url.searchParams.set('w', String(targetWidth));
    url.searchParams.set('q', String(quality));
    return url.toString();
  } catch {
    return rawUrl;
  }
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  fallbackText,
  width,
  height,
  eager = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const dims = useMemo(() => inferImageDimensions(className, width, height), [className, width, height]);
  const optimizedSrc = useMemo(
    () => optimizeImageUrl(src, dims.fetchWidth, dims.quality),
    [src, dims.fetchWidth, dims.quality]
  );

  if (failed || !optimizedSrc) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackText || 'CampusVerse visual'}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-fuchsia-600/40 via-violet-700/40 to-cyan-600/40 text-white ${className}`}
      >
        <Sparkles className="mb-1 h-5 w-5 opacity-80" aria-hidden="true" />
        {fallbackText && (
          <span className="px-2 text-center text-xs font-semibold tracking-wide opacity-90">
            {fallbackText}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={optimizedSrc}
      alt={alt}
      width={dims.w}
      height={dims.h}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
