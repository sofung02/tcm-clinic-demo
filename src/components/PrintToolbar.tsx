"use client";

import { Printer } from "lucide-react";

interface PrintToolbarProps {
  paperSize: "a5" | "a4";
  onPaperSizeChange: (size: "a5" | "a4") => void;
  extraControls?: React.ReactNode;
}

export default function PrintToolbar({
  paperSize,
  onPaperSizeChange,
  extraControls,
}: PrintToolbarProps) {
  return (
    <div className="no-print sticky top-0 z-20 bg-[#FFFDF9] border-b border-[#E4DDD0] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-[#CFC6B5] p-0.5 bg-[#F7F4EE] text-xs">
          <button
            type="button"
            onClick={() => onPaperSizeChange("a5")}
            className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
              paperSize === "a5" ? "bg-[#1F4E43] text-white" : "text-[#53605A]"
            }`}
          >
            A5 處方紙
          </button>
          <button
            type="button"
            onClick={() => onPaperSizeChange("a4")}
            className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
              paperSize === "a4" ? "bg-[#1F4E43] text-white" : "text-[#53605A]"
            }`}
          >
            A4 標準紙
          </button>
        </div>
        {extraControls}
      </div>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-xs font-semibold cursor-pointer"
      >
        <Printer className="w-4 h-4" />
        立即列印 / 另存 PDF
      </button>
    </div>
  );
}
