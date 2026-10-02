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
    const formatBytes = (bytes = 0) => {
        if (!bytes) return "0 Bytes";

        const units = ["Bytes", "KB", "MB", "GB", "TB"];
        const index = Math.floor(
            Math.log(bytes) / Math.log(1024)
        );

        return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]
            }`;
    };

    if (adminLoading) {
        return (
            <div className="space-y-6">
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="animate-pulse space-y-4">
                        <div className="h-7 w-48 rounded bg-gray-200" />
                        <div className="h-4 w-72 rounded bg-gray-200" />
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
                        >
                            <div className="animate-pulse space-y-3">
                                <div className="h-4 w-24 rounded bg-gray-200" />
                                <div className="h-8 w-20 rounded bg-gray-200" />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="animate-pulse space-y-3">
                        <div className="h-5 w-32 rounded bg-gray-200" />
                        <div className="h-4 w-full rounded bg-gray-200" />
                        <div className="h-4 w-5/6 rounded bg-gray-200" />
                        <div className="h-4 w-4/6 rounded bg-gray-200" />
                    </div>
                </div>
            </div>
        );
    }

    if (!adminOverview) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
                <h2 className="text-lg font-semibold text-red-800">
                    Could not load admin dashboard
                </h2>

                <p className="mt-2 text-sm text-red-600">
                    Please try opening the admin panel again.
                </p>

                <button
                    onClick={onBack}
                    className="mt-5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800"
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
            <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="mb-2 inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                        Administrator
                    </div>

                    <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                        Admin Dashboard
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Monitor users, files, storage, and access settings.
                    </p>
                </div>

                <button
                    onClick={onBack}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                    Back to Files
                </button>
            </div>

            {/* Overview */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">
                        Total Users
                    </p>

                    <p className="mt-2 text-3xl font-bold text-gray-900">
                        {adminOverview.totalUsers}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                        Registered accounts
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">
                        Total Files
                    </p>

                    <p className="mt-2 text-3xl font-bold text-gray-900">
                        {adminOverview.totalFiles}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                        Files stored in the system
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium text-gray-500">
                        Storage Used
                    </p>

                    <p className="mt-2 text-3xl font-bold text-gray-900">
                        {formatBytes(adminOverview.totalStorage)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                        Across all users
                    </p>
                </div>

            </div>

            {/* Storage Tiers */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Storage Tiers
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        Distribution of files across Azure storage tiers.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {["Hot", "Cool", "Cold", "Archive"].map((tier) => (
                        <div
                            key={tier}
                            className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-gray-700">
                                    {tier}
                                </p>

                                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 ring-1 ring-gray-200">
                                    {tierCounts[tier] || 0}
                                </span>
                            </div>

                            <p className="mt-3 text-xs text-gray-500">
                                {tier === "Hot" && "Frequently accessed"}
                                {tier === "Cool" && "Less frequently accessed"}
                                {tier === "Cold" && "Rarely accessed"}
                                {tier === "Archive" && "Long-term storage"}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Users */}
            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-200 p-6">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                                Users
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Manage registered users and their roles.
                            </p>
                        </div>

                        <span className="text-sm text-gray-500">
                            {adminUsers.length}{" "}
                            {adminUsers.length === 1 ? "user" : "users"}
                        </span>
                    </div>
                </div>

                {adminUsers.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="font-medium text-gray-900">
                            No users found
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            There are currently no registered users.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50">
                                <tr className="border-b border-gray-200">
                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        User
                                    </th>

                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        Role
                                    </th>

                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        Files
                                    </th>

                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        Storage
                                    </th>

                                    <th className="px-6 py-3 text-right font-semibold text-gray-600">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {adminUsers.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="border-b border-gray-100 transition hover:bg-gray-50"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">
                                                {user.username}
                                            </div>

                                            <div className="mt-0.5 text-xs text-gray-500">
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
                                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none transition focus:border-gray-500"
                                            >
                                                <option value="user">
                                                    User
                                                </option>

                                                <option value="admin">
                                                    Admin
                                                </option>
                                            </select>
                                        </td>

                                        <td className="px-6 py-4 text-gray-700">
                                            {user.fileCount}
                                        </td>

                                        <td className="px-6 py-4 text-gray-700">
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
                                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100"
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
            </div>

            {/* All Files */}
            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-200 p-6">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                                All Files
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Manage files across all user accounts.
                            </p>
                        </div>

                        <span className="text-sm text-gray-500">
                            {adminFiles.length}{" "}
                            {adminFiles.length === 1 ? "file" : "files"}
                        </span>
                    </div>
                </div>

                {adminFiles.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="font-medium text-gray-900">
                            No files found
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            There are currently no files in the system.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50">
                                <tr className="border-b border-gray-200">
                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        File
                                    </th>

                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        Owner
                                    </th>

                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        Visibility
                                    </th>

                                    <th className="px-6 py-3 font-semibold text-gray-600">
                                        Tier
                                    </th>

                                    <th className="px-6 py-3 text-right font-semibold text-gray-600">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {adminFiles.map((file) => (
                                    <tr
                                        key={file.id}
                                        className="border-b border-gray-100 transition hover:bg-gray-50"
                                    >
                                        <td className="max-w-xs px-6 py-4">
                                            <p className="truncate font-medium text-gray-900">
                                                {file.name}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatBytes(file.size)}
                                            </p>
                                        </td>

                                        <td className="px-6 py-4 text-gray-700">
                                            {file.owner}
                                        </td>

                                        <td className="px-6 py-4">
                                            <select
                                                value={file.visibility}
                                                onChange={(event) =>
                                                    onVisibilityChange(
                                                        file.id,
                                                        event.target.value
                                                    )
                                                }
                                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none transition focus:border-gray-500"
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
                                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none transition focus:border-gray-500"
                                            >
                                                <option value="Hot">
                                                    Hot
                                                </option>

                                                <option value="Cool">
                                                    Cool
                                                </option>

                                                <option value="Cold">
                                                    Cold
                                                </option>

                                                <option value="Archive">
                                                    Archive
                                                </option>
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
                                                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100"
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
                                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100"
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
            </div>

        </div>
    );
}

export default AdminDashboard;