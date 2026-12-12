import { connection } from 'next/server';
import { Suspense } from 'react';
import { CourseGrid } from '@/components/CourseGrid';
import { Header } from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import { listCourses } from '@/lib/catalog/queries';
import { unixNow } from '@/lib/format';

async function Courses() {
  await connection();
  return <CourseGrid courses={listCourses()} now={unixNow()} />;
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
