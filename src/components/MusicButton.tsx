import { useEffect, useState, type RefObject } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MusicButton({ audioRef }: { audioRef: RefObject<HTMLAudioElement | null> }) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    audio.addEventListener("play", on);
    audio.addEventListener("pause", off);
    setPlaying(!audio.paused);
    return () => {
      audio.removeEventListener("play", on);
      audio.removeEventListener("pause", off);
    };
  }, [audioRef]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => {});
    else audio.pause();
  };

  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      onClick={toggle}
      aria-label={playing ? "Выключить музыку" : "Включить музыку"}
      className="fixed right-4 bottom-4 z-40 size-11 rounded-full border border-border bg-secondary/80 backdrop-blur"
    >
      {playing ? <Volume2 /> : <VolumeX />}
    </Button>
  );
}
