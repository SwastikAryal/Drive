function formatBytes(bytes = 0) {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function StorageUsage({ storageUsage }) {
  if (!storageUsage) {
    return (
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="animate-pulse">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-3 w-16 rounded bg-slate-100 dark:bg-slate-800" />
            </div>

            <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800" />

          <div className="mt-3 flex justify-between">
            <div className="h-3 w-16 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      </section>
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

  const statusText = isFull
    ? "Storage full"
    : isNearLimit
      ? "Running low on storage"
      : "Storage available";

  const statusClass = isFull
    ? "text-red-600 dark:text-red-400"
    : isNearLimit
      ? "text-amber-600 dark:text-amber-400"
      : "text-slate-500 dark:text-slate-400";

  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Z" />
              <path d="M3 8h18" />
              <path d="M7 12h.01" />
              <path d="M10 12h.01" />
            </svg>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Storage
              </h2>

              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {fileCount} {fileCount === 1 ? "file" : "files"}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Your current cloud storage usage
            </p>
          </div>
        </div>

        <div className="sm:text-right">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatBytes(usedBytes)}
            <span className="font-normal text-slate-400 dark:text-slate-500">
              {" "}
              / {formatBytes(quotaBytes)}
            </span>
          </p>

          <p className={`mt-1 text-xs ${statusClass}`}>
            {statusText}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="mt-5">
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${isFull
                ? "bg-red-500"
                : isNearLimit
                  ? "bg-amber-500"
                  : "bg-blue-600 dark:bg-blue-500"
              }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3 flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
        <span className={`font-medium ${statusClass}`}>
          {percentage.toFixed(1)}% used
        </span>

        <span className="text-slate-500 dark:text-slate-400">
          {formatBytes(remainingBytes)} remaining
        </span>
      </div>
    </section>
  );
}

export default StorageUsage;