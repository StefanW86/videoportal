import { VideoRow } from '@/components/VideoRow';
import type { PlayerVideo } from './Player';

export function CourseOutline({
  videos,
  currentId,
  onSelect,
}: {
  videos: PlayerVideo[];
  currentId: string;
  onSelect: (id: string) => void;
}) {
  const chapters = [...Map.groupBy(videos, (v) => v.chapterId).values()];
  return (
    <div className="space-y-4">
      {chapters.map(([first, ...rest]) => (
        <section key={first.chapterId}>
          <h3 className="mb-1 font-semibold">
            {first.chapterNr !== null && `${first.chapterNr} `}
            {first.chapterTitle}
          </h3>
          <div className="space-y-1">
            {[first, ...rest].map((v) => (
              <VideoRow
                key={v.id}
                video={v}
                thumbSrc={v.thumbSrc}
                compact
                current={v.id === currentId}
                onSelect={() => onSelect(v.id)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
