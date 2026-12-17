"use client";

import { MarkViewContent, MarkViewProps } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import { useSeatStore } from '@/store/useSeatStore';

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

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isDeleting || !props.editor.isEditable) return;

    const confirmDelete = window.confirm('Remove audio attachment?');
    if (!confirmDelete) return;

    setIsDeleting(true);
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
    } catch (err) {
      console.error('Failed to delete media', err);
      setIsDeleting(false);
      alert('Failed to delete audio.');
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
      {canEdit && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          title="Remove audio"
          contentEditable={false}
          className="ml-0.5 text-[9px] text-red-500/70 hover:text-red-600 transition-colors cursor-pointer select-none"
          style={{ verticalAlign: 'sub', transform: 'translateY(1px)' }}
        >
          {isDeleting ? '...' : '❌'}
        </button>
      )}
    </span>
  );
}
