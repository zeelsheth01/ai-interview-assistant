import { useState, useRef } from "react";
import { Icon } from "@iconify/react";

function getFileKey(file: File): string {
  return `${file.name}__${file.size}__${file.lastModified}`;
}

interface UploadDropzoneProps {
  onFiles: (files: File[]) => void;
  selectedFiles: File[];
}

export default function UploadDropzone({ onFiles, selectedFiles }: UploadDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const appendValidFiles = (incoming: FileList | File[]) => {
    setErrorMsg(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const existingKeys = new Set(selectedFiles.map(getFileKey));
    const added: File[] = [];
    const skippedReasons: string[] = [];

    for (const file of list) {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        skippedReasons.push(`${file.name}: only PDF documents are supported`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        skippedReasons.push(`${file.name}: exceeds 10MB limit`);
        continue;
      }
      const key = getFileKey(file);
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        added.push(file);
      }
    }

    if (skippedReasons.length > 0) {
      setErrorMsg(skippedReasons[0]);
    }

    if (added.length > 0) {
      onFiles([...selectedFiles, ...added]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      appendValidFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      appendValidFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleRemoveOne = (e: React.MouseEvent, targetKey: string) => {
    e.stopPropagation();
    setErrorMsg(null);
    onFiles(selectedFiles.filter((f) => getFileKey(f) !== targetKey));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setErrorMsg(null);
    onFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="w-full space-y-3">
      {/* Drop Target */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative p-8 sm:p-10 rounded border-2 border-dashed transition-all cursor-pointer text-center ${
          isDragActive
            ? "border-primary bg-primary-light/50"
            : selectedFiles.length > 0
            ? "border-primary/40 bg-surface"
            : "border-border hover:border-border-strong bg-surface hover:bg-surface-subtle"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        {selectedFiles.length > 0 ? (
          /* Selected Files View (1 or Multiple Resumes) */
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="flex items-center gap-2 text-primary">
              <div className="w-10 h-10 rounded bg-primary-light flex items-center justify-center border border-primary-border">
                <Icon icon="solar:document-text-bold-duotone" className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="font-sans text-sm font-bold text-ink-primary">
                  {selectedFiles.length === 1
                    ? "1 Resume Attached"
                    : `${selectedFiles.length} Resumes Attached`}
                </p>
                <p className="font-mono text-[11px] text-primary flex items-center gap-1">
                  <Icon icon="solar:check-circle-bold-duotone" className="w-3.5 h-3.5" />
                  <span>
                    {selectedFiles.length === 1
                      ? "Ready for ATS & Question Synthesis (add more PDFs anytime)"
                      : "AI will scan and generate questions across all uploaded resumes"}
                  </span>
                </p>
              </div>
            </div>

            {/* File list cards */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left"
            >
              {selectedFiles.map((file, idx) => {
                const key = getFileKey(file);
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-border bg-surface-subtle"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary-light text-primary border border-primary-border shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-sans font-semibold text-xs text-ink-primary truncate">
                          {file.name}
                        </p>
                        <p className="font-mono text-[10px] text-ink-muted tabular-nums">
                          {formatFileSize(file.size)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleRemoveOne(e, key)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border bg-surface text-[11px] font-semibold text-error hover:bg-error-light hover:border-error/25 transition-colors shrink-0"
                      title={`Remove ${file.name}`}
                    >
                      <Icon icon="solar:close-circle-bold-duotone" className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Remove</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-primary-border bg-primary-light text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
              >
                <Icon icon="solar:add-circle-bold-duotone" className="w-3.5 h-3.5" />
                <span>Add More Resumes</span>
              </button>

              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface text-xs font-semibold text-error hover:bg-error-light hover:border-error/20 transition-colors"
              >
                <Icon icon="solar:close-circle-bold-duotone" className="w-3.5 h-3.5" />
                <span>{selectedFiles.length > 1 ? "Remove All" : "Remove File"}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Empty / Prompt View */
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded bg-surface-subtle text-ink-secondary flex items-center justify-center border border-border">
              <Icon icon="solar:cloud-upload-bold-duotone" className="w-6 h-6 text-primary" />
            </div>

            <div className="space-y-1">
              <p className="font-sans text-sm font-semibold text-ink-primary">
                Drag and drop one or multiple PDF resumes here, or{" "}
                <span className="text-primary underline underline-offset-2">browse files</span>
              </p>
              <p className="font-mono text-xs text-ink-secondary">
                Supports single or multiple PDF resumes up to 10MB each &bull; Hybrid OCR + AI scan across all files
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Inline Validation Alert */}
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded bg-error-light border border-error/20 text-xs text-error font-medium">
          <Icon icon="solar:danger-triangle-bold-duotone" className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
