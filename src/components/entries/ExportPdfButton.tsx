"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Document, Page, Text, View, StyleSheet, pdf } from "@react-pdf/renderer";
import { useEntries } from "@/hooks/useEntries";
import { useViewStore } from "@/store/useViewStore";
import { useAccountStore } from "@/store/useAccountStore";
import { toast } from "@/store/useToastStore";
import { formatEntryDate, getSeatLabel, toDateKey, type SeatDisplayNames } from "@/lib/format";
import { DownloadIcon } from "@/components/ui/Icons";
import type { MockEntry } from "@/types";

// Tiptap gives us HTML. React-PDF can't render arbitrary HTML, so we reduce
// it to plain paragraphs — good enough for a clean printed page without
// pulling in a full HTML-to-PDF renderer.
function htmlToParagraphs(html: string): string[] {
  return html
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 72,
    paddingBottom: 60,
    paddingHorizontal: 72, // 1in margins on US Letter
    fontFamily: "Times-Roman",
  },
  title: { fontSize: 22, fontStyle: "italic", marginBottom: 6 },
  meta: { fontSize: 10, color: "#6b5744", marginBottom: 28 },
  paragraph: { fontSize: 12, lineHeight: 1.6, marginBottom: 12 },
  soundHeading: { fontSize: 10, marginTop: 24, marginBottom: 6, color: "#6b5744" },
  soundLabel: { fontSize: 10, marginBottom: 3, color: "#6b5744" },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 72,
    right: 72,
    fontSize: 9,
    color: "#a3907c",
    textAlign: "center",
  },
});

function EntryPdfDocument({
  entry,
  includeSoundLabels,
  seatNames,
}: {
  entry: MockEntry;
  includeSoundLabels: boolean;
  seatNames: SeatDisplayNames;
}) {
  const formattedDate = formatEntryDate(entry.date);
  const ownerLabel = getSeatLabel(entry.ownerSeat, seatNames);
  const paragraphs = htmlToParagraphs(entry.content || "");
  const sounds = includeSoundLabels ? entry.media ?? [] : [];
  const title = entry.tag || "Untitled";

  return (
    <Document>
      {/* No fixed page count/height here — react-pdf automatically flows
          content that overflows one page onto additional pages on its own,
          as long as nothing below sets wrap={false}. The `fixed` footer
          repeats identically on every page that gets created this way. */}
      <Page size="LETTER" style={styles.page} wrap>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.meta}>{formattedDate} · Written by {ownerLabel}</Text>

        {paragraphs.length > 0 ? (
          paragraphs.map((p, i) => (
            <Text key={i} style={styles.paragraph}>{p}</Text>
          ))
        ) : (
          <Text style={styles.paragraph}>(No content yet.)</Text>
        )}

        {sounds.length > 0 && (
          <View wrap={false}>
            <Text style={styles.soundHeading}>Attached sounds</Text>
            {sounds.map((m) => (
              <Text key={m.id} style={styles.soundLabel}>
                ♪ {m.label ?? "Untitled sound"}{m.keyword ? ` — attached to "${m.keyword}"` : ""}
              </Text>
            ))}
          </View>
        )}

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            totalPages > 1 ? `${title} · page ${pageNumber} of ${totalPages}` : null
          }
        />
      </Page>
    </Document>
  );
}

export default function ExportPdfButton() {
  const currentEntryId = useViewStore((s) => s.currentEntryId); // for UI enable/disable only
  const getCurrentEntryId = useViewStore((s) => s.getCurrentEntryId); // ground truth at click time
  const entries = useEntries((s) => s.entries);
  const seatNames = useAccountStore((s) => s.seatNames);
  const entry = entries.find((e) => e.id === currentEntryId);
  const [includeSoundLabels, setIncludeSoundLabels] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutside);
    return () => document.removeEventListener("mousedown", closeOnOutside);
  }, [open]);

  const handleExport = async () => {
    const id = getCurrentEntryId() ?? currentEntryId;
    const targetEntry = entries.find((e) => e.id === id);
    if (!targetEntry) return;

    setExporting(true);
    setOpen(false);
    try {
      const blob = await pdf(
        <EntryPdfDocument
          entry={targetEntry}
          includeSoundLabels={includeSoundLabels}
          seatNames={seatNames}
        />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${targetEntry.tag || toDateKey(targetEntry.date) || "entry"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF exported.");
    } catch {
      toast.error("Failed to export PDF.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={!entry || exporting}
        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#f5e9d6] ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <DownloadIcon className="h-3.5 w-3.5" />
        <span>{exporting ? "Exporting…" : "Export"}</span>
      </button>

      <AnimatePresence>
        {open && entry && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl bg-[#f7f1e3] p-2 text-xs text-[#3d2f1f] shadow-2xl ring-1 ring-[#3d2f1f]/15"
          >
            <button
              type="button"
              onClick={handleExport}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left font-medium transition-colors hover:bg-[#3d2f1f]/10"
            >
              <span>Download PDF</span>
            </button>
            <Link
              href={`/print/${entry.id}`}
              onClick={() => setOpen(false)}
              className="block w-full rounded-lg px-2.5 py-2 font-medium transition-colors hover:bg-[#3d2f1f]/10"
            >
              Print View
            </Link>
            <label className="mt-1 flex cursor-pointer items-center justify-between border-t border-[#3d2f1f]/10 px-2.5 pt-2 pb-1 text-[11px] text-[#6b523d]">
              <span>Include sound labels</span>
              <input
                type="checkbox"
                checked={includeSoundLabels}
                onChange={(e) => setIncludeSoundLabels(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#5b3a4f]"
              />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}