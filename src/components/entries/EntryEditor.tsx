"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MockMediaAttachment } from "@/types";
import { stripHtml } from "@/lib/format";
import { playSoftInkSave } from "@/lib/sfx";
import KeywordSoundBinder from "@/components/entries/KeywordSoundBinder";
import { AudioKeywordExtension } from "./AudioKeywordExtension";

interface EntryEditorProps {
  entryId: string;
  content: string; // HTML string
  editable: boolean;
  autosave?: boolean;
  minHeightClass?: string;
  onSave: (html: string) => Promise<void> | void;
  onMediaAttach: (attachment: MockMediaAttachment) => void;
  onMediaRemove: (attachmentId: string) => void;
  onFocusChange?: (focused: boolean) => void;
}

const normalizeHtml = (html: string) => (html === "<p></p>" ? "" : html);

export default function EntryEditor({
  entryId,
  content,
  editable,
  autosave = true,
  minHeightClass = "min-h-[11rem]",
  onSave,
  onMediaAttach,
  onMediaRemove,
  onFocusChange,
}: EntryEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef(content);
  const autosaveTimerRef = useRef<number | null>(null);
  const onSaveRef = useRef(onSave);
  const autosaveEnabledRef = useRef(autosave);
  const savingRef = useRef(false);
  const editRevisionRef = useRef(0);
  const isDirtyRef = useRef(false);
  const draftKey = `chitthiya:draft:${entryId}`;

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    autosaveEnabledRef.current = autosave;
    if (!autosave && autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  }, [autosave]);

  const [isDirty, setIsDirty] = useState(false);
  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);
  const [isFocused, setIsFocused] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<"idle" | "saving" | "saved">("idle");
  const [wordCount, setWordCount] = useState(() => {
    const plain = stripHtml(content);
    return plain ? plain.split(/\s+/).length : 0;
  });

  const performSave = useCallback(async (html: string, withChime = true) => {
    if (savingRef.current) return;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    const saveRev = editRevisionRef.current;
    savingRef.current = true;
    setSaveFeedback("saving");
    try {
      await onSaveRef.current(html);
      // Only clear dirty state & draft backup if user hasn't typed newer prose while PATCH was in flight.
      if (editRevisionRef.current === saveRev) {
        setIsDirty(false);
        isDirtyRef.current = false;
        try {
          window.localStorage.removeItem(draftKey);
        } catch {
          // ignore storage quota / privacy mode errors
        }
      }
      setSaveFeedback("saved");
      if (withChime) playSoftInkSave();
      window.setTimeout(() => setSaveFeedback("idle"), 1600);
    } catch {
      setSaveFeedback("idle");
    } finally {
      savingRef.current = false;
    }
  }, [draftKey]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          autolink: false,
          HTMLAttributes: {
            class:
              "cursor-pointer text-[#5b3a4f] underline decoration-[#5b3a4f]/30 underline-offset-4 font-medium transition-colors hover:text-[#3d2f1f]",
          },
        },
      }),
      AudioKeywordExtension,
    ],
    content,
    editable,
    editorProps: {
      attributes: {
        class: `prose prose-sm max-w-none focus:outline-none whitespace-pre-wrap leading-relaxed text-[#241206] ${minHeightClass} cursor-text`,
      },
    },
    onFocus: () => {
      setIsFocused(true);
      onFocusChange?.(true);
    },
    onBlur: () => {
      window.setTimeout(() => {
        if (containerRef.current?.contains(document.activeElement)) return;
        setIsFocused(false);
        onFocusChange?.(false);
      }, 60);
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      const dirty = normalizeHtml(html) !== normalizeHtml(contentRef.current);
      editRevisionRef.current += 1;
      setIsDirty(dirty);
      isDirtyRef.current = dirty;
      const plain = stripHtml(html);
      setWordCount(plain ? plain.split(/\s+/).length : 0);

      if (ed.isEditable) {
        try {
          if (dirty && normalizeHtml(html) !== "") {
            window.localStorage.setItem(draftKey, html);
          } else {
            window.localStorage.removeItem(draftKey);
          }
        } catch {
          // ignore storage quota / privacy mode errors
        }
      }

      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      if (dirty && ed.isEditable && autosaveEnabledRef.current) {
        autosaveTimerRef.current = window.setTimeout(() => {
          performSave(ed.getHTML(), false);
        }, 1500);
      }
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  // Block native pointer events from bubbling to react-pageflip while writing.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const stop = (e: Event) => e.stopPropagation();
    const types = ["mousedown", "touchstart", "pointerdown"] as const;
    for (const type of types) el.addEventListener(type, stop);
    return () => {
      for (const type of types) el.removeEventListener(type, stop);
    };
  }, [editor]);

  // Recover any unsaved localStorage draft on mount when editor is ready.
  useEffect(() => {
    if (!editor || !editable) return;
    try {
      const savedDraft = window.localStorage.getItem(draftKey);
      if (
        savedDraft &&
        normalizeHtml(savedDraft) !== "" &&
        normalizeHtml(savedDraft) !== normalizeHtml(contentRef.current)
      ) {
        editor.commands.setContent(savedDraft, { emitUpdate: false });
        const plain = stripHtml(savedDraft);
        const timer = window.setTimeout(() => {
          setWordCount(plain ? plain.split(/\s+/).length : 0);
          setIsDirty(true);
          isDirtyRef.current = true;
        }, 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [editor, editable, draftKey]);

  useEffect(() => {
    // Guard against delayed PATCH responses overwriting newer in-flight edits.
    if (isDirtyRef.current) return;
    if (editor && normalizeHtml(editor.getHTML()) !== normalizeHtml(content)) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [entryId, content, editor]);

  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const handleAudioRemoved = (event: Event) => {
      const { audioId, html } = (event as CustomEvent<{ audioId: string; html: string }>).detail;
      onMediaRemove(audioId);
      performSave(html, false);
    };
    dom.addEventListener("audio-keyword-removed", handleAudioRemoved);
    return () => {
      dom.removeEventListener("audio-keyword-removed", handleAudioRemoved);
    };
  }, [editor, onMediaRemove, performSave]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable);
    editor.view.dispatch(editor.state.tr);
  }, [editor, editable]);

  const handleSaveClick = async () => {
    if (!editor) return;
    await performSave(editor.getHTML(), true);
  };

  if (!editor) return null;

  const toolbarButtons = [
    {
      label: "B",
      title: "Bold",
      active: editor.isActive("bold"),
      action: () => editor.chain().focus().toggleBold().run(),
      className: "font-bold",
    },
    {
      label: "I",
      title: "Italic",
      active: editor.isActive("italic"),
      action: () => editor.chain().focus().toggleItalic().run(),
      className: "italic",
    },
    {
      label: "S",
      title: "Strikethrough",
      active: editor.isActive("strike"),
      action: () => editor.chain().focus().toggleStrike().run(),
      className: "line-through",
    },
    {
      label: "“”",
      title: "Quote",
      active: editor.isActive("blockquote"),
      action: () => editor.chain().focus().toggleBlockquote().run(),
      className: "",
    },
    {
      label: "• List",
      title: "Bullet list",
      active: editor.isActive("bulletList"),
      action: () => editor.chain().focus().toggleBulletList().run(),
      className: "",
    },
  ];

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-2"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && editable) {
          e.preventDefault();
          handleSaveClick();
        }
      }}
    >
      {/* Progressive-disclosure formatting bar: visible only while actively focused */}
      <AnimatePresence initial={false}>
        {editable && isFocused && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3d2f1f]/10 pb-1.5">
              <div className="flex flex-wrap items-center gap-1">
                {toolbarButtons.map((btn) => (
                  <button
                    key={btn.title}
                    type="button"
                    title={btn.title}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={btn.action}
                    className={`rounded px-2 py-0.5 text-xs transition-colors ${btn.className} ${
                      btn.active
                        ? "bg-[#3d2f1f] text-[#f0e6d2]"
                        : "text-[#4f351e] hover:bg-[#3d2f1f]/10"
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#5c3e24]">
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transparent ink-on-paper writing surface (zero web box/fill) */}
      <div
        onClick={() => {
          if (editable && !editor.isFocused) {
            editor.commands.focus("end");
          }
        }}
        className={editable ? "relative cursor-text py-1" : "relative py-1"}
      >
        {editable && wordCount === 0 && (
          <p className="pointer-events-none absolute top-1 left-0 select-none font-serif text-base italic text-[#5c3e24]/55">
            Write your letter here…
          </p>
        )}
        <EditorContent editor={editor} />
      </div>

      {editable && (
        <KeywordSoundBinder
          entryId={entryId}
          editor={editor}
          onAttach={onMediaAttach}
          onRemoveMedia={onMediaRemove}
          onAutoSaveHtml={async (html) => {
            await performSave(html, false);
          }}
        />
      )}

      {editable && (isDirty || saveFeedback !== "idle") && (
        <div className="flex items-center gap-3 pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleSaveClick}
            disabled={saveFeedback === "saving"}
            className="w-fit rounded-full bg-[#3d2f1f] px-3.5 py-1 text-xs font-medium text-[#f0e6d2] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {saveFeedback === "saving"
              ? "Saving…"
              : saveFeedback === "saved"
              ? "Saved ✓"
              : "Save"}
          </motion.button>
          {isDirty && saveFeedback === "idle" && (
            <span className="text-[11px] italic text-[#5c3514]">Unsaved edits</span>
          )}
        </div>
      )}
    </div>
  );
}
