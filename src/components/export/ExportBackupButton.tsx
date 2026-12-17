"use client";

import { useState } from "react";
import { toast } from "@/store/useToastStore";
import { DownloadIcon } from "@/components/ui/Icons";

export default function ExportBackupButton() {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const response = await fetch("/api/export");
      if (!response.ok) {
        throw new Error("Failed to generate backup.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chitthiya-backup-${new Date().toISOString().split("T")[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Journal backup downloaded.");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to download journal backup.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d2f1f] px-4 py-1.5 text-xs font-medium text-[#f0e6d2] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      <DownloadIcon className="h-3.5 w-3.5" />
      {isExporting ? "Preparing backup…" : "Export Journal Backup"}
    </button>
  );
}
