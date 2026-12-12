import { connection } from 'next/server';
import { Suspense } from 'react';
import { ContinueWatching } from '@/components/ContinueWatching';
import { CourseGrid } from '@/components/CourseGrid';
import { Header } from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import { continueWatching, listCourses } from '@/lib/catalog/queries';
import { unixNow } from '@/lib/format';

async function Courses() {
  await connection();
  const now = unixNow();
  return (
    <>
      <ContinueWatching videos={continueWatching()} now={now} />
      <CourseGrid courses={listCourses()} now={now} />
    </>
  );
}

export default function Home() {
  return (
    <>
      <Header />
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <Courses />
      </Suspense>
    </>
  );
}
