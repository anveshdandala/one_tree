"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, Check, Circle, FileText } from "lucide-react";

function findNode(branches, nodeId) {
  for (const branch of branches) {
    const node = (branch.nodes || []).find((candidate) => candidate.id === nodeId);
    if (node) {
      return { branch, node };
    }
  }
  return null;
}

export default function NotesPage({ params }) {
  const { nodeId } = use(params);
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedType, setUploadedType] = useState(null);
  const [uploadedText, setUploadedText] = useState("");
  const [uploadError, setUploadError] = useState("");

  async function uploadFile() {
    const fileInput = document.createElement("input");

    fileInput.type = "file";
    fileInput.accept = ".pdf,application/pdf";
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;

      setUploadError("");
      setUploadedFile(file);
      setUploadedType(file.type || file.name.split(".").pop());

      const formData = new FormData();
      formData.append("file", file, file.name);

      try {
        const response = await fetch(`/api/branches/nodes/${nodeId}/upload`, {
            method: "POST",
            body: formData,
        });
        const responseBody = await response.json();
        console.log("File upload response:", {
          status: response.status,
          ok: response.ok,
          fileId: responseBody.file?.id,
          fileStatus: responseBody.file?.status,
        });
        if (!response.ok) {
          throw new Error(`Upload failed with HTTP ${response.status}`);
        }
      } catch (error) {
        console.error("Failed to upload file", error);
        setUploadError("Could not upload file.");
      }
    };
    fileInput.click();
  }


  async function saveChanges(){
    if (!result) return;

    try {
      const response = await fetch(`/api/branches/nodes/${nodeId}/save`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isCompleted: result.node.isCompleted,
          text: uploadedText,
        }),
      });

      if (!response.ok) {
        throw new Error(`Request failed with HTTP ${response.status}`);
      }

      const savedBranches = JSON.parse(
        window.localStorage.getItem("onetree-branches") || "[]",
      );
      const updatedBranches = savedBranches.map((branch) => ({
        ...branch,
        nodes: (branch.nodes || []).map((node) =>
          node.id === nodeId ? { ...node, isCompleted: result.node.isCompleted } : node,
        ),
      }));
      window.localStorage.setItem("onetree-branches", JSON.stringify(updatedBranches));
    } catch (error) {
      console.error("Could not save changes", error);
    }
  }

  useEffect(() => {
    const loadSavedNote = window.setTimeout(() => {
      const savedBranches = window.localStorage.getItem("onetree-branches");

      if (!savedBranches) {
        setIsLoading(false);
        return;
      }

      try {
        const branches = JSON.parse(savedBranches);
        const found = findNode(Array.isArray(branches) ? branches : [], nodeId);
        setResult(found);
        if (found) {
          setUploadedText(found.node.notes || found.node.markdownContent || "");
        }
      } catch (error) {
        console.error("Could not load saved notes data", error);
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
    }, 0);

    return () => window.clearTimeout(loadSavedNote);
  }, [nodeId]);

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

      const savedBranches = JSON.parse(
        window.localStorage.getItem("onetree-branches") || "[]",
      );
      const updatedBranches = savedBranches.map((branch) => ({
        ...branch,
        nodes: (branch.nodes || []).map((node) =>
          node.id === nodeId ? { ...node, isCompleted: nextCompleted } : node,
        ),
      }));
      window.localStorage.setItem("onetree-branches", JSON.stringify(updatedBranches));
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
    return <main className="min-h-screen bg-canvas-bg p-8 text-canvas-muted">Loading note...</main>;
  }

  if (!result) {
    return (
      <main className="min-h-screen bg-canvas-bg p-8 text-canvas-text">
        <Link href="/home" className="inline-flex items-center gap-2 text-sm text-canvas-muted hover:text-canvas-text">
          <ArrowLeft className="h-4 w-4" /> Back to roadmap
        </Link>
        <div className="mx-auto mt-20 max-w-xl border border-canvas-border bg-canvas-card p-8">
          <h1 className="text-xl font-bold">Note not found</h1>
          <p className="mt-2 text-sm text-canvas-muted">
            This node is not available in the current roadmap data.
          </p>
        </div>
      </main>
    );
  }

  const { branch, node } = result;
  const substeps = node.substeps || [];

  return (
    <main className="min-h-screen bg-canvas-bg px-4 py-8 text-canvas-text sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/home" className="inline-flex items-center gap-2 text-sm text-canvas-muted hover:text-canvas-text">
          <ArrowLeft className="h-4 w-4" /> Back to roadmap
        </Link>

        <article className="mt-8 border border-canvas-border bg-canvas-card">
          <header className="border-b border-canvas-border bg-canvas-secondary p-6 sm:p-8">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-canvas-muted">
              {branch.title}
            </p>
            <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">{node.title}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-canvas-muted">
                  {node.description || node.shortDescription || "No description provided."}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleCompletion}
                disabled={isToggling}
                className="inline-flex shrink-0 items-center justify-center gap-2 border border-canvas-border-strong px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:border-canvas-text disabled:cursor-wait disabled:opacity-50"
              >
                {node.isCompleted ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                {node.isCompleted ? "Completed" : "Mark complete"}
              </button>
            </div>
          </header>

          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_18rem]">
            <button
              id="uploadFileButton"
              type="button"
              onClick={uploadFile}
              className="mb-4 inline-flex items-center gap-2 border border-canvas-border px-3 py-2 text-sm font-bold uppercase tracking-widest hover:border-canvas-text"
            >
                upload file
            </button>
            {uploadedFile && (
              <p className="mb-2 text-xs text-canvas-muted">
                {uploadedFile.name} ({uploadedType})
              </p>
            )}
            {uploadError && (
              <p className="mb-2 text-xs text-red-600">{uploadError}</p>
            )}
            <button
              type="button"
              onClick={saveChanges}
              className="inline-flex items-center gap-2 border border-canvas-border px-3 py-2 text-sm font-bold uppercase tracking-widest hover:border-canvas-text"
            >
                save changes
            </button>
            <section>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-canvas-muted" />
                <h2 className="text-xs font-bold uppercase tracking-widest">Notes</h2>
              </div>
              <textarea
                value={uploadedText}
                onChange={(event) => setUploadedText(event.target.value)}
                className="mt-4 whitespace-pre-wrap text-sm leading-7 text-canvas-muted"
                placeholder="Add your notes here..."
              />
            </section>

            <aside className="border border-canvas-border bg-canvas-secondary p-4">
              <h2 className="text-xs font-bold uppercase tracking-widest">Substeps</h2>
              <div className="mt-4 space-y-3">
                {substeps.length ? substeps.map((substep) => (
                  <div key={substep.id} className="flex items-start gap-2 text-sm text-canvas-muted">
                    {substep.completed ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-canvas-text" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-canvas-dim" />}
                    <span className={substep.completed ? "line-through opacity-70" : ""}>{substep.text}</span>
                  </div>
                )) : <p className="text-sm text-canvas-muted">No substeps yet.</p>}
              </div>
            </aside>
          </div>
        </article>
      </div>
    </main>
  );
}