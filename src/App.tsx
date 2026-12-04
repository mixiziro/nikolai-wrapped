import { useEffect, useRef, useState } from "react";
import { config } from "@/config";
import { asset } from "@/lib/format";
import { Snow } from "@/components/Snow";
import { MusicButton } from "@/components/MusicButton";
import { Gate } from "@/components/sections/Gate";
import { Hero } from "@/components/sections/Hero";
import { FirstMessages } from "@/components/sections/FirstMessages";
import { BigNumbers } from "@/components/sections/BigNumbers";
import { Balance } from "@/components/sections/Balance";
import { Timeline } from "@/components/sections/Timeline";
import { Rhythm } from "@/components/sections/Rhythm";
import { Words } from "@/components/sections/Words";
import { Stickers } from "@/components/sections/Stickers";
import { Records } from "@/components/sections/Records";
import { Gallery } from "@/components/sections/Gallery";
import { Finale } from "@/components/sections/Finale";

type Phase = "locked" | "opening" | "open";

function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div aria-hidden className="fixed inset-x-0 top-0 z-40 h-[3px] bg-transparent">
      <div className="h-full origin-left bg-primary" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState<Phase>("locked");
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    document.body.style.overflow = phase === "locked" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [phase]);

  const handleOpen = () => {
    void audioRef.current?.play().catch(() => {});
    setPhase("opening");
    window.setTimeout(() => setPhase("open"), 1000);
  };

  return (
    <div className="relative min-h-svh overflow-x-clip">
      <Snow />
      {config.music && <audio ref={audioRef} src={asset(config.music)} loop preload="auto" />}

      {phase !== "locked" && (
        <>
          <ScrollProgress />
          <main className="relative z-10">
            <Hero />
            <FirstMessages />
            <BigNumbers />
            <Balance />
            <Timeline />
            <Rhythm />
            <Words />
            <Stickers />
            <Records />
            <Gallery />
            <Finale />
            <footer className="px-6 pb-16 text-center text-sm text-muted-foreground">
              Сделано для {config.herName}. С днём святого Николая!
            </footer>
          </main>
        </>
      )}

      {phase !== "open" && <Gate opening={phase === "opening"} onOpen={handleOpen} />}
      {config.music && phase !== "locked" && <MusicButton audioRef={audioRef} />}
    </div>
  );
}
