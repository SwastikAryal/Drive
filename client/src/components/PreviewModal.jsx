import { useEffect, useState } from "react";

const getTypeFromFileName = (fileName = "") => {
    const extension = fileName
        .split(".")
        .pop()
        .toLowerCase();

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

        mp3: "audio/mpeg",
        wav: "audio/wav",
        ogg: "audio/ogg",

        mp4: "video/mp4",
        webm: "video/webm",
        mov: "video/quicktime",
    };

    return types[extension] || "";
};

function PreviewModal({ file, onClose }) {
    const [previewUrl, setPreviewUrl] = useState(null);
    const [textContent, setTextContent] = useState("");
    const [previewType, setPreviewType] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!file) return;

        let objectUrl = null;

        const loadPreview = async () => {
            try {
                setLoading(true);
                setError("");
                setTextContent("");

                const token = localStorage.getItem("token");

                const response = await fetch(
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

                const contentType =
                    response.headers.get("content-type") ||
                    file.contentType ||
                    getTypeFromFileName(file.name);

                setPreviewType(contentType);

                if (
                    contentType.startsWith("text/") ||
                    contentType.includes("json") ||
                    contentType.includes("javascript")
                ) {
                    const text = await blob.text();
                    setTextContent(text);
                } else {
                    objectUrl = URL.createObjectURL(blob);
                    setPreviewUrl(objectUrl);
                }
            } catch (error) {
                console.error("Preview error:", error);
                setError(error.message || "Unable to preview this file");
            } finally {
                setLoading(false);
            }
        };

        loadPreview();

        return () => {
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [file]);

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
        contentType.includes("javascript");

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
            <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                {/* Header */}
                <div className="flex items-center justify-between border-b px-6 py-4">
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-semibold text-gray-900">
                            {file.name}
                        </h2>

                        <p className="text-sm text-gray-500">
                            {contentType || "Unknown file type"}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="ml-4 rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    >
                        ✕
                    </button>
                </div>

                {/* Preview */}
                <div className="flex flex-1 items-center justify-center overflow-auto bg-gray-50 p-6">
                    {loading && (
                        <div className="text-sm text-gray-500">
                            Loading preview...
                        </div>
                    )}

                    {!loading && error && (
                        <div className="text-center">
                            <p className="mb-3 text-gray-600">
                                Preview unavailable
                            </p>

                            <p className="text-sm text-red-500">
                                {error}
                            </p>
                        </div>
                    )}

                    {!loading && !error && isImage && previewUrl && (
                        <img
                            src={previewUrl}
                            alt={file.name}
                            className="max-h-full max-w-full rounded-lg object-contain shadow-sm"
                        />
                    )}

                    {!loading && !error && isPdf && previewUrl && (
                        <iframe
                            src={previewUrl}
                            title={file.name}
                            className="h-full w-full rounded-lg border bg-white"
                        />
                    )}

                    {!loading && !error && isAudio && previewUrl && (
                        <audio
                            controls
                            src={previewUrl}
                            className="w-full max-w-xl"
                        />
                    )}

                    {!loading && !error && isVideo && previewUrl && (
                        <video
                            controls
                            src={previewUrl}
                            className="max-h-full max-w-full rounded-lg"
                        />
                    )}

                    {!loading && !error && isText && (
                        <pre className="h-full w-full overflow-auto rounded-lg bg-white p-5 text-sm leading-6 text-gray-800 shadow-sm">
                            {textContent}
                        </pre>
                    )}

                    {!loading &&
                        !error &&
                        !isImage &&
                        !isPdf &&
                        !isAudio &&
                        !isVideo &&
                        !isText && (
                            <div className="text-center">
                                <p className="mb-2 text-gray-700">
                                    Preview unavailable
                                </p>

                                <p className="text-sm text-gray-500">
                                    This file type cannot be previewed in the browser.
                                </p>
                            </div>
                        )}
                </div>
            </div>
        </div>
    );
}

export default PreviewModal;