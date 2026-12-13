'use client';

import { Film } from 'lucide-react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** 16:9-Vorschaubild; ohne `src` oder bei Ladefehler Platzhalter mit Icon, bis zum Laden ein Skeleton. */
export function Thumb({ src, className }: { src: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  const show = src && !failed;
  return (
    <div
      data-slot="thumb"
      className={cn('relative aspect-video overflow-hidden bg-muted', className)}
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
        <Film className="absolute inset-0 m-auto size-8 text-muted-foreground" />
      )}
    </div>
  );
}
