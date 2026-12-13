import { Check } from 'lucide-react';
import Link from 'next/link';
import { ProgressRing } from '@/components/ProgressRing';
import { Thumb } from '@/components/Thumb';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

export type CourseCardProps = {
  id: string;
  title: string;
  total: number;
  watched: number;
  started: boolean;
  thumbSrc: string | null;
};

const badgeClass =
  'absolute top-2.5 left-2.5 rounded-full border-0 bg-white/85 px-2.5 py-1 text-xs font-semibold backdrop-blur';

export function CourseCard({ id, title, total, watched, started, thumbSrc }: CourseCardProps) {
  const done = total > 0 && watched === total;
  return (
    <Link
      href={`/kurs/${id}`}
      className="block rounded-[24px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Card className="gap-0 p-2 transition-shadow hover:shadow-lg">
        <div className="relative">
          <Thumb src={thumbSrc} className="w-full rounded-[18px]" />
          {done ? (
            <Badge className={`${badgeClass} text-done`}>
              <Check strokeWidth={3} /> Abgeschlossen
            </Badge>
          ) : (
            !started && <Badge className={`${badgeClass} text-primary`}>Neu</Badge>
          )}
        </div>
        <div className="flex items-center gap-3 px-2 pt-3 pb-2">
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-base leading-5 font-semibold">{title}</h3>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {watched} von {total} gesehen
            </p>
          </div>
          <ProgressRing value={total ? (watched / total) * 100 : 0} />
        </div>
      </Card>
    </Link>
  );
}
