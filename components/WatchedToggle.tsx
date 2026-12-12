'use client';

import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { SAVE_ERROR, saveWatched } from '@/components/progressClient';
import { Toggle } from '@/components/ui/toggle';

export function WatchedToggle({ videoId, watched }: { videoId: string; watched: boolean }) {
  const router = useRouter();
  async function change(value: boolean) {
    if (await saveWatched(videoId, value)) router.refresh();
    else toast.error(SAVE_ERROR);
  }
  return (
    <Toggle
      variant="outline"
      aria-label="Gesehen"
      pressed={watched}
      onPressedChange={change}
      className="size-11 shrink-0"
    >
      <Check />
    </Toggle>
  );
}
