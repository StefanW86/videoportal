import { connection } from 'next/server';
import { Suspense } from 'react';
import { ContinueWatching } from '@/components/ContinueWatching';
import { CourseGrid } from '@/components/CourseGrid';
import { Brand, Header } from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import { continueWatching, listCourses } from '@/lib/catalog/queries';
import { formatDayDate, greeting, unixNow } from '@/lib/format';

const largeTitle = 'text-[34px] leading-[41px] font-bold tracking-[-0.02em]';

async function Home() {
  await connection();
  const now = unixNow();
  return (
    <>
      {/* iPad: Logo und h1 in der Leiste; iPhone: Datum in der Leiste, h1 groß darunter. */}
      <Header>
        <Brand className="max-sm:hidden" />
        <p className="text-[13px] font-medium text-muted-foreground sm:hidden">
          {formatDayDate(now)}
        </p>
      </Header>
      <h1 className={`${largeTitle} mt-1 mb-4 sm:hidden`}>Videoportal</h1>
      <p className={`${largeTitle} mt-1 mb-5 max-sm:hidden`}>{greeting(now)}</p>
      <ContinueWatching videos={continueWatching()} now={now} />
      <CourseGrid courses={listCourses()} now={now} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="mt-8 h-48 w-full rounded-[28px] bg-white/50" />}>
      <Home />
    </Suspense>
  );
}
