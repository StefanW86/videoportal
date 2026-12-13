import { RotateCcw, RotateCw, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { formatRate, PLAYBACK_RATES } from '@/lib/playbackRates';

const buttonClass = 'h-11 min-w-11 px-3';
const glassButton = `${buttonClass} bg-white/70 hover:bg-white`;
const label = 'max-[599px]:sr-only';

export function PlayerBar({
  rate,
  watched,
  hasNext,
  onSkip,
  onRate,
  onWatched,
  onNext,
}: {
  rate: number;
  watched: boolean;
  hasNext: boolean;
  onSkip: (seconds: number) => void;
  onRate: (rate: number) => void;
  onWatched: (watched: boolean) => void;
  onNext: () => void;
}) {
  return (
    <div className="glass flex flex-wrap items-center gap-1.5 rounded-[28px] p-1.5">
      <Button
        variant="ghost"
        aria-label="−10 s"
        className={glassButton}
        onClick={() => onSkip(-10)}
      >
        <RotateCcw />
        <span className={label}>−10 s</span>
      </Button>
      <Button variant="ghost" aria-label="+10 s" className={glassButton} onClick={() => onSkip(10)}>
        <RotateCw />
        <span className={label}>+10 s</span>
      </Button>
      <Select value={String(rate)} onValueChange={(value) => onRate(Number(value))}>
        <SelectTrigger
          aria-label="Tempo"
          className="min-w-20 border-0 bg-white/70 font-semibold tabular-nums shadow-none data-[size=default]:h-11"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PLAYBACK_RATES.map((r) => (
            <SelectItem
              key={r}
              value={String(r)}
              className="min-h-11 text-[15px] data-[state=checked]:bg-accent data-[state=checked]:font-semibold data-[state=checked]:text-primary"
            >
              {formatRate(r)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Label className="min-h-11 gap-1 pr-2 text-[13px] sm:text-sm">
        <Switch
          checked={watched}
          onCheckedChange={onWatched}
          // Transparenter Rand vergrößert die Tippfläche auf 44 px, die Spur bleibt 32 × 18.
          className="box-content border-x-[6px] border-y-[14px] bg-clip-padding"
        />
        Gesehen
      </Label>
      <Button
        aria-label="Weiter"
        disabled={!hasNext}
        className={`${buttonClass} ml-auto`}
        onClick={onNext}
      >
        <SkipForward />
        <span className={label}>Weiter</span>
      </Button>
    </div>
  );
}
