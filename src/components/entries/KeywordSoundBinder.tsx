"use client";

import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import type { MockMediaAttachment } from "@/types";
import { useViewStore } from "@/store/useViewStore";
import { useSeatStore } from "@/store/useSeatStore";
import { toast } from "@/store/useToastStore";
import { getMediaPlayUrl } from "@/lib/format";
import { CloseIcon, MicIcon } from "@/components/ui/Icons";

interface KeywordSoundBinderProps {
  entryId: string;
  editor: Editor | null;
  onAttach: (attachment: MockMediaAttachment) => void;
  onRemoveMedia: (attachmentId: string) => void;
  onAutoSaveHtml: (html: string) => Promise<void> | void;
}

interface MenuPosition {
  top: number;
  left: number;
}

function collectAudioIdsInDoc(editor: Editor, from?: number, to?: number): Set<string> {
  const ids = new Set<string>();
  const doc = editor.state.doc;
  const start = from ?? 0;
  const end = to ?? doc.content.size;
  doc.nodesBetween(start, end, (node) => {
    for (const mark of node.marks) {
      if (mark.type.name === "audioKeyword" && mark.attrs.audioId) {
        ids.add(String(mark.attrs.audioId));
      }
    }
  });
  return ids;
}

export default function KeywordSoundBinder({
  entryId,
  editor,
  onAttach,
  onRemoveMedia,
  onAutoSaveHtml,
}: KeywordSoundBinderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const [keyword, setKeyword] = useState("");
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectionRange, setSelectionRange] = useState<{ from: number; to: number } | null>(null);
  const [isReplacing, setIsReplacing] = useState(false);

  // --- Recording & interaction refs (prevent stale closures / premature blur close) ---
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const isRecordingRef = useRef(false);
  const isUploadingRef = useRef(false);
  const isPickingFileRef = useRef(false);
  const cancelRecordingRef = useRef(false);

  const computePosition = useCallback(
    (from: number): MenuPosition | null => {
      if (!editor) return null;
      try {
        const coordinates = editor.view.coordsAtPos(from);
        const popupWidth = popupRef.current?.offsetWidth || 340;
        const popupHeight = popupRef.current?.offsetHeight || 44;
        return {
          top: Math.max(
            12,
            Math.min(coordinates.bottom + 8, window.innerHeight - popupHeight - 12)
          ),
          left: Math.max(
            12,
            Math.min(coordinates.left, window.innerWidth - popupWidth - 12)
          ),
        };
      } catch {
        return null;
      }
    },
    [editor]
  );

  const closeMenu = useCallback(() => {
    setKeyword("");
    setPosition(null);
    setSelectionRange(null);
    setIsReplacing(false);
  }, []);

  useEffect(() => {
    if (!editor) return;

    const updateSelection = () => {
      if (isRecordingRef.current || isUploadingRef.current) return;

      if (!editor.isFocused) {
        if (!isPickingFileRef.current) {
          closeMenu();
        }
        return;
      }

      const { from, to } = editor.state.selection;
      const selectedText = editor.state.doc.textBetween(from, to, " ").trim();

      if (!selectedText) {
        closeMenu();
        return;
      }

      const nextPos = computePosition(from);
      if (!nextPos) {
        closeMenu();
        return;
      }

      const overlapping = collectAudioIdsInDoc(editor, from, to);
      setKeyword(selectedText);
      setSelectionRange({ from, to });
      setIsReplacing(overlapping.size > 0);
      setPosition(nextPos);
    };

    const handleBlur = () => {
      window.setTimeout(() => {
        if (
          isRecordingRef.current ||
          isUploadingRef.current ||
          isPickingFileRef.current
        ) {
          return;
        }
        if (!editor.isFocused) {
          closeMenu();
        }
      }, 0);
    };

    editor.on("selectionUpdate", updateSelection);
    editor.on("blur", handleBlur);

    return () => {
      editor.off("selectionUpdate", updateSelection);
      editor.off("blur", handleBlur);
    };
  }, [editor, closeMenu, computePosition]);

  const isOpen = Boolean(position && keyword);

  // Keep popup anchored when scrolling the page or diary container.
  useEffect(() => {
    if (!editor || !selectionRange || !isOpen) return;

    const syncPosition = () => {
      const nextPos = computePosition(selectionRange.from);
      if (nextPos) setPosition(nextPos);
    };

    window.addEventListener("scroll", syncPosition, true);
    window.addEventListener("resize", syncPosition);
    return () => {
      window.removeEventListener("scroll", syncPosition, true);
      window.removeEventListener("resize", syncPosition);
    };
  }, [editor, selectionRange, isOpen, computePosition]);

  // Clear file-picker guard once window regains focus (covers cancelling the file dialog).
  useEffect(() => {
    const handleWindowFocus = () => {
      window.setTimeout(() => {
        isPickingFileRef.current = false;
        if (
          editor &&
          !editor.isFocused &&
          !isRecordingRef.current &&
          !isUploadingRef.current
        ) {
          closeMenu();
        }
      }, 150);
    };
    window.addEventListener("focus", handleWindowFocus);
    return () => window.removeEventListener("focus", handleWindowFocus);
  }, [editor, closeMenu]);

  const uploadAndAttach = async (
    file: File,
    targetRange: { from: number; to: number },
    targetKeyword: string
  ) => {
    if (!targetKeyword || !targetRange || !editor) return;

    isUploadingRef.current = true;
    setIsUploading(true);
    try {
      const sessionSeat = useSeatStore.getState().sessionSeat;
      const previousIdsInRange = collectAudioIdsInDoc(
        editor,
        targetRange.from,
        targetRange.to
      );

      const formData = new FormData();
      formData.append("file", file);
      formData.append("entryId", entryId);
      formData.append("mediaType", "SOUND");
      formData.append("keyword", targetKeyword);
      formData.append("sessionSeat", sessionSeat);

      const response = await fetch("/api/media/upload", { method: "POST", body: formData });
      if (!response.ok) throw new Error("Failed to upload media");

      const data = await response.json();

      onAttach({
        id: data.id,
        keyword: targetKeyword,
        url: getMediaPlayUrl(data.id, file.name),
        type: "SOUND",
        label: file.name,
      });

      editor
        .chain()
        .focus()
        .setTextSelection(targetRange)
        .unsetMark("audioKeyword")
        .setMark("audioKeyword", { audioId: data.id })
        .run();

      // Clean up any replaced audio attachment that is no longer referenced in the document.
      if (previousIdsInRange.size > 0) {
        const remainingIds = collectAudioIdsInDoc(editor);
        for (const oldId of previousIdsInRange) {
          if (oldId !== data.id && !remainingIds.has(oldId)) {
            fetch(`/api/media/${oldId}`, {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionSeat }),
            })
              .then((res) => {
                if (res.ok) onRemoveMedia(oldId);
              })
              .catch(() => {});
          }
        }
      }

      // Persist the updated HTML containing the new <span data-audio-id="..."> mark.
      await onAutoSaveHtml(editor.getHTML());

      toast.success("Audio attached.");
      closeMenu();
    } catch (error) {
      console.error("Keyword upload error:", error);
      toast.error("Failed to upload keyword sound.");
    } finally {
      isUploadingRef.current = false;
      isPickingFileRef.current = false;
      setIsUploading(false);
    }
  };

  const handleFilePicked = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    isPickingFileRef.current = false;
    if (!file || !selectionRange || !keyword) {
      event.target.value = "";
      return;
    }
    const targetRange = selectionRange;
    const targetKeyword = keyword;
    await uploadAndAttach(file, targetRange, targetKeyword);
    event.target.value = "";
  };

  const startRecording = async () => {
    const capturedRange = selectionRange;
    const capturedKeyword = keyword;
    if (!capturedRange || !capturedKeyword) return;

    try {
      cancelRecordingRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordedChunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
        isRecordingRef.current = false;
        setIsRecording(false);
        setRecordSeconds(0);

        if (cancelRecordingRef.current) {
          recordedChunksRef.current = [];
          closeMenu();
          return;
        }

        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        const file = new File([blob], `recording-${Date.now()}.webm`, { type: "audio/webm" });
        await uploadAndAttach(file, capturedRange, capturedKeyword);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      isRecordingRef.current = true;
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (error) {
      console.error("Microphone access error:", error);
      toast.error("Couldn't access the microphone. Check browser permissions.");
    }
  };

  const stopRecording = (cancel = false) => {
    cancelRecordingRef.current = cancel;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      isRecordingRef.current = false;
      setIsRecording(false);
    }
  };

  const currentEntryId = useViewStore((s) => s.currentEntryId);
  useEffect(() => {
    if (currentEntryId === entryId) return;
    if (isRecordingRef.current) {
      stopRecording(true);
    } else {
      closeMenu();
    }
  }, [currentEntryId, entryId, closeMenu]);

  useEffect(() => {
    return () => {
      cancelRecordingRef.current = true;
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
    };
  }, []);

  if (!position || !keyword) return null;

  const popup = (
    <motion.div
      ref={popupRef}
      initial={{ opacity: 0, y: 4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
      className="fixed z-50 flex items-center gap-2 rounded-lg bg-[#3d2f1f] px-3 py-2 text-xs text-[#f0e6d2] shadow-lg"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(event) => event.preventDefault()}
    >
      {isRecording ? (
        <>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            Recording… {String(Math.floor(recordSeconds / 60)).padStart(1, "0")}:
            {String(recordSeconds % 60).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => stopRecording(false)}
            className="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700 transition-colors"
          >
            Stop
          </button>
          <button
            type="button"
            onClick={() => stopRecording(true)}
            className="rounded bg-white/15 px-2 py-1 font-medium text-[#f0e6d2] hover:bg-white/25 transition-colors"
          >
            Cancel
          </button>
        </>
      ) : (
        <>
          <span className="max-w-44 truncate">
            {isUploading
              ? "Uploading…"
              : isReplacing
              ? `Replace audio on "${keyword}"`
              : `Attach audio to "${keyword}"`}
          </span>
          {!isUploading && (
            <>
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-1 rounded bg-[#5b3a4f] px-2 py-1 font-medium text-[#f0e6d2] hover:opacity-90 transition-opacity"
              >
                <MicIcon className="h-3 w-3" />
                <span>Record</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  isPickingFileRef.current = true;
                  fileInputRef.current?.click();
                }}
                className="cursor-pointer rounded bg-[#f0e6d2] px-2 py-1 font-medium text-[#3d2f1f] hover:bg-[#e0d6c2] transition-colors"
              >
                Choose file
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleFilePicked}
                disabled={isUploading}
                className="sr-only"
                aria-hidden="true"
                tabIndex={-1}
              />
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close audio menu"
                className="ml-0.5 text-[#f0e6d2]/60 hover:text-[#f0e6d2]"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </>
      )}
    </motion.div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(popup, document.body);
}
