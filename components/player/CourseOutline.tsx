import { VideoList, VideoRow } from '@/components/VideoRow';
import type { PlayerVideo } from './Player';

/** Alle Kapitel als kompakte Listen; im aktuellen Kapitel „Video x von y“. */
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
    <div className="space-y-6">
      {chapters.map((list) => {
        const first = list[0];
        const index = list.findIndex((v) => v.id === currentId);
        return (
          <section key={first.chapterId}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
              <h3 className="text-[17px] font-semibold">
                {first.chapterNr !== null && `${first.chapterNr} `}
                {first.chapterTitle}
              </h3>
              {index >= 0 && (
                <span className="shrink-0 text-[13px] text-muted-foreground">
                  {`Video ${index + 1} von ${list.length}`}
                </span>
              )}
            </div>
            <VideoList>
              {list.map((v) => (
                <VideoRow
                  key={v.id}
                  video={v}
                  thumbSrc={v.thumbSrc}
                  compact
                  current={v.id === currentId}
                  onSelect={() => onSelect(v.id)}
                />
              ))}
            </VideoList>
          </section>
        );
      })}
    </div>
  );
}
