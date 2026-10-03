const CATEGORY_OPTIONS = [
    "General",
    "Documents",
    "Images",
    "Videos",
    "Audio",
    "Other",
];

const TIER_OPTIONS = ["Hot", "Cool", "Cold", "Archive"];

function formatBytes(bytes = 0) {
    if (!bytes) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB", "TB"];
    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function CategorySelect({ value, onChange }) {
    return (
        <select
            value={value || "General"}
            onChange={(event) => onChange(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
            {CATEGORY_OPTIONS.map((category) => (
                <option key={category} value={category}>
                    {category}
                </option>
            ))}
        </select>
    );
}

function AdminDashboard({
    adminOverview,
    adminUsers,
    adminFiles,
    adminLoading,
    onBack,
    onRoleChange,
    onUserDelete,
    onVisibilityChange,
    onTierChange,
    onDownload,
    onDelete,
}) {
    if (adminLoading) {
        return (
            <div className="space-y-6">
                <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="mt-3 h-4 w-72 rounded bg-slate-200 dark:bg-slate-800" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                            <div className="mt-3 h-8 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                            <div className="mt-2 h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                        </div>
                    ))}
                </div>

                <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="mt-4 h-10 w-full rounded bg-slate-200 dark:bg-slate-800" />
                </div>
            </div>
        );
    }

    if (!adminOverview) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-6 w-6"
                    >
                        <path d="M12 8v4" />
                        <path d="M12 16h.01" />
                        <path d="M10.3 3.8 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
                    </svg>
                </div>

                <h2 className="mt-4 text-lg font-semibold text-red-800 dark:text-red-300">
                    Could not load admin dashboard
                </h2>

                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    Please try opening the admin panel again.
                </p>

                <button
                    onClick={onBack}
                    className="mt-5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                >
                    Back to Files
                </button>
            </div>
        );
    }

    const tierCounts = adminOverview.tierCounts || {};

    return (
        <div className="space-y-6">
            {/* Header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                            Administrator
                        </div>

                        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                            Admin Dashboard
                        </h2>

                        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                            Manage users, files, storage tiers, and access
                            settings.
                        </p>
                    </div>

                    <button
                        onClick={onBack}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="h-4 w-4"
                        >
                            <path d="M19 12H5" />
                            <path d="m12 19-7-7 7-7" />
                        </svg>
                        Back to Files
                    </button>
                </div>
            </section>

            {/* Overview */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Total Users
                    </p>

                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
                        {adminOverview.totalUsers}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Registered accounts
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Total Files
                    </p>

                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
                        {adminOverview.totalFiles}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Files in the system
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Storage Used
                    </p>

                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
                        {formatBytes(adminOverview.totalStorage)}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Across all users
                    </p>
                </div>
            </section>

            {/* Storage Tiers */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="mb-5">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        Storage Tiers
                    </h3>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Distribution of files across Azure storage tiers.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {TIER_OPTIONS.map((tier) => (
                        <div
                            key={tier}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    {tier}
                                </p>

                                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
                                    {tierCounts[tier] || 0}
                                </span>
                            </div>

                            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                                {tier === "Hot" &&
                                    "Frequently accessed files."}
                                {tier === "Cool" &&
                                    "Less frequently accessed files."}
                                {tier === "Cold" && "Rarely accessed files."}
                                {tier === "Archive" &&
                                    "Long-term storage files."}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Users */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                Users
                            </h3>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Manage registered users and their roles.
                            </p>
                        </div>

                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {adminUsers.length}{" "}
                            {adminUsers.length === 1 ? "user" : "users"}
                        </span>
                    </div>
                </div>

                {adminUsers.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                            No users found
                        </p>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            There are currently no registered users.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/70">
                                <tr className="border-b border-slate-200 dark:border-slate-800">
                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        User
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Role
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Files
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Storage
                                    </th>

                                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {adminUsers.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                                                {user.username}
                                            </div>

                                            <div className="mt-0.5 text-xs text-slate-400">
                                                ID: {user.id}
                                            </div>
                                        </td>

                                        <td className="px-6 py-4">
                                            <select
                                                value={user.role}
                                                onChange={(event) =>
                                                    onRoleChange(
                                                        user.id,
                                                        event.target.value
                                                    )
                                                }
                                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            >
                                                <option value="user">
                                                    User
                                                </option>
                                                <option value="admin">
                                                    Admin
                                                </option>
                                            </select>
                                        </td>

                                        <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">
                                            {user.fileCount}
                                        </td>

                                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                                            {formatBytes(user.storageUsed)}
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={() =>
                                                        onUserDelete(
                                                            user.id,
                                                            user.username
                                                        )
                                                    }
                                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* All Files */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                All Files
                            </h3>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Manage files across all user accounts.
                            </p>
                        </div>

                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {adminFiles.length}{" "}
                            {adminFiles.length === 1 ? "file" : "files"}
                        </span>
                    </div>
                </div>

                {adminFiles.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                            No files found
                        </p>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            There are currently no files in the system.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1050px] text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/70">
                                <tr className="border-b border-slate-200 dark:border-slate-800">
                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        File
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Owner
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Category
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Visibility
                                    </th>

                                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Tier
                                    </th>

                                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {adminFiles.map((file) => (
                                    <tr
                                        key={file.id}
                                        className="border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                                    >
                                        <td className="max-w-xs px-6 py-4">
                                            <p
                                                className="truncate font-semibold text-slate-900 dark:text-slate-100"
                                                title={file.name}
                                            >
                                                {file.name}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                {formatBytes(file.size)}
                                            </p>
                                        </td>

                                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                                            {file.owner}
                                        </td>

                                        <td className="px-6 py-4">
                                            <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                                                {file.category ||
                                                    file.metadata?.category ||
                                                    "General"}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4">
                                            <select
                                                value={
                                                    file.visibility || "private"
                                                }
                                                onChange={(event) =>
                                                    onVisibilityChange(
                                                        file.id,
                                                        event.target.value
                                                    )
                                                }
                                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            >
                                                <option value="private">
                                                    Private
                                                </option>
                                                <option value="public">
                                                    Public
                                                </option>
                                            </select>
                                        </td>

                                        <td className="px-6 py-4">
                                            <select
                                                value={file.tier || "Hot"}
                                                onChange={(event) =>
                                                    onTierChange(
                                                        file.id,
                                                        event.target.value
                                                    )
                                                }
                                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            >
                                                {TIER_OPTIONS.map((tier) => (
                                                    <option
                                                        key={tier}
                                                        value={tier}
                                                    >
                                                        {tier}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() =>
                                                        onDownload(
                                                            file.id,
                                                            file.name
                                                        )
                                                    }
                                                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                                >
                                                    Download
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        onDelete(
                                                            file.id,
                                                            file.name
                                                        )
                                                    }
                                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default AdminDashboard;