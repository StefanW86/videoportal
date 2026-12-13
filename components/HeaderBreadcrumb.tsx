import Link from 'next/link';
import { Fragment } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

/** Breadcrumb für die Kopfleiste: einzeilig, lange Titel werden gekürzt; Links ≥ 44 × 44 px. */
export function HeaderBreadcrumb({
  links,
  page,
  onLeave,
}: {
  links: { href: string; label: string }[];
  page: string;
  onLeave?: () => void;
}) {
  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap text-[15px]">
        {links.map((l) => (
          <Fragment key={l.href}>
            <BreadcrumbItem className="min-w-0 shrink">
              <BreadcrumbLink asChild>
                <Link
                  href={l.href}
                  onClick={onLeave}
                  className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center font-medium text-primary"
                >
                  <span className="truncate">{l.label}</span>
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </Fragment>
        ))}
        <BreadcrumbItem className="min-w-0 shrink-[2]">
          <BreadcrumbPage className="truncate">{page}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
