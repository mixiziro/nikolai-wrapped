import { useState, type FormEvent } from "react";
import { Gift } from "lucide-react";
import { config } from "@/config";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Candle() {
  return (
    <svg
      width="64"
      height="112"
      viewBox="0 0 64 112"
      aria-hidden
      className="drop-shadow-[0_0_28px_rgba(243,198,119,0.5)]"
    >
      <g className="flame">
        <path
          d="M32 6c9 12 14 20 14 30a14 14 0 0 1-28 0c0-6 3-10 6-14 1 5 4 7 6 7-2-9-1-15 2-23z"
          fill="#f3c677"
        />
        <path d="M32 26c4 6 6 10 6 15a6 6 0 0 1-12 0c0-3 2-6 6-15z" fill="#fff2cf" />
      </g>
      <rect x="31" y="46" width="2" height="9" fill="#3a2e1a" />
      <rect x="22" y="54" width="20" height="50" rx="3" fill="#f4eee3" />
      <ellipse cx="32" cy="106" rx="26" ry="4" fill="#ffffff" opacity=".1" />
    </svg>
  );
}

/** Первый экран */
export function Gate({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const needCode = config.passcode.trim() !== "";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (needCode && code.trim().toLowerCase() !== config.passcode.trim().toLowerCase()) {
      setError(true);
      return;
    }
    onOpen();
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-6 transition-opacity duration-1000",
        opening && "pointer-events-none opacity-0",
      )}
    >
      <form onSubmit={submit} className="flex max-w-xl flex-col items-center py-12 text-center">
        <Candle />
        <h1 className="mt-8 font-display text-4xl leading-[1.1] text-balance sm:text-6xl">
          С днём святого Николая, {config.herName}
        </h1>
        <p className="mt-5 font-hand text-2xl text-primary sm:text-3xl">Под подушкой кое-что лежит…</p>

        {needCode && (
          <div className="mt-8 w-full max-w-xs text-left">
            <label htmlFor="code" className="mb-2 block text-sm text-muted-foreground">
              {config.passcodeHint}
            </label>
            <Input
              id="code"
              value={code}
              autoComplete="off"
              aria-invalid={error}
              onChange={(e) => {
                setCode(e.target.value);
                setError(false);
              }}
            />
            {error && <p className="mt-2 text-sm text-destructive">Код не подошёл. Попробуй ещё раз.</p>}
          </div>
        )}

        <Button type="submit" size="lg" className="mt-8">
          <Gift /> Заглянуть под подушку
        </Button>
      </form>
    </div>
  );
}
