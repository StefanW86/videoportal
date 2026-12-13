import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function NotFoundCard({ title }: { title: string }) {
  return (
    <Card className="mx-auto mt-12 max-w-md items-center gap-4 rounded-[28px] p-8 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <Button asChild className="h-11 px-5">
        <Link href="/">Zur Startseite</Link>
      </Button>
    </Card>
  );
}
