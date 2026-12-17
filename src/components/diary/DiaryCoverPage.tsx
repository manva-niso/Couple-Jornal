"use client";

interface DiaryCoverPageProps {
  onOpen?: () => void;
  variant?: "front" | "back";
}

export default function DiaryCoverPage({
  onOpen,
  variant = "front",
}: DiaryCoverPageProps) {
  const isBack = variant === "back";

  return (
    <div
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={isBack ? "Return to front cover" : "Open diary"}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (onOpen && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`diary-hard-cover ${onOpen ? "cursor-pointer select-none" : ""}`}
    >
      {/* Subtle crimson ribbon bookmark peeking from top edge */}
      {!isBack && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[14%] top-[-0.25rem] h-14 w-4 bg-gradient-to-r from-[#6d1f2c] via-[#a03040] to-[#7c2432] shadow-md"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)" }}
        />
      )}

      <div className="diary-hard-cover-frame">
        {isBack ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#d6b778]/75">
              Chitthiya
            </p>
            <div
              className="my-4 h-px w-20"
              style={{
                background: "linear-gradient(90deg, transparent, #d6b778, transparent)",
              }}
            />
            {onOpen && (
              <span className="rounded-full border border-[#e3c06e]/40 bg-white/5 px-4 py-1.5 text-xs font-medium tracking-wider text-[#f3dfb4] transition-colors hover:bg-white/10">
                ← Back to Cover
              </span>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center pt-10 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e3c06e]/80">
                A shared keepsake
              </p>
              <div
                className="my-5 h-px w-24"
                style={{
                  background: "linear-gradient(90deg, transparent, #e3c06e, transparent)",
                }}
              />
              <h2 className="diary-display text-balance text-5xl italic leading-none text-[#f6e4ba] drop-shadow-sm md:text-6xl">
                Chitthiya
              </h2>
              <p className="mt-6 max-w-xs font-serif text-sm leading-relaxed text-[#e5d4b0]/80 text-pretty">
                A collection of small days, held carefully and returned to whenever they matter.
              </p>
            </div>

            <div className="mx-auto flex max-w-[16rem] flex-col items-center gap-3 pb-4 text-center">
              <span className="rounded-full border border-[#e3c06e]/45 bg-[#e3c06e]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f6e4ba] shadow-sm transition-colors hover:bg-[#e3c06e]/20">
                Click to Open →
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
