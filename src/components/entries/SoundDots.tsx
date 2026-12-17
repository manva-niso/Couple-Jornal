"use client";

import { useEffect, useRef, useState } from "react";
import { Howl } from "howler";
import type { MockMediaAttachment } from "@/types";
import { useSeatStore } from "@/store/useSeatStore";
import { toast } from "@/store/useToastStore";
import { getMediaPlayUrl } from "@/lib/format";
import { CloseIcon, PlusIcon } from "@/components/ui/Icons";

// A warm, varied palette so each attached sound is visually distinct at a
// glance, cycling by position rather than every dot being the same color.
const DOT_COLORS = [
  "#c9a227", // gold
  "#8a4b2e", // rust brown
  "#2f6f6a", // teal
  "#a13d1f", // burnt orange
  "#6b4226", // dark brown
  "#c17a3d", // amber
  "#4c6b52", // olive green
  "#9c3b4f", // wine
];

interface SoundDotProps {
  media: MockMediaAttachment;
  color: string;
  editable: boolean;
  onRemove: () => void;
}

function SoundDot({ media, color, editable, onRemove }: SoundDotProps) {
  const howlRef = useRef<Howl | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const playUrl = getMediaPlayUrl(media.id, media.label);

  useEffect(() => {
    const sound = new Howl({
      src: [playUrl],
      html5: true,
      onplay: () => setIsPlaying(true),
      onpause: () => setIsPlaying(false),
      onstop: () => setIsPlaying(false),
      onend: () => setIsPlaying(false),
      onloaderror: () => setLoadError(true),
      onplayerror: () => setLoadError(true),
    });
    howlRef.current = sound;
    return () => {
      sound.unload();
      if (howlRef.current === sound) howlRef.current = null;
    };
  }, [playUrl]);

  const toggle = () => {
    const sound = howlRef.current;
    if (!sound) return;
    if (sound.playing()) sound.pause();
    else sound.play();
  };

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={toggle}
        title={media.label ?? "Untitled sound"}
        aria-label={`${isPlaying ? "Pause" : "Play"} ${media.label ?? "sound"}`}
        disabled={loadError}
        style={{ backgroundColor: loadError ? "#dc2626" : color }}
        className={`h-2.5 w-2.5 rounded-full ring-offset-1 transition-all ${
          isPlaying ? "scale-125 ring-2 ring-[#3d2f1f]/40 ring-offset-[#faf6ec]" : "hover:scale-110"
        }`}
      />
      {editable && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${media.label ?? "sound"}`}
          className="absolute -bottom-1.5 -right-1.5 flex h-3 w-3 items-center justify-center rounded-full bg-[#faf6ec] text-[#8a7a63] opacity-0 shadow-sm transition-opacity hover:text-[#3d2f1f] group-hover:opacity-100"
        >
          <CloseIcon className="h-2 w-2" />
        </button>
      )}
    </div>
  );
}

interface SoundDotsProps {
  entryId: string;
  media: MockMediaAttachment[];
  editable: boolean;
  onAttach: (attachment: MockMediaAttachment) => void;
  onRemove: (attachmentId: string) => void | Promise<void>;
}

export default function SoundDots({ entryId, media, editable, onAttach, onRemove }: SoundDotsProps) {
  const [isUploading, setIsUploading] = useState(false);
  const generalMedia = media.filter((m) => !m.keyword);

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("entryId", entryId);
      formData.append("mediaType", "SOUND");
      formData.append("sessionSeat", useSeatStore.getState().sessionSeat);

      const response = await fetch("/api/media/upload", { method: "POST", body: formData });
      if (!response.ok) throw new Error("Failed to upload media");
      const data = await response.json();

      onAttach({
        id: data.id,
        keyword: null,
        url: getMediaPlayUrl(data.id, file.name),
        type: "SOUND",
        label: file.name,
      });
      toast.success("Audio attached.");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload sound.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  if (!editable && generalMedia.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      {generalMedia.map((m, i) => (
        <SoundDot
          key={m.id}
          media={m}
          color={DOT_COLORS[i % DOT_COLORS.length]}
          editable={editable}
          onRemove={() => onRemove(m.id)}
        />
      ))}

      {editable && (
        <label
          title="Attach audio"
          aria-label="Attach audio"
          className={`relative flex h-4 w-4 items-center justify-center rounded-full bg-[#3d2f1f] text-[#f0e6d2] shadow-sm transition-transform ${
            isUploading ? "cursor-wait opacity-50" : "cursor-pointer hover:scale-110"
          }`}
        >
          <PlusIcon className="pointer-events-none h-2.5 w-2.5" />
          <input
            type="file"
            accept="audio/*"
            onChange={handleFileSelected}
            disabled={isUploading}
            className="sr-only"
          />
        </label>
      )}
    </div>
  );
}