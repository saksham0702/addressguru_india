"use client";

import React, { useState } from "react";
import { AlertTriangle, X } from "lucide-react";

const REJECT_REASONS = [
  "Listing Information is not correct",
  "Photos are inappropriate or poor quality",
  "Title is incorrect or misleading",
  "Contact details are invalid",
  "Listing category is incorrect",
  "Duplicate listing detected",
  "Others",
];

/* ─── Exact AE RejectReasonModal Port ─── */
export function AdminRejectModal({
  isOpen,
  onClose,
  title,
  onConfirm,
  onNextNotify,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  onConfirm?: (combinedReason: string) => void;
  onNextNotify?: (combinedReason: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState("");

  if (!isOpen) return null;

  const toggle = (r: string) => {
    setSelected((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
    );
  };

  const buildCombinedReason = () => {
    const reasonsText =
      selected.length > 0 ? selected.join("; ") : "Policy / quality check failed";
    return note.trim() ? `${reasonsText} — Note: ${note.trim()}` : reasonsText;
  };

  const handleConfirm = () => {
    const full = buildCombinedReason();
    if (onNextNotify) {
      onNextNotify(full);
    } else if (onConfirm) {
      onConfirm(full);
    }
    setSelected([]);
    setNote("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-red-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Reject Listing</h3>
              <p className="text-xs text-gray-500 truncate max-w-[300px]">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <p className="text-xs font-bold text-gray-700 mb-2">
              Select rejection reason(s):
            </p>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {REJECT_REASONS.map((r) => {
                const checked = selected.includes(r);
                return (
                  <label
                    key={r}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                      checked
                        ? "bg-red-50 border-red-300 text-red-900 font-semibold"
                        : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(r)}
                      className="accent-red-600 w-3.5 h-3.5"
                    />
                    <span>{r}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Optional Admin Note (Visible to Partner)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain what the user should correct before resubmitting..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            {onNextNotify ? "Next: Review & Notify →" : "Confirm Rejection"}
          </button>
        </div>
      </div>
    </div>
  );
}
