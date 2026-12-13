import { Play } from 'lucide-react';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useCountdown } from './useCountdown';

const AUTOPLAY_SECONDS = 5;
const R = 35;
const C = 2 * Math.PI * R;
const glassDark = 'h-11 border-0 bg-black/40 px-4 text-white backdrop-blur hover:bg-black/55';
const light = 'h-11 bg-white px-4 text-foreground shadow-none hover:bg-white/90';

function Ring({ remaining }: { remaining: number }) {
  return (
    <div className="relative mx-auto size-12 sm:size-[74px]">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
        <circle cx="40" cy="40" r={R} fill="none" stroke="rgb(255 255 255 / .25)" strokeWidth="6" />
        <circle
          cx="40"
          cy="40"
          r={R}
          fill="none"
          stroke="white"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - remaining / AUTOPLAY_SECONDS)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span
        data-slot="countdown"
        className="absolute inset-0 grid place-items-center text-xl font-semibold tabular-nums sm:text-[28px]"
      >
        {remaining}
      </span>
    </div>
  );
}

function NextCountdown({
  title,
  onPlay,
  onCancel,
}: {
  title: string;
  onPlay: () => void;
  onCancel: () => void;
}) {
  const remaining = useCountdown(AUTOPLAY_SECONDS, onPlay);
  return (
    <>
      <Ring remaining={remaining} />
      <AlertTitle className="mt-2 line-clamp-2 text-[15px] font-semibold sm:mt-4 sm:text-[22px] sm:leading-7">
        Nächstes Video in {remaining} s: {title}
      </AlertTitle>
      <AlertDescription className="mt-2 flex justify-center gap-2 sm:mt-4">
        <Button className={glassDark} onClick={onCancel}>
          Abbrechen
        </Button>
        <Button className={light} onClick={onPlay}>
          <Play className="fill-current" />
          Jetzt abspielen
        </Button>
      </AlertDescription>
    </>
  );
}

/** Über dem ganzen Video am Ende: Countdown zum nächsten Video bzw. Hinweis am Kursende. */
export function AutoplayOverlay({
  next,
  courseId,
  onPlay,
  onCancel,
}: {
  next: { title: string } | null;
  courseId: string;
  onPlay: () => void;
  onCancel: () => void;
}) {
  return (
    <Alert className="absolute inset-0 flex flex-col items-center justify-center rounded-[inherit] border-0 bg-black/45 px-6 text-center text-white backdrop-blur-md">
      {next ? (
        <NextCountdown title={next.title} onPlay={onPlay} onCancel={onCancel} />
      ) : (
        <>
          <AlertTitle className="text-[17px] font-semibold sm:text-[22px]">
            Kurs abgeschlossen
          </AlertTitle>
          <AlertDescription className="mt-3 flex justify-center">
            <Button asChild className={light}>
              <Link href={`/kurs/${courseId}`}>Zur Kursübersicht</Link>
            </Button>
          </AlertDescription>
        </>
      )}
    </Alert>
  );
}
