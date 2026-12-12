import Link from 'next/link';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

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
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/" onClick={onLeave} className="inline-flex min-h-11 items-center">
              Kurse
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link
              href={`/kurs/${courseId}`}
              onClick={onLeave}
              className="inline-flex min-h-11 items-center"
            >
              {courseTitle}
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
