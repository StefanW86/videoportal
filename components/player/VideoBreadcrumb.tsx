import { HeaderBreadcrumb } from '@/components/HeaderBreadcrumb';

export function VideoBreadcrumb({
  courseId,
  courseTitle,
  title,
  onLeave,
}: {
  courseId: string;
  courseTitle: string;
  title: string;
  /** Vor der Navigation, damit die Zielseite den gespeicherten Stand zeigt. */
  onLeave?: () => void;
}) {
  return (
    <HeaderBreadcrumb
      links={[
        { href: '/', label: 'Kurse' },
        { href: `/kurs/${courseId}`, label: courseTitle },
      ]}
      page={title}
      onLeave={onLeave}
    />
  );
}
