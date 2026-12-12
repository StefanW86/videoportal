import Link from 'next/link';
import { Thumb } from '@/components/Thumb';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

export type CourseCardProps = {
  id: string;
  title: string;
  total: number;
  watched: number;
  thumbSrc: string | null;
};

export function CourseCard({ id, title, total, watched, thumbSrc }: CourseCardProps) {
  return (
    <Link
      href={`/kurs/${id}`}
      className="block rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none"
    >
      <Card className="gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
        <Thumb src={thumbSrc} className="w-full" />
        <CardContent className="space-y-2 p-4">
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">
            {watched} von {total} gesehen
          </p>
          <Progress value={total ? (watched / total) * 100 : 0} />
        </CardContent>
      </Card>
    </Link>
  );
}
