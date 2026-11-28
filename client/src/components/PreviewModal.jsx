import { useEffect, useState } from "react";

const getTypeFromFileName = (fileName = "") => {
    const extension = fileName.split(".").pop().toLowerCase();

    const types = {
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        gif: "image/gif",
        webp: "image/webp",
        svg: "image/svg+xml",

        pdf: "application/pdf",

        txt: "text/plain",
        csv: "text/csv",
        json: "application/json",
        js: "text/javascript",
        jsx: "text/javascript",
        css: "text/css",
        html: "text/html",
        md: "text/markdown",
        xml: "application/xml",

        mp3: "audio/mpeg",
        wav: "audio/wav",
        ogg: "audio/ogg",

        mp4: "video/mp4",
        webm: "video/webm",
        mov: "video/quicktime",
    };

    return types[extension] || "";
};

function getExtension(fileName = "") {
    const parts = fileName.split(".");
    return parts.length > 1 ? parts.pop().toUpperCase() : "FILE";
}

function formatBytes(bytes = 0) {
    if (!bytes) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB", "TB"];
    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function PreviewModal({ file, onClose }) {
    const [previewUrl, setPreviewUrl] = useState(null);
    const [textContent, setTextContent] = useState("");
    const [previewType, setPreviewType] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!file) return;

        let objectUrl = null;
        let cancelled = false;

        const loadPreview = async () => {
            try {
                setLoading(true);
                setError("");
                setTextContent("");
                setPreviewUrl(null);
                setPreviewType("");

                const token = localStorage.getItem("token");

                const response = await fetch(
                    file.previewEndpoint ||
                        `${import.meta.env.VITE_API_URL}/api/files/${file.id}/preview`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (!response.ok) {
                    const data = await response.json().catch(() => null);

                    throw new Error(
                        data?.message || "Unable to preview this file"
                    );
                }

                const blob = await response.blob();

                if (cancelled) return;

                const contentType =
                    response.headers.get("content-type") ||
                    file.contentType ||
                    getTypeFromFileName(file.name);

                setPreviewType(contentType);

                const isText =
                    contentType.startsWith("text/") ||
                    contentType.includes("json") ||
                    contentType.includes("javascript") ||
                    contentType.includes("xml");

                if (isText) {
                    const text = await blob.text();

                    if (!cancelled) {
                        setTextContent(text);
                    }
                } else {
                    objectUrl = URL.createObjectURL(blob);

                    if (!cancelled) {
                        setPreviewUrl(objectUrl);
                    }
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("Preview error:", error);
                    setError(
                        error.message || "Unable to preview this file"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadPreview();

        return () => {
            cancelled = true;

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [file]);

    useEffect(() => {
        if (!file) return;

        const previousOverflow = document.body.style.overflow;

        const handleEscape = (event) => {
            if (event.key !== "Escape") {
                return;
            }

            // Preview is the top-most modal.
            // Prevent the Details modal underneath from
            // receiving the same Escape event.
            event.preventDefault();
            event.stopImmediatePropagation();

            onClose();
        };

        // Capture phase makes Preview handle Escape BEFORE
        // the Details modal's document listener.
        document.addEventListener("keydown", handleEscape, true);

        // Lock background scrolling while Preview is open.
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener(
                "keydown",
                handleEscape,
                true
            );

            // Restore whatever scroll state existed before
            // Preview was opened.
            document.body.style.overflow = previousOverflow;
        };
    }, [file, onClose]);

    if (!file) return null;

    const contentType =
        previewType ||
        file.contentType ||
        getTypeFromFileName(file.name);

    const isImage = contentType.startsWith("image/");
    const isPdf = contentType === "application/pdf";
    const isAudio = contentType.startsWith("audio/");
    const isVideo = contentType.startsWith("video/");
    const isText =
        contentType.startsWith("text/") ||
        contentType.includes("json") ||
        contentType.includes("javascript") ||
        contentType.includes("xml");

    const handleDownload = async () => {
        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                file.downloadEndpoint ||
                    `${import.meta.env.VITE_API_URL}/api/files/${file.id}/download`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Download failed");
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = file.name;
            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Download error:", error);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl">
                {/* Header */}
                <header className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-3 sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-slate-300 sm:flex">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                className="h-5 w-5"
                            >
                                <path d="M6 3h8l4 4v14H6z" />
                                <path d="M14 3v5h5" />
                            </svg>
                        </div>

                        <div className="min-w-0">
                            <h2
                                className="truncate text-sm font-semibold text-white sm:text-base"
                                title={file.name}
                            >
                                {file.name}
                            </h2>

                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                                <span>{getExtension(file.name)}</span>

                                <span>•</span>

                                <span>{formatBytes(file.size)}</span>

                                {contentType && (
                                    <>
                                        <span className="hidden sm:inline">
                                            •
                                        </span>

                                        <span className="hidden truncate sm:inline">
                                            {contentType}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="ml-3 flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={handleDownload}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="h-4 w-4"
                            >
                                <path d="M12 4v11" />
                                <path d="m7 11 5 5 5-5" />
                                <path d="M5 20h14" />
                            </svg>

                            <span className="hidden sm:inline">
                                Download
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            aria-label="Close preview"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="h-5 w-5"
                            >
                                <path d="M6 6l12 12M18 6 6 18" />
                            </svg>
                        </button>
                    </div>
                </header>

                {/* Preview area */}
                <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-slate-900 p-3 sm:p-5">
                    {loading && (
                        <div className="flex flex-col items-center justify-center text-center">
                            <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />

                            <p className="mt-4 text-sm font-medium text-slate-300">
                                Loading preview
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                                Preparing {getExtension(file.name)} file...
                            </p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-950 p-6 text-center shadow-xl">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-950/50 text-red-400">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    className="h-6 w-6"
                                >
                                    <path d="M12 8v4" />
                                    <path d="M12 16h.01" />
                                    <path d="M10.3 3.8 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
                                </svg>
                            </div>

                            <h3 className="mt-4 text-sm font-semibold text-white">
                                Preview unavailable
                            </h3>

                            <p className="mt-2 text-xs leading-5 text-slate-400">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={handleDownload}
                                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                            >
                                Download instead
                            </button>
                        </div>
                    )}

                    {!loading && !error && isImage && previewUrl && (
                        <div className="flex h-full w-full items-center justify-center overflow-auto">
                            <img
                                src={previewUrl}
                                alt={file.name}
                                className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                            />
                        </div>
                    )}

                    {!loading && !error && isPdf && previewUrl && (
                        <iframe
                            src={previewUrl}
                            title={file.name}
                            className="h-full w-full rounded-lg border border-slate-700 bg-white"
                        />
                    )}

                    {!loading && !error && isAudio && previewUrl && (
                        <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-xl">
                            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-600/15 text-blue-400">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    className="h-10 w-10"
                                >
                                    <path d="M9 18V5l10-2v13" />
                                    <circle cx="6" cy="18" r="3" />
                                    <circle cx="16" cy="16" r="3" />
                                </svg>
                            </div>

                            <p className="mt-5 text-center text-sm font-semibold text-white">
                                {file.name}
                            </p>

                            <audio
                                controls
                                src={previewUrl}
                                className="mt-5 w-full"
                            />
                        </div>
                    )}

                    {!loading && !error && isVideo && previewUrl && (
                        <video
                            controls
                            src={previewUrl}
                            className="max-h-full max-w-full rounded-lg shadow-2xl"
                        />
                    )}

                    {!loading && !error && isText && (
                        <div className="h-full w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
                                <span className="text-xs font-medium text-slate-400">
                                    {getExtension(file.name)} • Text preview
                                </span>

                                <span className="text-[10px] text-slate-600">
                                    Read-only
                                </span>
                            </div>

                            <pre className="h-[calc(100%-42px)] overflow-auto p-4 text-left font-mono text-xs leading-6 text-slate-300 sm:text-sm">
                                {textContent}
                            </pre>
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        !isImage &&
                        !isPdf &&
                        !isAudio &&
                        !isVideo &&
                        !isText && (
                            <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-950 p-7 text-center shadow-xl">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.7"
                                        className="h-7 w-7"
                                    >
                                        <path d="M6 3h8l4 4v14H6z" />
                                        <path d="M14 3v5h5" />
                                        <path d="M9 13h6" />
                                        <path d="M9 17h6" />
                                    </svg>
                                </div>

                                <h3 className="mt-4 text-sm font-semibold text-white">
                                    Preview not supported
                                </h3>

                                <p className="mt-2 text-xs leading-5 text-slate-400">
                                    This file type cannot be displayed
                                    directly in the browser.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                                >
                                    Download file
                                </button>
                            </div>
                        )}
                </main>
            </div>
        </div>
    );
}

export default PreviewModal;