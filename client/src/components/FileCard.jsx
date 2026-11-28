function getFileExtension(fileName = "") {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts.pop().toUpperCase() : "FILE";
}

function getFileIcon(fileName = "", type = "file") {
  if (type === "folder") return "folder";

  const extension = getFileExtension(fileName);

  if (["JPG", "JPEG", "PNG", "GIF", "WEBP", "SVG"].includes(extension)) return "image";
  if (["MP4", "MOV", "AVI", "MKV", "WEBM"].includes(extension)) return "video";
  if (["MP3", "WAV", "FLAC", "AAC", "M4A"].includes(extension)) return "audio";
  if (["PDF"].includes(extension)) return "pdf";
  if (["DOC", "DOCX", "TXT", "RTF"].includes(extension)) return "document";
  if (["XLS", "XLSX", "CSV"].includes(extension)) return "spreadsheet";
  if (["PPT", "PPTX", "PPS", "PPSX", "KEY"].includes(extension)) return "presentation";
  if (["ZIP", "RAR", "7Z", "TAR", "GZ"].includes(extension)) return "archive";

  return "file";
}

function FileIcon({ fileName, type }) {
  const fileType = getFileIcon(fileName, type);
  const iconClass = "h-6 w-6";

  if (fileType === "folder") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
        <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H10l2 2h6.5A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-10Z" />
      </svg>
    );
  }

  if (fileType === "image") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m3 16 5-5 4 4 2.5-2.5L21 18" />
      </svg>
    );
  }

  if (fileType === "video") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
        <rect x="3" y="5" width="13" height="14" rx="2" />
        <path d="m16 10 5-3v10l-5-3z" />
      </svg>
    );
  }

  if (fileType === "audio") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
        <path d="M9 18V5l10-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="16" cy="16" r="3" />
      </svg>
    );
  }

  if (fileType === "presentation") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M12 17v4M8 21h8M7 9h10M7 12h6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </svg>
  );
}

function ActionButton({ onClick, title, children, variant = "default" }) {
  const variants = {
    default:
      "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white",
    primary:
      "border-blue-600 bg-blue-600 text-white hover:border-blue-700 hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-600 dark:hover:bg-blue-500",
    danger:
      "border-red-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${variants[variant]}`}
    >
      {children}
    </button>
  );
}

function FileCard({
  file,
  onDownload,
  onPreview,
  onShare,
  onEdit,
  onDelete,
  onOpenFolder,
}) {
  const isFolder = file.type === "folder";
  const extension = isFolder ? "FOLDER" : getFileExtension(file.name);
  const currentUserId = localStorage.getItem("userId");
  const currentRole = localStorage.getItem("role");
  const canManage =
    currentRole === "admin" ||
    String(file.ownerId) === String(currentUserId);

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isFolder ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" : "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"}`}>
            <FileIcon fileName={file.name} type={file.type} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100" title={file.name}>
                {file.name}
              </p>
              <span className="hidden shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 sm:inline-flex dark:bg-slate-800 dark:text-slate-400">
                {extension}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{file.sizeFormatted}</span>
              {isFolder && (
                <>
                  <span>•</span>
                  <span>{file.itemCount || 0} {file.itemCount === 1 ? "file" : "files"}</span>
                </>
              )}
              {file.lastModified && (
                <>
                  <span>•</span>
                  <span>{new Date(file.lastModified).toLocaleDateString()}</span>
                </>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                {file.metadata?.category || "General"}
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${file.visibility === "public" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                {file.visibility === "public" ? "Public" : "Private"}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                {file.tier || "Hot"}
              </span>
              {file.visibility === "public" && file.owner && (
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
                  Shared by {file.owner}
                </span>
              )}
            </div>

            {file.metadata?.description && (
              <p className="mt-2 max-w-2xl truncate text-xs text-slate-500 dark:text-slate-400" title={file.metadata.description}>
                {file.metadata.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 lg:border-0 lg:pt-0">
          {isFolder && (
            <ActionButton onClick={() => onOpenFolder?.(file)} title="Open folder">
              <span>Open</span>
            </ActionButton>
          )}

          {!isFolder && (
            <ActionButton onClick={() => onPreview?.(file)} title="Preview file">
              <span>Preview</span>
            </ActionButton>
          )}

          <ActionButton
            onClick={() => onDownload(file.id, isFolder ? `${file.name}.zip` : file.name)}
            title={isFolder ? "Download folder as ZIP" : "Download file"}
            variant="primary"
          >
            <span>{isFolder ? "Download ZIP" : "Download"}</span>
          </ActionButton>

          {canManage && (
            <>
              <ActionButton onClick={() => onShare(file.id)} title="Create temporary share link">
                <span>Share</span>
              </ActionButton>

              <ActionButton onClick={() => onEdit(file)} title="View and edit details">
                <span>Details</span>
              </ActionButton>

              <ActionButton onClick={() => onDelete(file.id, file.name, file.type || "file")} title={`Delete ${isFolder ? "folder" : "file"}`} variant="danger">
                <span>Delete</span>
              </ActionButton>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default FileCard;