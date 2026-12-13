import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="space-y-4 py-10 text-center">
      <h2 className="text-xl font-semibold">Video nicht gefunden</h2>
      <Button asChild className="h-11">
        <Link href="/">Zur Startseite</Link>
      </Button>
    </div>
  );
}
