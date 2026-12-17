"use client";

import { MarkViewContent, MarkViewProps } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import { useSeatStore } from '@/store/useSeatStore';
import { toast } from '@/store/useToastStore';
import { CheckIcon, CloseIcon } from '@/components/ui/Icons';

// Single global audio instance to prevent HTML5 audio pool exhaustion
let sharedAudioPlayer: HTMLAudioElement | null = null;
let activeAudioId: string | null = null;
const playbackListeners = new Set<() => void>();

function notifyPlaybackChange() {
  playbackListeners.forEach((cb) => cb());
}

export default function AudioKeywordMarkView(props: MarkViewProps) {
  const audioId = props.mark.attrs.audioId;
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [canEdit, setCanEdit] = useState(() => props.editor.isEditable);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const syncEditable = () => setCanEdit(props.editor.isEditable);
    syncEditable();
    props.editor.on('transaction', syncEditable);
    return () => {
      props.editor.off('transaction', syncEditable);
    };
  }, [props.editor]);

  useEffect(() => {
    const syncPlaying = () => {
      setIsPlaying(
        Boolean(sharedAudioPlayer && !sharedAudioPlayer.paused && activeAudioId === audioId)
      );
    };
    playbackListeners.add(syncPlaying);
    syncPlaying();
    return () => {
      playbackListeners.delete(syncPlaying);
    };
  }, [audioId]);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), 3500);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  const handlePlay = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!sharedAudioPlayer) {
      sharedAudioPlayer = new Audio();
      sharedAudioPlayer.onended = () => {
        activeAudioId = null;
        notifyPlaybackChange();
      };
      sharedAudioPlayer.onpause = () => {
        notifyPlaybackChange();
      };
    }

    if (activeAudioId === audioId && !sharedAudioPlayer.paused) {
      sharedAudioPlayer.pause();
      activeAudioId = null;
      notifyPlaybackChange();
      return;
    }

    sharedAudioPlayer.pause();
    sharedAudioPlayer.src = `/api/media/${audioId}`;
    activeAudioId = audioId;

    sharedAudioPlayer
      .play()
      .then(() => notifyPlaybackChange())
      .catch((err) => {
        activeAudioId = null;
        notifyPlaybackChange();
        console.error('Audio play failed:', err);
      });
  };

  const executeDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isDeleting || !props.editor.isEditable) return;

    setIsDeleting(true);
    setConfirming(false);
    try {
      if (activeAudioId === audioId && sharedAudioPlayer) {
        sharedAudioPlayer.pause();
        activeAudioId = null;
        notifyPlaybackChange();
      }

      const sessionSeat = useSeatStore.getState().sessionSeat;
      const res = await fetch(`/api/media/${audioId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionSeat }),
      });
      if (!res.ok) {
        throw new Error('Failed to delete media');
      }

      if (containerRef.current) {
        const pos = props.editor.view.posAtDOM(containerRef.current, 0);
        if (typeof pos === 'number') {
          props.editor
            .chain()
            .focus()
            .setTextSelection(pos)
            .extendMarkRange('audioKeyword')
            .unsetMark('audioKeyword')
            .run();
        }
      }

      props.editor.view.dom.dispatchEvent(
        new CustomEvent('audio-keyword-removed', {
          detail: { audioId, html: props.editor.getHTML() },
        })
      );
      toast.success('Audio attachment removed.');
    } catch (err) {
      console.error('Failed to delete media', err);
      setIsDeleting(false);
      toast.error('Failed to delete audio.');
    }
  };

  return (
    <span ref={containerRef} className="inline-flex items-baseline mx-0.5 group">
      <span
        onClick={handlePlay}
        className={`cursor-pointer font-medium underline underline-offset-4 transition-colors ${
          isPlaying
            ? 'text-[#3d2f1f] decoration-[#5b3a4f] bg-[#5b3a4f]/10 rounded px-0.5 animate-pulse'
            : 'text-[#5b3a4f] decoration-[#5b3a4f]/30 hover:text-[#3d2f1f]'
        }`}
      >
        <MarkViewContent />
      </span>
      {canEdit && !confirming && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setConfirming(true);
          }}
          disabled={isDeleting}
          title="Remove audio"
          aria-label="Remove audio"
          contentEditable={false}
          className="ml-0.5 inline-flex items-center text-[#8a4b4b] opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:text-red-700 cursor-pointer select-none"
          style={{ verticalAlign: 'middle' }}
        >
          <CloseIcon className="h-2.5 w-2.5" />
        </button>
      )}
      {canEdit && confirming && (
        <span
          contentEditable={false}
          className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#3d2f1f] px-1.5 py-0.5 text-[10px] text-[#f0e6d2] shadow-sm select-none"
        >
          <button
            type="button"
            onClick={executeDelete}
            title="Confirm remove audio"
            aria-label="Confirm remove audio"
            className="text-emerald-300 hover:text-emerald-200 cursor-pointer"
          >
            <CheckIcon className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setConfirming(false);
            }}
            title="Cancel remove audio"
            aria-label="Cancel remove audio"
            className="text-[#f0e6d2]/70 hover:text-white cursor-pointer"
          >
            <CloseIcon className="h-2.5 w-2.5" />
          </button>
        </span>
      )}
    </span>
  );
}
