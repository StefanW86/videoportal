'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { SAVE_ERROR, saveWatched } from '@/components/progressClient';
import { WatchedCircle } from '@/components/WatchedCircle';
import { Toggle } from '@/components/ui/toggle';

export function WatchedToggle({ videoId, watched }: { videoId: string; watched: boolean }) {
  const router = useRouter();
  async function change(value: boolean) {
    if (await saveWatched(videoId, value)) router.refresh();
    else toast.error(SAVE_ERROR);
  }
  return (
    <Toggle
      aria-label="Gesehen"
      pressed={watched}
      onPressedChange={change}
      className="size-11 shrink-0 rounded-none p-0 hover:bg-transparent data-[state=on]:bg-transparent"
    >
      <WatchedCircle watched={watched} />
    </Toggle>
  );
}
