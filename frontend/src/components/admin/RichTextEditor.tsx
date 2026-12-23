"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code,
  Link2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Heading1,
  Heading2,
  Heading3,
  Undo,
  Redo,
  RemoveFormatting,
  Table,
  Eye,
} from "lucide-react";

/* ─── AE TiptapEditor-Style Rich Text HTML Editor (Zero Extra Packages) ─── */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write formatted content here...",
  minHeight = 280,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [sourceMode, setSourceMode] = useState(false);

  const exec = (cmd: string, arg?: string) => {
    if (typeof document === "undefined") return;
    document.execCommand(cmd, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const insertLink = () => {
    const url = window.prompt("Enter destination URL:", "https://");
    if (url) exec("createLink", url);
  };

  const insertTable = () => {
    const html = `<table border="1" style="border-collapse:collapse;width:100%;margin:8px 0"><thead><tr><th style="padding:6px;background:#f8fafc">Heading 1</th><th style="padding:6px;background:#f8fafc">Heading 2</th></tr></thead><tbody><tr><td style="padding:6px">Cell 1</td><td style="padding:6px">Cell 2</td></tr></tbody></table><p></p>`;
    exec("insertHTML", html);
  };

  return (
    <div className="border-[1.5px] border-slate-200 rounded-xl overflow-hidden bg-white focus-within:border-orange-500 transition-colors">
      {/* Toolbar matching AE TiptapEditor */}
      <div className="flex flex-wrap items-center justify-between gap-1 px-2.5 py-2 bg-slate-50 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-0.5">
          {[
            { icon: Undo, title: "Undo", fn: () => exec("undo") },
            { icon: Redo, title: "Redo", fn: () => exec("redo") },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.title}
                type="button"
                onClick={b.fn}
                title={b.title}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <Icon size={14} />
              </button>
            );
          })}

          <span className="h-4 w-px bg-slate-300 mx-1" />

          {[
            { icon: Heading1, title: "Heading 1", tag: "<h1>" },
            { icon: Heading2, title: "Heading 2", tag: "<h2>" },
            { icon: Heading3, title: "Heading 3", tag: "<h3>" },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.title}
                type="button"
                onClick={() => exec("formatBlock", b.tag)}
                title={b.title}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <Icon size={14} />
              </button>
            );
          })}

          <span className="h-4 w-px bg-slate-300 mx-1" />

          {[
            { icon: Bold, title: "Bold", cmd: "bold" },
            { icon: Italic, title: "Italic", cmd: "italic" },
            { icon: Underline, title: "Underline", cmd: "underline" },
            { icon: Strikethrough, title: "Strike", cmd: "strikeThrough" },
            { icon: List, title: "Bullet List", cmd: "insertUnorderedList" },
            { icon: ListOrdered, title: "Numbered List", cmd: "insertOrderedList" },
            { icon: Quote, title: "Blockquote", cmd: "formatBlock", arg: "<blockquote>" },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.title}
                type="button"
                onClick={() => exec(b.cmd, b.arg)}
                title={b.title}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <Icon size={14} />
              </button>
            );
          })}

          <span className="h-4 w-px bg-slate-300 mx-1" />

          {[
            { icon: AlignLeft, title: "Align Left", cmd: "justifyLeft" },
            { icon: AlignCenter, title: "Align Center", cmd: "justifyCenter" },
            { icon: AlignRight, title: "Align Right", cmd: "justifyRight" },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.title}
                type="button"
                onClick={() => exec(b.cmd)}
                title={b.title}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <Icon size={14} />
              </button>
            );
          })}

          <button
            type="button"
            onClick={insertLink}
            title="Insert Link"
            className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            <Link2 size={14} />
          </button>
          <button
            type="button"
            onClick={insertTable}
            title="Insert Table"
            className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            <Table size={14} />
          </button>
          <button
            type="button"
            onClick={() => exec("removeFormat")}
            title="Clear Formatting"
            className="p-1.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
          >
            <RemoveFormatting size={14} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSourceMode((s) => !s)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold border cursor-pointer ${
            sourceMode
              ? "bg-slate-800 border-slate-800 text-white"
              : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
          }`}
        >
          {sourceMode ? <Eye size={12} /> : <Code size={12} />}
          {sourceMode ? "Visual" : "HTML"}
        </button>
      </div>

      {/* Canvas */}
      {sourceMode ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ minHeight }}
          className="w-full p-3.5 text-xs font-mono text-slate-800 focus:outline-none resize-y"
          placeholder={placeholder}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange((e.currentTarget as HTMLDivElement).innerHTML)}
          dangerouslySetInnerHTML={{ __html: value || "" }}
          style={{ minHeight }}
          data-placeholder={placeholder}
          className="p-4 text-sm text-slate-800 leading-relaxed focus:outline-none prose prose-sm max-w-none overflow-y-auto"
        />
      )}
    </div>
  );
}
