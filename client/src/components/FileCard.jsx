function FileCard({
  file,
  onDownload,
  onShare,
  onRename,
  onMetadataChange,
  onTierChange,
  onDelete,
}) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4 transition hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">

      {/* File Information */}
      <div className="min-w-0">
        <p className="truncate font-medium text-gray-900">
          {file.name}
        </p>

        <p className="mt-1 text-sm text-gray-500">
          {file.sizeFormatted}
        </p>

        <div className="mt-2 flex flex-wrap gap-2">

          {/* Category */}
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
            {file.metadata?.category || "General"}
          </span>

          {/* Visibility */}
          <span
            className={`rounded-full px-2 py-1 text-xs font-medium ${file.visibility === "public"
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-700"
              }`}
          >
            {file.visibility === "public"
              ? "Public"
              : "Private"}
          </span>

          {/* Storage Tier */}
          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
            {file.tier || "Hot"}
          </span>

          {/* Description */}
          {file.metadata?.description && (
            <span className="text-xs text-gray-500">
              {file.metadata.description}
            </span>
          )}

        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap gap-2">

        <button
          onClick={() => onDownload(file.id, file.name)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          Download
        </button>

        <button
          onClick={() => onShare(file.id)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          Share
        </button>

        <button
          onClick={() => onRename(file.id, file.name)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          Rename
        </button>

        <button
          onClick={() => onMetadataChange( file, file.metadata?.description, file.metadata?.category)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          Details
        </button>

        <select
          value={file.tier || "Hot"}
          onChange={(event) => onTierChange(file.id, event.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="Hot">Hot</option>
          <option value="Cool">Cool</option>
          <option value="Cold">Cold</option>
          <option value="Archive">Archive</option>
        </select>

        <button
          onClick={() => onDelete(file.id)}
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-red-700"
        >
          Delete
        </button>

      </div>
    </div>
  );
}

export default FileCard;