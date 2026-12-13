import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'Videoportal',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="min-h-full">
        {/* Fest stehende Farbflächen hinter dem Glas; bleiben beim Scrollen stehen. */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-[12%] -left-[15%] aspect-square w-[60%] rounded-full bg-[#b9b8ff] opacity-55 blur-[70px]" />
          <div className="absolute top-[8%] -right-[18%] aspect-square w-[55%] rounded-full bg-[#a9dbff] opacity-55 blur-[70px]" />
          <div className="absolute -bottom-[20%] left-1/4 aspect-square w-1/2 rounded-full bg-[#e3d3ff] opacity-55 blur-[70px]" />
        </div>
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-8">{children}</div>
        <Toaster />
      </body>
    </html>
  );
}
