import { Folder } from 'lucide-react';
import { CourseCard } from '@/components/CourseCard';
import { ScanButton } from '@/components/ScanButton';
import { Card } from '@/components/ui/card';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import type { CourseSummary } from '@/lib/catalog/queries';
import { plural } from '@/lib/format';

const code = 'rounded-md bg-black/5 px-1.5 py-0.5 text-[13px] text-foreground';

/** `now` in Unix-Sekunden für die Signatur der Vorschaubilder. */
export function CourseGrid({ courses, now }: { courses: CourseSummary[]; now: number }) {
  if (courses.length === 0) {
    return (
      <Card className="items-center gap-0 rounded-[28px] p-7 text-center">
        <span className="grid size-16 place-items-center rounded-[20px] bg-accent text-primary">
          <Folder className="size-8" />
        </span>
        <h2 className="mt-4 text-xl font-semibold">Noch keine Kurse</h2>
        <p className="mt-2 max-w-prose text-[15px] leading-[22px] text-muted-foreground">
          Lege die Kurse im Kursordner ab: im Container <code className={code}>/kurse</code>, auf
          dem Server <code className={code}>./kurse</code> im Projektordner. Aufbau:{' '}
          <code className={code}>01 Grundlagen/01 Einstieg/01 Begrüßung.mp4</code>. Danach „Neu
          einlesen“.
        </p>
        <ScanButton className="mt-5 h-11 w-full sm:w-auto" />
      </Card>
    );
  }
  const videos = courses.reduce((sum, c) => sum + c.total, 0);
  return (
    <section aria-labelledby="courses" className="pb-6">
      <div className="mt-9 mb-3.5 flex items-baseline justify-between gap-3">
        <h2 id="courses" className="text-[22px] leading-7 font-semibold tracking-tight">
          Kurse
        </h2>
        <span className="text-[13px] text-muted-foreground">
          {`${plural(courses.length, 'Kurs', 'Kurse')} · ${plural(videos, 'Video', 'Videos')}`}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
        {courses.map((c) => (
          <CourseCard
            key={c.id}
            id={c.id}
            title={c.title}
            total={c.total}
            watched={c.watched}
            started={c.started}
            thumbSrc={c.coverRelPath && signMediaUrl('thumbs', `${c.coverRelPath}.jpg`, now)}
          />
        ))}
      </div>
    </section>
  );
}
