function formatBytes(bytes = 0) {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${
    units[index]
  }`;
}

function StorageUsage({ storageUsage }) {
  if (!storageUsage) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="animate-pulse">
          <div className="mb-3 h-5 w-32 rounded bg-gray-200" />
          <div className="h-3 w-full rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  const {
    usedBytes = 0,
    quotaBytes = 0,
    remainingBytes = 0,
    fileCount = 0,
  } = storageUsage;

  const percentage =
    quotaBytes > 0
      ? Math.min((usedBytes / quotaBytes) * 100, 100)
      : 0;

  const isNearLimit = percentage >= 80;
  const isFull = percentage >= 100;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">
            Storage
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            {fileCount} {fileCount === 1 ? "file" : "files"}
          </p>
        </div>

        <span className="text-sm font-medium text-gray-700">
          {formatBytes(usedBytes)} / {formatBytes(quotaBytes)}
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-gray-900 transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span
          className={
            isFull
              ? "font-medium text-red-600"
              : isNearLimit
              ? "font-medium text-orange-600"
              : "text-gray-500"
          }
        >
          {isFull
            ? "Storage full"
            : `${percentage.toFixed(1)}% used`}
        </span>

        <span className="text-gray-500">
          {formatBytes(remainingBytes)} remaining
        </span>
      </div>
    </div>
  );
}

export default StorageUsage;