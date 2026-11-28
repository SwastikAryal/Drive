import { useEffect, useState } from "react";
import ConfirmModal from "./ConfirmModal";

const API_URL = import.meta.env.VITE_API_URL;

function formatBytes(bytes = 0) {
  if (!bytes) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function FolderModal({
  folder,
  onClose,
  onMessage,
  onPreview,
  onRefresh,
  isPreviewing = false,
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!folder) return;

    const controller = new AbortController();

    const loadFolder = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");
        const response = await fetch(`${API_URL}/api/folders/${folder.id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Could not open folder.");
        }

        setDetails(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Could not open folder.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadFolder();

    return () => controller.abort();
  }, [folder]);

  useEffect(() => {
    if (!folder || isPreviewing) return;

    const previousOverflow = document.body.style.overflow;

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onClose();
    };

    document.addEventListener("keydown", handleEscape, true);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [folder, onClose, isPreviewing]);

  if (!folder) return null;

  const downloadChild = async (item) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/api/folders/${folder.id}/items/${item.id}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Download failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = item.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      onMessage?.(err.message || "Download failed.", "error");
    }
  };

  const previewChild = (item) => {
    onPreview?.({
      ...item,
      previewEndpoint:
        `${API_URL}/api/folders/${folder.id}/items/${item.id}/preview`,
      downloadEndpoint:
        `${API_URL}/api/folders/${folder.id}/items/${item.id}/download`,
    });
  };

  const deleteChild = async () => {
    if (!pendingDelete) return;

    try {
      setDeleting(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/api/folders/${folder.id}/items/${pendingDelete.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not delete file.");
      }

      setDetails((current) => {
        if (!current) return current;

        return {
          ...current,
          itemCount: Math.max(0, Number(current.itemCount || 0) - 1),
          size: Math.max(
            0,
            Number(current.size || 0) -
              Number(pendingDelete.size || 0)
          ),
          items: (current.items || []).filter(
            (item) => item.id !== pendingDelete.id
          ),
        };
      });
      setPendingDelete(null);
      onMessage?.(data.message || "Folder file deleted.", "success");

      try {
        await onRefresh?.();
      } catch (refreshError) {
        console.error(
          "Could not refresh files after deletion:",
          refreshError
        );
        onMessage?.(
          "File was deleted, but the file list could not be refreshed.",
          "error"
        );
      }
    } catch (err) {
      onMessage?.(err.message || "Could not delete file.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const canManage =
    localStorage.getItem("role") === "admin" ||
    String(details?.ownerId ?? folder.ownerId) ===
      String(localStorage.getItem("userId"));

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Folder
            </p>
            <h2 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
              {folder.name}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {details?.itemCount ?? folder.itemCount ?? 0} files • {formatBytes(details?.size ?? folder.size)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close folder"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading folder contents...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}

          {!loading && !error && details?.items?.length === 0 && (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              This folder is empty.
            </div>
          )}

          {!loading && !error && details?.items?.length > 0 && (
            <div className="space-y-2">
              {details.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100" title={item.relativePath}>
                      {item.relativePath || item.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatBytes(item.size)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => previewChild(item)}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadChild(item)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Download
                    </button>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <ConfirmModal
        open={pendingDelete !== null}
        title="Delete file"
        message={`Are you sure you want to permanently delete "${pendingDelete?.relativePath || pendingDelete?.name}" from this folder?`}
        onConfirm={deleteChild}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
        loading={deleting}
      />
    </div>
  );
}

export default FolderModal;