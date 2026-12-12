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
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        aria-label="−10 s"
        className={buttonClass}
        onClick={() => onSkip(-10)}
      >
        <RotateCcw />
        <span className={label}>−10 s</span>
      </Button>
      <Button
        variant="outline"
        aria-label="+10 s"
        className={buttonClass}
        onClick={() => onSkip(10)}
      >
        <RotateCw />
        <span className={label}>+10 s</span>
      </Button>
      <Select value={String(rate)} onValueChange={(value) => onRate(Number(value))}>
        <SelectTrigger aria-label="Tempo" className="data-[size=default]:h-11 min-w-24">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PLAYBACK_RATES.map((r) => (
            <SelectItem key={r} value={String(r)} className="min-h-11">
              {formatRate(r)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Label className="min-h-11 gap-2">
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
        className={`${buttonClass} ml-auto bg-blue-600 text-white hover:bg-blue-700`}
        onClick={onNext}
      >
        <SkipForward />
        <span className={label}>Weiter</span>
      </Button>
    </div>
  );
}
