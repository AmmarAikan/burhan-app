"use client";
import { useEffect, useRef } from "react";
export function AudioBlobPlayer({
  blob,
  label,
}: {
  blob: Blob;
  label: string;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = ref.current,
      url = URL.createObjectURL(blob);
    if (audio) audio.src = url;
    return () => {
      audio?.pause();
      audio?.removeAttribute("src");
      audio?.load();
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  return <audio ref={ref} controls preload="metadata" aria-label={label} />;
}
