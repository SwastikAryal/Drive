import { useCallback, useEffect, useRef, useState } from "react";

const categoryOptions = [
    "General",
    "Documents",
    "Images",
    "Videos",
    "Audio",
    "Other",
];

const visibilityOptions = [
    {
        value: "private",
        label: "Private",
        description: "Only you and administrators can access it.",
    },
    {
        value: "public",
        label: "Public",
        description: "Accessible through the file's public link.",
    },
];

const tierOptions = [
    {
        value: "Hot",
        label: "Hot",
        description: "For frequently accessed files.",
    },
    {
        value: "Cool",
        label: "Cool",
        description: "For less frequently accessed files.",
    },
    {
        value: "Cold",
        label: "Cold",
        description: "For rarely accessed files.",
    },
    {
        value: "Archive",
        label: "Archive",
        description: "For long-term storage.",
    },
];

function getFileExtension(fileName = "") {
    const parts = fileName.split(".");
    return parts.length > 1 ? parts.pop().toUpperCase() : "FILE";
}

function formatBytes(bytes = 0) {
    if (!bytes) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB", "TB"];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function FileIcon({ fileName }) {
    const extension = getFileExtension(fileName);

    let type = "file";

    if (["JPG", "JPEG", "PNG", "GIF", "WEBP", "SVG"].includes(extension)) {
        type = "image";
    } else if (
        ["MP4", "MOV", "AVI", "MKV", "WEBM"].includes(extension)
    ) {
        type = "video";
    } else if (
        ["MP3", "WAV", "FLAC", "AAC", "M4A"].includes(extension)
    ) {
        type = "audio";
    } else if (extension === "PDF") {
        type = "pdf";
    }

    return (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
            {type === "image" && (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-5 w-5"
                >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m3 16 5-5 4 4 2.5-2.5L21 18" />
                </svg>
            )}

            {type === "video" && (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-5 w-5"
                >
                    <rect x="3" y="5" width="13" height="14" rx="2" />
                    <path d="m16 10 5-3v10l-5-3z" />
                </svg>
            )}

            {type === "audio" && (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-5 w-5"
                >
                    <path d="M9 18V5l10-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="16" cy="16" r="3" />
                </svg>
            )}

            {type === "pdf" && (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-5 w-5"
                >
                    <path d="M6 3h8l4 4v14H6z" />
                    <path d="M14 3v5h5" />
                    <path d="M8 16h8" />
                    <path d="M8 12h5" />
                </svg>
            )}

            {type === "file" && (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-5 w-5"
                >
                    <path d="M6 3h8l4 4v14H6z" />
                    <path d="M14 3v5h5" />
                    <path d="M9 13h6" />
                    <path d="M9 17h6" />
                </svg>
            )}
        </div>
    );
}

function CustomSelect({
    label,
    value,
    options,
    onChange,
    getLabel = (option) => option,
    getValue = (option) => option,
    getDescription,
}) {
    const [open, setOpen] = useState(false);
    const [menuPosition, setMenuPosition] = useState({
        top: 0,
        left: 0,
        width: 0,
        openUpward: false,
    });

    const containerRef = useRef(null);
    const buttonRef = useRef(null);

    const updateMenuPosition = useCallback(() => {
        if (!buttonRef.current) return;

        const rect = buttonRef.current.getBoundingClientRect();

        const viewportPadding = 12;
        const estimatedMenuHeight = Math.min(
            options.length * 58 + 12,
            280
        );

        const spaceBelow =
            window.innerHeight - rect.bottom - viewportPadding;

        const spaceAbove =
            rect.top - viewportPadding;

        const shouldOpenUpward =
            spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;

        const availableSpace = shouldOpenUpward
            ? spaceAbove
            : spaceBelow;

        setMenuPosition({
            top: shouldOpenUpward
                ? Math.max(
                    viewportPadding,
                    rect.top - Math.min(estimatedMenuHeight, availableSpace)
                )
                : rect.bottom + 8,
            left: rect.left,
            width: rect.width,
            openUpward: shouldOpenUpward,
        });
    }, [options.length]);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        const handleViewportChange = () => {
            if (open) {
                updateMenuPosition();
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        window.addEventListener("resize", handleViewportChange);
        window.addEventListener("scroll", handleViewportChange, true);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);

            window.removeEventListener("resize", handleViewportChange);
            window.removeEventListener("scroll", handleViewportChange, true);
        };
    }, [open, updateMenuPosition]);

    const handleToggle = () => {
        if (!open) {
            updateMenuPosition();
        }

        setOpen((current) => !current);
    };

    const selectedOption =
        options.find((option) => getValue(option) === value) || options[0];

    return (
        <div ref={containerRef} className="relative">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {label}
            </label>

            <button
                ref={buttonRef}
                type="button"
                onClick={handleToggle}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-left transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/70 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-700 dark:hover:bg-blue-950/40"
            >
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {getLabel(selectedOption)}
                    </p>

                    {getDescription && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {getDescription(selectedOption)}
                        </p>
                    )}
                </div>

                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={`ml-3 h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""
                        }`}
                >

                </svg>
            </button>

            {open && (
                <div
                    className="fixed z-[1000] rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
                    style={{
                        top: menuPosition.top,
                        left: menuPosition.left,
                        width: menuPosition.width,
                        maxHeight: 280,
                    }}
                >
                    <div className="max-h-[260px] overflow-y-auto">
                        {options.map((option) => {
                            const optionValue = getValue(option);
                            const selected = optionValue === value;

                            return (
                                <button
                                    key={optionValue}
                                    type="button"
                                    onClick={() => {
                                        onChange(optionValue);
                                        setOpen(false);
                                    }}
                                    className={`flex w-full items-start justify-between rounded-lg px-3 py-2 text-left transition ${selected
                                        ? "bg-blue-50 dark:bg-blue-950/60"
                                        : "text-slate-800 hover:bg-blue-50 hover:text-blue-800 dark:text-slate-200 dark:hover:bg-blue-950/50 dark:hover:text-blue-100"
                                        }`}
                                >
                                    <div className="min-w-0">
                                        <p
                                            className={`text-sm font-medium ${selected
                                                ? "text-blue-700 dark:text-blue-300"
                                                : "text-slate-800 dark:text-slate-200"
                                                }`}
                                        >
                                            {getLabel(option)}
                                        </p>

                                        {getDescription && (
                                            <p className="mt-0.5 text-[11px] leading-4 text-slate-500 dark:text-slate-400">
                                                {getDescription(option)}
                                            </p>
                                        )}
                                    </div>

                                    {selected && (
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400"
                                        >
                                            <path d="m5 12 4 4L19 6" />
                                        </svg>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

function EditFileModal({
    file,
    fileName,
    setFileName,
    description,
    setDescription,
    category,
    setCategory,
    visibility,
    setVisibility,
    tier,
    setTier,
    onSave,
    onClose,
    onPreview,
    saving,
}) {
    useEffect(() => {
        if (!file) return;

        const handleEscape = (event) => {
            if (event.key === "Escape" && !saving) {
                onClose();
            }
        };

        document.addEventListener("keydown", handleEscape);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", handleEscape);
            document.body.style.overflow = previousOverflow;
        };
    }, [file, onClose, saving]);

    if (!file) return null;

    const extension =
        file.type === "folder"
            ? "FOLDER"
            : getFileExtension(file.name);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !saving) {
                    onClose();
                }
            }}
        >
            <div className="w-full max-w-2xl overflow-visible rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <FileIcon fileName={file.name} />

                        <div className="min-w-0">
                            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                File details
                            </p>

                            <h2
                                className="truncate text-base font-semibold text-slate-900 dark:text-slate-100"
                                title={file.name}
                            >
                                {file.name}
                            </h2>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label="Close"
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

                {/* Content */}
                <div className="p-5 sm:p-6">
                    {/* File summary */}
                    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {formatBytes(file.size)}
                        </span>

                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>

                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {extension}
                        </span>

                        {file.lastModified && (
                            <>
                                <span className="text-slate-300 dark:text-slate-600">
                                    •
                                </span>

                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {new Date(
                                        file.lastModified
                                    ).toLocaleDateString()}
                                </span>
                            </>
                        )}

                        {file.type !== "folder" && (
                            <button
                                type="button"
                                onClick={() => onPreview(file)}
                                className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-400"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    className="h-4 w-4"
                                >
                                    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
                                    <circle cx="12" cy="12" r="2.5" />
                                </svg>
                                Preview
                            </button>
                        )}
                    </div>

                    <div className="space-y-4">
                        {/* Item name */}
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Item name
                            </label>

                            <input
                                type="text"
                                value={fileName}
                                onChange={(event) =>
                                    setFileName(event.target.value)
                                }
                                disabled={saving}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:bg-slate-800 dark:focus:text-slate-100 caret-slate-900 dark:caret-slate-100 selection:bg-blue-500/30"
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Description
                                </label>

                                <span className="text-[11px] text-slate-400">
                                    {description.length}/250
                                </span>
                            </div>

                            <textarea
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                maxLength={250}
                                rows={3}
                                disabled={saving}
                                placeholder="Add a short description..."
                                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:bg-slate-800 dark:focus:text-slate-100 caret-slate-900 dark:caret-slate-100 selection:bg-blue-500/30"
                            />
                        </div>

                        {/* Selects */}
                        <div className="grid gap-4 sm:grid-cols-3">
                            <CustomSelect
                                label="Category"
                                value={category}
                                options={categoryOptions}
                                onChange={setCategory}
                            />

                            <CustomSelect
                                label="Visibility"
                                value={visibility}
                                options={visibilityOptions}
                                onChange={setVisibility}
                                getLabel={(option) => option.label}
                                getValue={(option) => option.value}
                                getDescription={(option) =>
                                    option.description
                                }
                            />

                            <CustomSelect
                                label="Storage tier"
                                value={tier}
                                options={tierOptions}
                                onChange={setTier}
                                getLabel={(option) => option.label}
                                getValue={(option) => option.value}
                                getDescription={(option) =>
                                    option.description
                                }
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={onSave}
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                        {saving && (
                            <svg
                                className="h-4 w-4 animate-spin"
                                viewBox="0 0 24 24"
                                fill="none"
                            >
                                <circle
                                    cx="12"
                                    cy="12"
                                    r="9"
                                    className="opacity-30"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                />
                                <path
                                    d="M21 12a9 9 0 0 0-9-9"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                />
                            </svg>
                        )}

                        {saving ? "Saving..." : "Save changes"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default EditFileModal;