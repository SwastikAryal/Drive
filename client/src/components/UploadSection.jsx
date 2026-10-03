import { useEffect, useRef, useState } from "react";

function formatBytes(bytes = 0) {
    if (bytes === 0) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB"];
    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

const categoryOptions = [
    { value: "General", label: "General" },
    { value: "Documents", label: "Documents" },
    { value: "Images", label: "Images" },
    { value: "Videos", label: "Videos" },
    { value: "Audio", label: "Audio" },
    { value: "Other", label: "Other" },
];

const visibilityOptions = [
    {
        value: "private",
        label: "Private",
        description: "Only you can access this file",
    },
    {
        value: "public",
        label: "Public",
        description: "Available through a public link",
    },
];

const tierOptions = [
    {
        value: "Hot",
        label: "Hot",
        description: "Frequently accessed files",
    },
    {
        value: "Cool",
        label: "Cool",
        description: "Occasionally accessed files",
    },
    {
        value: "Cold",
        label: "Cold",
        description: "Rarely accessed files",
    },
    {
        value: "Archive",
        label: "Archive",
        description: "Long-term storage",
    },
];

function CustomDropdown({
    label,
    value,
    onChange,
    options,
    disabled = false,
}) {
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    const selectedOption =
        options.find((option) => option.value === value) || options[0];

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <div ref={dropdownRef} className="relative">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {label}
            </label>

            <button
                type="button"
                disabled={disabled}
                onClick={() => setOpen((previous) => !previous)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm outline-none transition ${open
                        ? "border-blue-500 bg-white ring-2 ring-blue-100 dark:bg-slate-800 dark:ring-blue-950"
                        : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:hover:bg-slate-800"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
            >
                <div className="min-w-0">
                    <p className="font-medium text-slate-800 dark:text-slate-100">
                        {selectedOption.label}
                    </p>

                    {selectedOption.description && (
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {selectedOption.description}
                        </p>
                    )}
                </div>

                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""
                        }`}
                >
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </button>

            {open && !disabled && (
                <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/30">
                    {options.map((option) => {
                        const selected = option.value === value;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                    onChange(option.value);
                                    setOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition ${selected
                                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                                    }`}
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                        {option.label}
                                    </p>

                                    {option.description && (
                                        <p
                                            className={`mt-0.5 text-xs ${selected
                                                    ? "text-blue-600/70 dark:text-blue-300/70"
                                                    : "text-slate-500 dark:text-slate-400"
                                                }`}
                                        >
                                            {option.description}
                                        </p>
                                    )}
                                </div>

                                {selected && (
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        className="h-4 w-4 shrink-0"
                                    >
                                        <path d="m5 12 4 4L19 6" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function UploadSection({
    selectedFile,
    setSelectedFile,
    description,
    setDescription,
    category,
    setCategory,
    visibility,
    setVisibility,
    tier,
    setTier,
    onUpload,
    uploading,
    uploadProgress,
}) {
    const [dragActive, setDragActive] = useState(false);

    const fileInputRef = useRef(null);

    const handleFileChange = (event) => {
        const file = event.target.files?.[0];

        if (file) {
            setSelectedFile(file);
        }
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        setDragActive(true);
    };

    const handleDragLeave = (event) => {
        event.preventDefault();
        setDragActive(false);
    };

    const handleDrop = (event) => {
        event.preventDefault();
        setDragActive(false);

        const file = event.dataTransfer.files?.[0];

        if (file) {
            setSelectedFile(file);
        }
    };

    const removeFile = () => {
        setSelectedFile(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    return (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            {/* Header */}
            <div className="mb-5 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-5 w-5"
                    >
                        <path d="M12 16V4" />
                        <path d="m7 9 5-5 5 5" />
                        <path d="M5 20h14" />
                    </svg>
                </div>

                <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Upload a file
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Upload and configure a file before storing it in Azure.
                    </p>
                </div>
            </div>

            {/* Drop area */}
            <label
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`group block rounded-2xl border border-dashed p-6 text-center transition sm:p-8 ${uploading
                        ? "cursor-not-allowed opacity-70"
                        : "cursor-pointer"
                    } ${dragActive
                        ? "border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/30"
                        : selectedFile
                            ? "border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20"
                            : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-blue-600 dark:hover:bg-blue-950/20"
                    }`}
            >
                <input
                    ref={fileInputRef}
                    id="fileInput"
                    type="file"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={uploading}
                />

                {!selectedFile ? (
                    <>
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200 transition group-hover:text-blue-600 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700 dark:group-hover:text-blue-400">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                className="h-6 w-6"
                            >
                                <path d="M12 16V4" />
                                <path d="m7 9 5-5 5 5" />
                                <path d="M5 20h14" />
                            </svg>
                        </div>

                        <p className="mt-4 text-sm font-medium text-slate-800 dark:text-slate-200">
                            {dragActive ? (
                                <span className="text-blue-600 dark:text-blue-400">
                                    Drop your file here
                                </span>
                            ) : (
                                <>
                                    Drag and drop a file or{" "}
                                    <span className="text-blue-600 dark:text-blue-400">
                                        browse
                                    </span>
                                </>
                            )}
                        </p>

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Select one file from your computer
                        </p>
                    </>
                ) : (
                    <div className="mx-auto flex max-w-xl items-center gap-3 text-left">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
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

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {selectedFile.name}
                            </p>

                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                <span>{formatBytes(selectedFile.size)}</span>

                                {selectedFile.type && (
                                    <>
                                        <span>•</span>
                                        <span className="truncate">
                                            {selectedFile.type}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>

                        {!uploading && (
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    removeFile();
                                }}
                                className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                title="Remove selected file"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    className="h-5 w-5"
                                >
                                    <path d="M6 6l12 12" />
                                    <path d="M18 6 6 18" />
                                </svg>
                            </button>
                        )}
                    </div>
                )}
            </label>

            {/* Settings */}
            <div className="mt-5">
                <div className="mb-4">
                    <label
                        htmlFor="file-description"
                        className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                        Description
                        <span className="ml-1 font-normal text-slate-400">
                            optional
                        </span>
                    </label>

                    <textarea
                        id="file-description"
                        value={description}
                        onChange={(event) =>
                            setDescription(event.target.value)
                        }
                        placeholder="Add a short description about this file..."
                        rows={3}
                        maxLength={250}
                        disabled={uploading}
                        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-800 dark:focus:ring-blue-950"
                    />

                    <div className="mt-1.5 text-right text-xs text-slate-400 dark:text-slate-500">
                        {description.length}/250
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <CustomDropdown
                        label="Category"
                        value={category}
                        onChange={setCategory}
                        options={categoryOptions}
                        disabled={uploading}
                    />

                    <CustomDropdown
                        label="Visibility"
                        value={visibility}
                        onChange={setVisibility}
                        options={visibilityOptions}
                        disabled={uploading}
                    />

                    <CustomDropdown
                        label="Storage tier"
                        value={tier}
                        onChange={setTier}
                        options={tierOptions}
                        disabled={uploading}
                    />
                </div>
            </div>

            {/* Upload progress */}
            {uploading && (
                <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900 dark:bg-blue-950/30">
                    <div className="mb-2 flex items-center justify-between gap-4">
                        <div>
                            <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
                                Uploading to Azure
                            </p>

                            <p className="mt-0.5 text-xs text-blue-700/80 dark:text-blue-300/70">
                                Keep this page open until the upload finishes.
                            </p>
                        </div>

                        <span className="shrink-0 text-sm font-semibold text-blue-700 dark:text-blue-300">
                            {uploadProgress}%
                        </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-blue-100 dark:bg-blue-950">
                        <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
                            style={{
                                width: `${Math.min(uploadProgress, 100)}%`,
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Footer */}
            <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedFile
                        ? "Your file is ready to upload."
                        : "Select a file to enable uploading."}
                </p>

                <button
                    type="button"
                    onClick={onUpload}
                    disabled={!selectedFile || uploading}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-900 sm:min-w-40"
                >
                    {uploading ? (
                        <>
                            <svg
                                className="h-4 w-4 animate-spin"
                                viewBox="0 0 24 24"
                                fill="none"
                            >
                                <circle
                                    cx="12"
                                    cy="12"
                                    r="9"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    className="opacity-25"
                                />

                                <path
                                    d="M21 12a9 9 0 0 0-9-9"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                />
                            </svg>

                            Uploading {uploadProgress}%
                        </>
                    ) : (
                        <>
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="h-4 w-4"
                            >
                                <path d="M12 16V4" />
                                <path d="m7 9 5-5 5 5" />
                                <path d="M5 20h14" />
                            </svg>

                            Upload file
                        </>
                    )}
                </button>
            </div>
        </section>
    );
}

export default UploadSection;