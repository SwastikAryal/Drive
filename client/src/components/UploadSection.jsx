import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleChevronDown, UploadCloud, Folder, FilePlus2 } from "lucide-react";

function formatBytes(bytes = 0) {
    if (bytes === 0) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB", "TB"];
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
        description: "Only you can access this item",
    },
    {
        value: "public",
        label: "Public",
        description: "Visible in the public workspace",
    },
];

const tierOptions = [
    { value: "Hot", label: "Hot", description: "Frequently accessed" },
    { value: "Cool", label: "Cool", description: "Occasionally accessed" },
    { value: "Cold", label: "Cold", description: "Rarely accessed" },
    { value: "Archive", label: "Archive", description: "Long-term storage" },
];

function CustomDropdown({ label, value, onChange, options, disabled = false }) {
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
                    ? "border-blue-500 bg-slate-50 ring-2 ring-blue-100 dark:bg-slate-800 dark:ring-blue-950"
                    : "border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-500 dark:hover:bg-slate-700 dark:hover:text-white"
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
                <ChevronDown
                    size={18}
                    strokeWidth={2}
                    className={`text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                />
            </button>

            {open && !disabled && (
                <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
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
                                className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${selected
                                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
                                    }`}
                            >
                                <div>
                                    <p className="text-sm font-medium">{option.label}</p>
                                    {option.description && (
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                            {option.description}
                                        </p>
                                    )}
                                </div>
                                {selected && <span>✓</span>}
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
    uploadMode,
    setUploadMode,
    selectedFolder,
    setSelectedFolder,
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
    const [browseMenuOpen, setBrowseMenuOpen] = useState(false);
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    const browseMenuRef = useRef(null);

    useEffect(() => {
        if (!browseMenuOpen) return undefined;
        const handleOutside = (event) => {
            if (browseMenuRef.current && !browseMenuRef.current.contains(event.target)) {
                setBrowseMenuOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === "Escape") setBrowseMenuOpen(false);
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [browseMenuOpen]);

    const currentSize =
        uploadMode === "folder"
            ? selectedFolder?.totalSize || 0
            : selectedFile?.size || 0;

    const hasSelection =
        uploadMode === "folder" ? Boolean(selectedFolder) : Boolean(selectedFile);


    const handleFileChange = (event) => {
        const files = Array.from(event.target.files || []);
        if (!files.length) return;
        if (files.length > 1) {
            setSelectedFile(null);
            setUploadMode("folder");
            setSelectedFolder({
                name: "Selected files",
                files,
                relativePaths: files.map((item) => item.name),
                totalSize: files.reduce((total, item) => total + Number(item.size || 0), 0),
                isFileBatch: true,
            });
        } else {
            setSelectedFolder(null);
            setUploadMode("file");
            setSelectedFile(files[0]);
        }
    };

    const handleFolderChange = (event) => {
        const files = Array.from(event.target.files || []);
        if (!files.length) return;

        const relativePaths = files.map(
            (file) => file.webkitRelativePath || file.name
        );

        const firstPath = relativePaths[0] || "Folder";
        const folderName = firstPath.includes("/")
            ? firstPath.split("/")[0]
            : "Folder";

        setSelectedFile(null);
        setUploadMode("folder");
        setSelectedFolder({
            name: folderName,
            files,
            relativePaths,
            totalSize: files.reduce((total, file) => total + Number(file.size || 0), 0),
        });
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

        const files = Array.from(event.dataTransfer.files || []);
        if (files.length > 1) {
            setSelectedFile(null);
            setUploadMode("folder");
            setSelectedFolder({ name: "Dropped files", files, relativePaths: files.map((item) => item.name), totalSize: files.reduce((total, item) => total + Number(item.size || 0), 0), isFileBatch: true });
        } else if (files[0]) {
            setSelectedFolder(null);
            setUploadMode("file");
            setSelectedFile(files[0]);
        }
    };

    const clearSelection = () => {
        setSelectedFile(null);
        setSelectedFolder(null);
        setUploadMode("file");
        if (fileInputRef.current) fileInputRef.current.value = "";
        if (folderInputRef.current) folderInputRef.current.value = "";
    };

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="mb-4">
                <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Upload to cloud
                    </h2>

                </div>

            </div>

            {!selectedFolder ? (
                <label
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`group block rounded-xl border border-dashed p-4 text-center transition sm:p-5 ${uploading ? "cursor-not-allowed opacity-70" : "cursor-pointer"
                        } ${dragActive
                            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                            : selectedFile
                                ? "border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20"
                                : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-blue-600 dark:hover:bg-blue-950/20"
                        }`}
                >
                    <input
                        ref={fileInputRef}
                        id="fileInput"
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(event) => { const files = Array.from(event.target.files || []); if (files.length > 1) { setSelectedFile(null); setUploadMode("folder"); setSelectedFolder({ name: "Selected files", files, relativePaths: files.map((file) => file.name), totalSize: files.reduce((total, file) => total + Number(file.size || 0), 0), isFileBatch: true }); } else if (files[0]) { setSelectedFolder(null); setUploadMode("file"); setSelectedFile(files[0]); } }}
                        disabled={uploading}
                    />
                    <input ref={folderInputRef} id="folderInput" type="file" className="hidden" webkitdirectory="" directory="" onChange={handleFolderChange} disabled={uploading} />

                    {!selectedFile ? (
                        <>
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-blue-400 dark:ring-slate-700"><UploadCloud size={24} /></div>
                            <p className="mt-4 text-sm font-medium text-slate-800 dark:text-slate-200">
                                {dragActive ? "Drop your file here" : "Drag files here or choose from your computer"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Files or folders
                            </p>
                            <div ref={browseMenuRef} className="relative mt-3 inline-block" onClick={(event) => { event.preventDefault(); event.stopPropagation(); }}>
                                <button type="button" disabled={uploading} onClick={() => setBrowseMenuOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-500 dark:hover:bg-slate-700 dark:hover:text-white">
                                    <UploadCloud size={16} /> Browse <CircleChevronDown size={16} strokeWidth={1.7} className={`transition-transform ${browseMenuOpen ? "rotate-180" : ""}`} />
                                </button>
                                {browseMenuOpen && <div className="absolute left-1/2 top-full z-40 mt-2 w-48 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-xl dark:border-slate-700 dark:bg-slate-800">
                                    <button type="button" onClick={() => { setBrowseMenuOpen(false); fileInputRef.current?.click(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"><FilePlus2 size={16} /> Choose files</button>
                                    <button type="button" onClick={() => { setBrowseMenuOpen(false); folderInputRef.current?.click(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"><Folder size={16} /> Choose folder</button>
                                </div>}
                            </div>
                        </>
                    ) : (
                        <SelectionSummary
                            icon="file"
                            name={selectedFile.name}
                            detail={selectedFile.type || "File"}
                            size={selectedFile.size}
                            onRemove={clearSelection}
                            uploading={uploading}
                        />
                    )}
                </label>
            ) : (
                <label className={`group block rounded-xl border border-dashed p-4 text-center transition sm:p-5 ${uploading ? "cursor-not-allowed opacity-70" : "cursor-pointer"} ${selectedFolder ? "border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20" : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-blue-600 dark:hover:bg-blue-950/20"}`}>
                    <input
                        ref={folderInputRef}
                        id="folderInput"
                        type="file"
                        multiple
                        webkitdirectory=""
                        className="hidden"
                        onChange={handleFolderChange}
                        disabled={uploading}
                    />

                    {!selectedFolder ? (
                        <>
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl text-amber-500 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                                📁
                            </div>
                            <p className="mt-4 text-sm font-medium text-slate-800 dark:text-slate-200">
                                Choose a folder
                            </p>
                            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500 dark:text-slate-400">
                                The folder appears as one item in My Files. Its internal paths are preserved in Azure and whole-folder downloads are returned as ZIP files.
                            </p>
                        </>
                    ) : (
                        <SelectionSummary
                            icon="folder"
                            name={selectedFolder.name}
                            detail={`${selectedFolder.files.length} ${selectedFolder.files.length === 1 ? "file" : "files"}`}
                            size={selectedFolder.totalSize}
                            onRemove={clearSelection}
                            uploading={uploading}
                        />
                    )}
                </label>
            )}

            {selectedFolder && (
                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
                    <label htmlFor="upload-folder-name" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Folder name</label>
                    <input id="upload-folder-name" value={selectedFolder.name || ""} onChange={(event) => setSelectedFolder((current) => ({ ...current, name: event.target.value }))} placeholder="Enter a name for this folder" maxLength={100} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500" />
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">These selected files will be uploaded together as one folder.</p>
                </div>
            )}

            <div className="mt-5">
                <label htmlFor="file-description" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Description <span className="font-normal text-slate-400">optional</span>
                </label>
                <textarea
                    id="file-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Add a short description..."
                    rows={2}
                    maxLength={250}
                    disabled={uploading}
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 caret-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 selection:bg-blue-500/25 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:caret-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-800 dark:focus:text-slate-100 dark:focus:ring-blue-950 dark:selection:bg-blue-500/40"
                />
                <div className="mt-1 text-right text-[11px] text-slate-400">{description.length}/250</div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
                <CustomDropdown label="Category" value={category} onChange={setCategory} options={categoryOptions} disabled={uploading} />
                <CustomDropdown label="Visibility" value={visibility} onChange={setVisibility} options={visibilityOptions} disabled={uploading} />
                <CustomDropdown label="Storage tier" value={tier} onChange={setTier} options={tierOptions} disabled={uploading} />
            </div>

            {uploading && (
                <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-900 dark:bg-blue-950/20">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-blue-700 dark:text-blue-300">
                        <span>Uploading {uploadMode}...</span>
                        <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-blue-100 dark:bg-blue-950">
                        <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${uploadProgress}%` }} />
                    </div>
                </div>
            )}

            <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {hasSelection ? `${formatBytes(currentSize)} selected` : "No files selected"}
                </p>

                <button
                    type="button"
                    onClick={onUpload}
                    disabled={uploading || !hasSelection}
                    className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400"
                >
                    {uploading ? "Uploading..." : `Upload ${selectedFolder ? "Folder" : "File"}`}
                </button>
            </div>
        </section>
    );
}

function SelectionSummary({ icon, name, detail, size, onRemove, uploading }) {
    return (
        <div className="mx-auto flex max-w-xl items-center gap-3 text-left">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${icon === "folder" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300" : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"}`}>
                {icon === "folder" ? "📁" : "▱"}
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</p>
                <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{formatBytes(size)}</span>
                    <span>•</span>
                    <span>{detail}</span>
                </div>
            </div>
            {!uploading && (
                <button
                    type="button"
                    onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        onRemove();
                    }}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    title="Remove selection"
                >
                    ×
                </button>
            )}
        </div>
    );
}

export default UploadSection;