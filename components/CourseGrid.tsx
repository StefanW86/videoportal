import { CourseCard } from '@/components/CourseCard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import type { CourseSummary } from '@/lib/catalog/queries';

export const courseGridClass =
  'grid grid-cols-1 gap-4 pb-6 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3';

/** `now` in Unix-Sekunden für die Signatur der Vorschaubilder. */
export function CourseGrid({ courses, now }: { courses: CourseSummary[]; now: number }) {
  if (courses.length === 0) {
    return (
      <Alert>
        <AlertTitle>Noch keine Kurse</AlertTitle>
        <AlertDescription>
          Lege die Kurse im Kursordner ab: im Container <code>/kurse</code>, auf dem Server{' '}
          <code>./kurse</code> im Projektordner. Aufbau:{' '}
          <code>01 Grundlagen/01 Einstieg/01 Begrüßung.mp4</code>. Danach „Neu einlesen“.
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <div className={courseGridClass}>
      {courses.map((c) => (
        <CourseCard
          key={c.id}
          id={c.id}
          title={c.title}
          total={c.total}
          watched={c.watched}
          thumbSrc={c.coverRelPath && signMediaUrl('thumbs', `${c.coverRelPath}.jpg`, now)}
        />
      ))}
    </div>
  );
}
