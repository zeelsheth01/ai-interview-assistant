import { useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { LANGUAGE_LABELS, type EditorLanguage } from "../../data/leetcodeProblems";

interface CodeEditorPaneProps {
  kind?: "coding" | "case";
  language: EditorLanguage;
  code: string;
  onLanguageChange: (lang: EditorLanguage) => void;
  onCodeChange: (code: string) => void;
  onResetCode: () => void;
  onRunShortcut: () => void;
  onSubmitShortcut: () => void;
  onVoicePractice?: () => void;
}

export default function CodeEditorPane({
  kind = "coding",
  language,
  code,
  onLanguageChange,
  onCodeChange,
  onResetCode,
  onRunShortcut,
  onSubmitShortcut,
  onVoicePractice,
}: CodeEditorPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<13 | 14 | 15>(14);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  const lines = code.split("\n");

  const syncScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const updateCursorPosition = () => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const splitLines = before.split("\n");
    setCursorPos({
      line: splitLines.length,
      col: splitLines[splitLines.length - 1].length + 1,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) {
        onSubmitShortcut();
      } else {
        onRunShortcut();
      }
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent = language === "python" || language === "java" ? "    " : "  ";
      const updated = code.slice(0, start) + indent + code.slice(end);
      onCodeChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + indent.length;
          updateCursorPosition();
        }
      });
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-surface border border-border rounded-lg overflow-hidden">
      {/* Editor Top Bar */}
      <div className="px-3 py-2 border-b border-border bg-surface-subtle flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Icon icon="solar:code-square-bold-duotone" className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-semibold text-ink-primary">
            {kind === "case" ? "Structured Response" : "Code"}
          </span>
          {kind === "coding" && (
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as EditorLanguage)}
              aria-label="Select programming language"
              className="text-xs font-sans font-medium px-2.5 py-1 rounded bg-surface border border-border text-ink-primary outline-none cursor-pointer hover:border-border-strong"
            >
              {(Object.keys(LANGUAGE_LABELS) as EditorLanguage[]).map((langKey) => (
                <option key={langKey} value={langKey}>
                  {LANGUAGE_LABELS[langKey]}
                </option>
              ))}
            </select>
          )}
          {kind === "case" && onVoicePractice && (
            <button
              type="button"
              onClick={onVoicePractice}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-primary-light text-primary border border-primary-border text-[11px] font-semibold hover:bg-primary hover:text-white transition-colors"
            >
              <Icon icon="solar:microphone-3-bold-duotone" className="w-3 h-3" />
              <span>Voice</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value) as 13 | 14 | 15)}
            aria-label="Editor font size"
            className="text-[11px] px-2 py-1 rounded bg-surface border border-border text-ink-secondary outline-none cursor-pointer"
          >
            <option value={13}>13px</option>
            <option value={14}>14px</option>
            <option value={15}>15px</option>
          </select>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className="p-1.5 rounded border border-transparent hover:border-border hover:bg-surface text-ink-secondary hover:text-ink-primary transition-colors"
          >
            {copied ? <Icon icon="solar:check-circle-bold-duotone" className="w-3.5 h-3.5 text-primary" /> : <Icon icon="solar:copy-bold-duotone" className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onResetCode}
            title="Reset to default code definition"
            className="p-1.5 rounded border border-transparent hover:border-border hover:bg-surface text-ink-secondary hover:text-ink-primary transition-colors"
          >
            <Icon icon="solar:restart-bold-duotone" className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Body with Synced Line Numbers */}
      <div className="flex-1 min-h-0 flex overflow-hidden bg-canvas relative">
        <div
          ref={gutterRef}
          aria-hidden="true"
          style={{ fontSize: `${fontSize}px`, lineHeight: "1.6" }}
          className="w-11 sm:w-12 py-3 pr-2.5 text-right select-none overflow-hidden bg-surface/50 border-r border-border-subtle font-mono text-ink-muted shrink-0"
        >
          {lines.map((_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => {
            onCodeChange(e.target.value);
            updateCursorPosition();
          }}
          onScroll={syncScroll}
          onClick={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="Code editor"
          style={{ fontSize: `${fontSize}px`, lineHeight: "1.6", tabSize: 2 }}
          className={`flex-1 w-full h-full p-3 bg-canvas text-ink-primary resize-none outline-none overflow-auto scrollbar-editorial ${
            kind === "case" ? "font-sans whitespace-pre-wrap" : "font-mono whitespace-pre"
          }`}
        />
      </div>

      {/* Editor Status Footer */}
      <div className="px-3 py-1.5 border-t border-border bg-surface-subtle flex items-center justify-between text-[11px] text-ink-muted shrink-0">
        <span className="hidden sm:inline">
          Ctrl + Enter to Run &bull; Ctrl + Shift + Enter to Submit
        </span>
        <span className="sm:hidden">Tab to indent</span>
        <span className="font-mono tabular-nums">
          Ln {cursorPos.line}, Col {cursorPos.col}
        </span>
      </div>
    </div>
  );
}
