import FileCard from "./FileCard";

const formatFileSize = (bytes) => {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  return `${(
    bytes / Math.pow(1024, index)
  ).toFixed(2)} ${units[index]}`;
};

function FileList({
  files,
  onDownload,
  onShare,
  onRename,
  onMetadataChange,
  onTierChange,
  onDelete,
}) {
  if (files.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
        <p className="font-medium text-gray-600">
          No files uploaded yet.
        </p>

        <p className="mt-1 text-sm text-gray-400">
          Choose a file above to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {files.map((file) => (
        <FileCard
          key={file.id || file.name}
          file={{...file, sizeFormatted: formatFileSize(file.size),}}
          onDownload={onDownload}
          onShare={onShare}
          onRename={onRename}
          onMetadataChange={onMetadataChange}
          onTierChange={onTierChange}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

export default FileList;