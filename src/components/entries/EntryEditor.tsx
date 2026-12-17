"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { MockMediaAttachment } from "@/types";
import { stripHtml } from "@/lib/format";
import KeywordSoundBinder from "@/components/entries/KeywordSoundBinder";
import { AudioKeywordExtension } from "./AudioKeywordExtension";

interface EntryEditorProps {
  entryId: string;
  content: string; // HTML string
  editable: boolean;
  minHeightClass?: string;
  onSave: (html: string) => Promise<void> | void;
  onMediaAttach: (attachment: MockMediaAttachment) => void;
  onMediaRemove: (attachmentId: string) => void;
}

export default function EntryEditor({
  entryId,
  content,
  editable,
  minHeightClass = "min-h-[11rem]",
  onSave,
  onMediaAttach,
  onMediaRemove,
}: EntryEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef(content);
  useEffect(() => {
    contentRef.current = content;
  }, [content]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<"idle" | "saving" | "saved">("idle");
  const [wordCount, setWordCount] = useState(() => {
    const plain = stripHtml(content);
    return plain ? plain.split(/\s+/).length : 0;
  });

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
        class: `prose prose-sm max-w-none focus:outline-none whitespace-pre-wrap leading-relaxed text-[#3d2f1f] ${minHeightClass} cursor-text`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      setIsDirty(html !== contentRef.current);
      const plain = stripHtml(html);
      setWordCount(plain ? plain.split(/\s+/).length : 0);
    },
    immediatelyRender: false,
  });

  // Block native pointer events from ever bubbling to react-pageflip while
  // clicking, selecting text, or typing anywhere inside the writing field.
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

  useEffect(() => {
    if (editor && editor.getHTML() !== content) {
      editor.commands.setContent(content);
    }
  }, [entryId, content, editor]);

  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const handleAudioRemoved = (event: Event) => {
      const { audioId, html } = (event as CustomEvent<{ audioId: string; html: string }>).detail;
      onMediaRemove(audioId);
      onSave(html);
    };
    dom.addEventListener("audio-keyword-removed", handleAudioRemoved);
    return () => {
      dom.removeEventListener("audio-keyword-removed", handleAudioRemoved);
    };
  }, [editor, onMediaRemove, onSave]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable);
    editor.view.dispatch(editor.state.tr);
  }, [editor, editable]);

  const handleSaveClick = async () => {
    if (!editor || saveFeedback === "saving") return;
    setSaveFeedback("saving");
    try {
      await onSave(editor.getHTML());
      setIsDirty(false);
      setSaveFeedback("saved");
      window.setTimeout(() => setSaveFeedback("idle"), 1800);
    } catch {
      setSaveFeedback("idle");
    }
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
      {editable && (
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
                    : "text-[#6b523d] hover:bg-[#3d2f1f]/10"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#8a7a63]">
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
        </div>
      )}

      <div
        onClick={() => {
          if (editable && !editor.isFocused) {
            editor.commands.focus("end");
          }
        }}
        className={`rounded-lg px-2 py-1.5 transition-colors ${
          editable ? "cursor-text hover:bg-[#3d2f1f]/[0.02] focus-within:bg-white/25" : ""
        }`}
      >
        <EditorContent editor={editor} />
      </div>

      {editable && (
        <KeywordSoundBinder
          entryId={entryId}
          editor={editor}
          onAttach={onMediaAttach}
          onRemoveMedia={onMediaRemove}
          onAutoSaveHtml={async (html) => {
            await onSave(html);
            setIsDirty(false);
          }}
        />
      )}

      {editable && (
        <div className="flex items-center gap-3 pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleSaveClick}
            disabled={saveFeedback === "saving"}
            className="w-fit rounded-full bg-[#3d2f1f] px-4 py-1.5 text-xs font-medium text-[#f0e6d2] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {saveFeedback === "saving"
              ? "Saving…"
              : saveFeedback === "saved"
              ? "Saved ✓"
              : "Save"}
          </motion.button>
          {isDirty && saveFeedback === "idle" && (
            <span className="text-[11px] italic text-[#9e6b3b]">Unsaved edits</span>
          )}
        </div>
      )}
    </div>
  );
}
