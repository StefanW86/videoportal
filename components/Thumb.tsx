'use client';

import { Play } from 'lucide-react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** 16:9-Vorschaubild; ohne `src` oder bei Ladefehler Verlauf mit Play-Symbol, bis zum Laden ein Skeleton. */
export function Thumb({ src, className }: { src: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  const show = src && !failed;
  return (
    <div
      data-slot="thumb"
      className={cn(
        'relative aspect-video overflow-hidden',
        !show && 'bg-linear-135 from-[#5856d6] to-[#a9dbff]',
        className,
      )}
    >
      {show ? (
        <>
          <Skeleton className="absolute inset-0 rounded-none" />
          {/* eslint-disable-next-line @next/next/no-img-element -- signierte nginx-URL, kein Next-Image */}
          <img
            src={src}
            alt=""
            onError={() => setFailed(true)}
            ref={(img) => {
              if (img?.complete && img.naturalWidth === 0) setFailed(true);
            }}
            className="absolute inset-0 size-full object-cover"
          />
        </>
      ) : (
        <Play className="absolute inset-0 m-auto size-1/4 max-h-8 max-w-8 fill-white/80 text-white/80" />
      )}
    </div>
  );
}
