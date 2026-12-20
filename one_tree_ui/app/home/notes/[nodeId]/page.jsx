"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  FileText,
  Loader2,
  Save,
  Upload,
} from "lucide-react";

const FILE_STATUS_STYLES = {
  PENDING: {
    label: "Unprocessed",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-500",
  },
  PROCESSING: {
    label: "Processing",
    className: "border-sky-500/40 bg-sky-500/10 text-sky-500",
  },
  PROCESSED: {
    label: "Processed",
    className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-500",
  },
  FAILED: {
    label: "Failed",
    className: "border-red-500/40 bg-red-500/10 text-red-500",
  },
};

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "PDF";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function syncLocalStorageNode(nodeId, updatedFields) {
  try {
    const raw = window.localStorage.getItem("onetree-branches");
    if (!raw) return;
    const savedBranches = JSON.parse(raw);
    if (!Array.isArray(savedBranches)) return;
    const updatedBranches = savedBranches.map((branch) => ({
      ...branch,
      nodes: (branch.nodes || []).map((node) =>
        node.id === nodeId ? { ...node, ...updatedFields } : node,
      ),
    }));
    window.localStorage.setItem(
      "onetree-branches",
      JSON.stringify(updatedBranches),
    );
  } catch (error) {
    console.warn("Could not sync localStorage branch cache:", error);
  }
}

export default function NotesPage({ params }) {
  const { nodeId } = use(params);
  // result: contains node and branch info
  const [result, setResult] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isToggling, setIsToggling] = useState(false);

  const [noteContent, setNoteContent] = useState("");
  const [nodeSummary, setNodeSummary] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const [files, setFiles] = useState([]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // initially fetches the node and its files from the backend and sets the state
  useEffect(() => {
    let cancelled = false;

    async function fetchNode() {
      setIsLoading(true);
      setLoadError("");

      try {
        const response = await fetch(`/api/branches/nodes/${nodeId}`, {
          cache: "no-store",
        });

        if (response.status === 404) {
          if (!cancelled) {
            setResult(null);
          }
          return;
        }

        if (!response.ok) {
          throw new Error(`Request failed with HTTP ${response.status}`);
        }

        const data = await response.json();
        if (cancelled) return;

        setResult({ branch: data.branch, node: data.node });
        setNoteContent(data.node?.content ?? "");
        setNodeSummary(data.node?.summary ?? "");

        const loadedFiles = Array.isArray(data.node?.files)
          ? data.node.files
          : [];

        setFiles(loadedFiles);
        setActiveFileIndex(0);
      } catch (error) {
        console.error("Failed to load node from backend:", error);
        if (!cancelled) {
          setLoadError("Could not load this node.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchNode();

    return () => {
      cancelled = true;
    };
  }, [nodeId]);

  const hasPendingFiles = files.some(
    (file) => file.status === "PENDING" || file.status === "PROCESSING",
  );

  // if has pending files, poll the backend for file status updates every 3 seconds
  useEffect(() => {
    if (!hasPendingFiles) return;

    let cancelled = false;
    const intervalId = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/branches/nodes/${nodeId}`, {
          cache: "no-store",
        });
        if (!response.ok || cancelled) return;
        const data = await response.json();
        if (cancelled || !data.node) return;

        const nextFiles = Array.isArray(data.node.files)
          ? data.node.files
          : [];
        setFiles(nextFiles);
        setNodeSummary(data.node.summary ?? "");
        setResult((current) =>
          current
            ? {
                ...current,
                node: {
                  ...current.node,
                  files: nextFiles,
                  summary: data.node.summary ?? current.node.summary,
                },
              }
            : current,
        );
      } catch (error) {
        console.warn("Failed to refresh node file statuses:", error);
      }
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [hasPendingFiles, nodeId]);

  function uploadFile() {
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".pdf,application/pdf";
    fileInput.multiple = true;

    fileInput.onchange = async () => {
      const selectedFiles = Array.from(fileInput.files || []);
      if (selectedFiles.length === 0) return;

      setUploadError("");
      setIsUploading(true);

      try {
        for (const selectedFile of selectedFiles) {
          const formData = new FormData();
          formData.append("file", selectedFile, selectedFile.name);

          const response = await fetch(`/api/branches/nodes/${nodeId}/upload`, {
            method: "POST",
            body: formData,
          });

          const responseBody = await response.json().catch(() => ({}));
          if (!response.ok || !responseBody.file) {
            throw new Error(
              responseBody.error ||
              `Upload failed with HTTP ${response.status}`,
            );
          }

          setFiles((current) => [responseBody.file, ...current]);
          setActiveFileIndex(0);
        }
      } catch (error) {
        console.error("Failed to upload file", error);
        setUploadError(
          error instanceof Error ? error.message : "Could not upload file.",
        );
      } finally {
        setIsUploading(false);
      }
    };

    fileInput.click();
  }

  async function saveChanges() {
    if (!result || isSaving) return;

    setIsSaving(true);
    setSaveMessage("");
    setSaveError("");

    try {
      const response = await fetch(`/api/branches/nodes/${nodeId}/save`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: noteContent,
          isCompleted: result.node.isCompleted,
        }),
      });

      const savedData = await response.json().catch(() => ({}));
      if (!response.ok || !savedData.node) {
        throw new Error(
          savedData.error || `Request failed with HTTP ${response.status}`,
        );
      }

      setResult({ branch: savedData.branch, node: savedData.node });
      setNoteContent(savedData.node.content ?? "");
      setNodeSummary(savedData.node.summary ?? "");
      if (Array.isArray(savedData.node.files)) {
        setFiles(savedData.node.files);
      }
      setSaveMessage("Saved");

      syncLocalStorageNode(nodeId, {
        content: savedData.node.content,
        isCompleted: savedData.node.isCompleted,
      });
    } catch (error) {
      console.error("Could not save changes", error);
      setSaveError(
        error instanceof Error ? error.message : "Could not save changes.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleCompletion() {
    if (!result || isToggling) return;

    const nextCompleted = !result.node.isCompleted;
    setResult((current) => ({
      ...current,
      node: { ...current.node, isCompleted: nextCompleted },
    }));
    setIsToggling(true);

    try {
      const response = await fetch(`/api/branches/nodes/${nodeId}/toggle`, {
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error(`Request failed with HTTP ${response.status}`);
      }

      syncLocalStorageNode(nodeId, { isCompleted: nextCompleted });
    } catch (error) {
      console.error("Could not update note completion", error);
      setResult((current) => ({
        ...current,
        node: { ...current.node, isCompleted: !nextCompleted },
      }));
    } finally {
      setIsToggling(false);
    }
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-canvas-bg p-8 text-canvas-muted">
        Loading note...
      </main>
    );
  }

  if (loadError || !result) {
    return (
      <main className="min-h-screen bg-canvas-bg p-8 text-canvas-text">
        <Link
          href="/home"
          className="inline-flex items-center gap-2 text-sm text-canvas-muted hover:text-canvas-text"
        >
          <ArrowLeft className="h-4 w-4" /> Back to roadmap
        </Link>
        <div className="mx-auto mt-20 max-w-xl border border-canvas-border bg-canvas-card p-8">
          <h1 className="text-xl font-bold">
            {loadError ? "Unable to load node" : "Note not found"}
          </h1>
          <p className="mt-2 text-sm text-canvas-muted">
            {loadError ||
              "This node is not available in the current roadmap data."}
          </p>
        </div>
      </main>
    );
  }

  const { branch, node } = result;
  const substeps = node.substeps || [];
  const safeIndex =
    files.length > 0 ? Math.min(activeFileIndex, files.length - 1) : 0;
  const activeFile = files[safeIndex] || null;
  const activeStatus = activeFile
    ? FILE_STATUS_STYLES[activeFile.status] || FILE_STATUS_STYLES.PENDING
    : null;

  return (
    <main className="min-h-screen bg-canvas-bg px-4 py-8 text-canvas-text sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/home"
          className="inline-flex items-center gap-2 text-sm text-canvas-muted hover:text-canvas-text"
        >
          <ArrowLeft className="h-4 w-4" /> Back to roadmap
        </Link>

        <article className="mt-8 border border-canvas-border bg-canvas-card">
          <header className="border-b border-canvas-border bg-canvas-secondary p-6 sm:p-8">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-canvas-muted">
              {branch?.title || "Branch"}
            </p>
            <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">
                  {node.title}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-canvas-muted">
                  {node.description ||
                    node.shortDescription ||
                    "No description provided."}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleCompletion}
                disabled={isToggling}
                className="inline-flex shrink-0 items-center justify-center gap-2 border border-canvas-border-strong px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:border-canvas-text disabled:cursor-wait disabled:opacity-50"
              >
                {node.isCompleted ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Circle className="h-4 w-4" />
                )}
                {node.isCompleted ? "Completed" : "Mark complete"}
              </button>
            </div>
          </header>

          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_18rem]">
            <div className="space-y-8 min-w-0">
              {/* Files Carousel */}
              <section className="border border-canvas-border bg-canvas-secondary p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-widest">
                      Files
                    </h2>
                    <span className="border border-canvas-border bg-canvas-card px-2 py-0.5 font-mono text-[10px] text-canvas-muted">
                      {files.length}
                    </span>
                  </div>

                  <button
                    id="uploadFileButton"
                    type="button"
                    onClick={uploadFile}
                    disabled={isUploading}
                    className="inline-flex items-center gap-2 border border-canvas-border-strong bg-canvas-card px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest hover:border-canvas-text disabled:cursor-wait disabled:opacity-50 cursor-pointer"
                  >
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {isUploading ? "Uploading..." : "Upload PDF"}
                  </button>
                </div>

                {uploadError && (
                  <p className="mt-3 text-xs text-red-500">{uploadError}</p>
                )}

                {files.length === 0 ? (
                  <p className="mt-4 text-xs text-canvas-muted">
                    No files uploaded yet. Upload PDFs to queue them for
                    background processing.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous file"
                        disabled={files.length <= 1}
                        onClick={() =>
                          setActiveFileIndex((idx) =>
                            idx === 0 ? files.length - 1 : idx - 1,
                          )
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center border border-canvas-border bg-canvas-card text-canvas-muted hover:border-canvas-text hover:text-canvas-text disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      {activeFile && (
                        <div className="flex-1 min-w-0 border border-canvas-border bg-canvas-card p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-canvas-text">
                                {activeFile.filename}
                              </p>
                              <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-canvas-muted">
                                {formatFileSize(activeFile.sizeBytes)}
                                {activeFile.status === "PROCESSED" &&
                                  typeof activeFile.chunkCount === "number"
                                  ? ` • ${activeFile.chunkCount} chunks`
                                  : ""}
                              </p>
                            </div>

                            <span
                              className={`inline-flex shrink-0 items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${activeStatus.className}`}
                            >
                              {activeFile.status === "PROCESSING" && (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              )}
                              {activeStatus.label}
                            </span>
                          </div>

                          {activeFile.cloudUrl && (
                            <div className="mt-3 flex items-center justify-between border-t border-canvas-border pt-2">
                              <span className="font-mono text-[10px] text-canvas-muted">
                                File {safeIndex + 1} of {files.length}
                              </span>
                              <a
                                href={activeFile.cloudUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-canvas-muted hover:text-canvas-text"
                              >
                                Open <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        aria-label="Next file"
                        disabled={files.length <= 1}
                        onClick={() =>
                          setActiveFileIndex((idx) =>
                            idx === files.length - 1 ? 0 : idx + 1,
                          )
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center border border-canvas-border bg-canvas-card text-canvas-muted hover:border-canvas-text hover:text-canvas-text disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    {files.length > 1 && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {files.map((file, idx) => (
                          <button
                            key={file.id}
                            type="button"
                            aria-label={`Select ${file.filename}`}
                            onClick={() => setActiveFileIndex(idx)}
                            className={`h-2 transition-all cursor-pointer ${idx === safeIndex
                              ? "w-5 bg-canvas-text"
                              : "w-2 bg-canvas-border-strong hover:bg-canvas-muted"
                              }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Notes Editor */}
              <section>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-canvas-muted" />
                    <h2 className="text-xs font-bold uppercase tracking-widest">
                      Notes
                    </h2>
                  </div>

                  <div className="flex items-center gap-3">
                    {saveMessage && (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-500">
                        {saveMessage}
                      </span>
                    )}
                    {saveError && (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-red-500">
                        {saveError}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={saveChanges}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 border border-canvas-inverse-bg bg-canvas-inverse-bg px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-canvas-inverse-text hover:opacity-90 disabled:cursor-wait disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      {isSaving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>

                <textarea
                  value={noteContent}
                  onChange={(event) => {
                    setNoteContent(event.target.value);
                    if (saveMessage) setSaveMessage("");
                  }}
                  rows={12}
                  className="mt-4 w-full border border-canvas-border bg-canvas-secondary p-4 text-sm leading-7 text-canvas-text placeholder-canvas-dim focus:border-canvas-border-strong focus:outline-none"
                  placeholder="Write your notes here..."
                />
              </section>
            </div>
            <div className="space-y-4 ">
              <aside className="border border-canvas-border bg-canvas-secondary p-4 self-start">
                <h2 className="text-xs font-bold uppercase tracking-widest">
                  Substeps
                </h2>
                <div className="mt-4 space-y-3">
                  {substeps.length ? (
                    substeps.map((substep) => (
                      <div
                        key={substep.id}
                        className="flex items-start gap-2 text-sm text-canvas-muted"
                      >
                        {substep.completed ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-canvas-text" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-canvas-dim" />
                        )}
                        <span
                          className={
                            substep.completed ? "line-through opacity-70" : ""
                          }
                        >
                          {substep.text}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-canvas-muted">No substeps yet.</p>
                  )}
                </div>
              </aside>
              <div className="border border-canvas-border bg-canvas-secondary p-4 self-start">
                <h2 className="text-xs font-bold uppercase tracking-widest">
                  Overview
                </h2>
                {!nodeSummary ? (
                  <p className="mt-3 text-sm text-canvas-muted">No overview yet.</p>
                ) : (
                  <p className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap break-words text-sm text-canvas-muted">
                    {nodeSummary}
                  </p>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
