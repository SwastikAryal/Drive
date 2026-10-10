import FileCard from "./FileCard";

const formatFileSize = (bytes = 0) => {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
};

function FileList({
  files,
  onDownload,
  onShare,
  onEdit,
  onDelete,
  onPreview,
  onOpenFolder,
}) {
  if (!files || files.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <span className="text-2xl">☁</span>
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
          No files or folders found
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          Upload a file or folder and it will appear here.
        </p>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-3 flex justify-end">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {files.length} {files.length === 1 ? "item" : "items"}
        </span>
      </div>

      <div className="space-y-3">
        {files.map((file) => (
          <FileCard
            key={file.id || file.name}
            file={{ ...file, sizeFormatted: formatFileSize(file.size) }}
            onDownload={onDownload}
            onShare={onShare}
            onEdit={onEdit}
            onDelete={onDelete}
            onPreview={onPreview}
            onOpenFolder={onOpenFolder}
          />
        ))}
      </div>
    </section>
  );
}

export default FileList;