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
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
                <p className="text-gray-500">
                    Loading admin dashboard...
                </p>
            </div>
        );
    }

    if (!adminOverview) {
        return (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
                <p className="text-gray-500">
                    Could not load admin dashboard.
                </p>
            </div>
        );
    }

    const formatBytes = (bytes) => {
        if (!bytes) return "0 Bytes";

        const units = [
            "Bytes",
            "KB",
            "MB",
            "GB",
            "TB",
        ];

        const index = Math.floor(
            Math.log(bytes) / Math.log(1024)
        );

        return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]
            }`;
    };

    return (
        <div className="space-y-6">

            {/* Admin Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                        Admin Dashboard
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage users, files, visibility, and storage.
                    </p>
                </div>

                <button
                    onClick={onBack}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    Back to Files
                </button>
            </div>

            {/* Overview Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                <div className="rounded-2xl bg-white p-6 shadow-sm">
                    <p className="text-sm text-gray-500">
                        Total Users
                    </p>

                    <p className="mt-2 text-3xl font-bold text-gray-900">
                        {adminOverview.totalUsers}
                    </p>
                </div>

                <div className="rounded-2xl bg-white p-6 shadow-sm">
                    <p className="text-sm text-gray-500">
                        Total Files
                    </p>

                    <p className="mt-2 text-3xl font-bold text-gray-900">
                        {adminOverview.totalFiles}
                    </p>
                </div>

                <div className="rounded-2xl bg-white p-6 shadow-sm">
                    <p className="text-sm text-gray-500">
                        Storage Used
                    </p>

                    <p className="mt-2 text-3xl font-bold text-gray-900">
                        {formatBytes(adminOverview.totalStorage)}
                    </p>
                </div>

            </div>

            {/* Storage Tiers */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">

                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    Storage Tiers
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                    {Object.entries(adminOverview.tierCounts).map(
                        ([tier, count]) => (
                            <div
                                key={tier}
                                className="rounded-xl border border-gray-200 p-4"
                            >
                                <p className="text-sm text-gray-500">
                                    {tier}
                                </p>

                                <p className="mt-1 text-2xl font-bold text-gray-900">
                                    {count}
                                </p>
                            </div>
                        )
                    )}

                </div>
            </div>

            {/* Users */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">

                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    Users
                </h3>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">

                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="px-4 py-3 font-semibold">
                                    Username
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Role
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Files
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Storage
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {adminUsers.map((user) => (
                                <tr
                                    key={user.id}
                                    className="border-b border-gray-100"
                                >
                                    <td className="px-4 py-3">
                                        {user.username}
                                    </td>

                                    <td className="px-4 py-3 capitalize">
                                        {user.role}
                                    </td>

                                    <td className="px-4 py-3">
                                        {user.fileCount}
                                    </td>

                                    <td className="px-4 py-3">
                                        {formatBytes(user.storageUsed)}
                                    </td>

                                    <td className="px-4 py-3">
                                        <select
                                            value={user.role}
                                            onChange={(event) =>
                                                onRoleChange(
                                                    user.id,
                                                    event.target.value
                                                )
                                            }
                                            className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
                                        >
                                            <option value="user">User</option>
                                            <option value="admin">Admin</option>
                                        </select>

                                        <button
                                            onClick={() => onUserDelete(user.id, user.username)}
                                            className="rounded-lg bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-100"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>

                    </table>
                </div>
            </div>

            {/* All Files */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">

                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    All Files
                </h3>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">

                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="px-4 py-3 font-semibold">
                                    File
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Owner
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Visibility
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Tier
                                </th>

                                <th className="px-4 py-3 font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {adminFiles.map((file) => (
                                <tr
                                    key={file.id}
                                    className="border-b border-gray-100"
                                >
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-gray-900">
                                            {file.name}
                                        </p>

                                        <p className="text-xs text-gray-500">
                                            {formatBytes(file.size)}
                                        </p>
                                    </td>

                                    <td className="px-4 py-3">
                                        {file.owner}
                                    </td>

                                    <td className="px-4 py-3">
                                        <select
                                            value={file.visibility}
                                            onChange={(event) =>
                                                onVisibilityChange(
                                                    file.id,
                                                    event.target.value
                                                )
                                            }
                                            className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
                                        >
                                            <option value="private">
                                                Private
                                            </option>

                                            <option value="public">
                                                Public
                                            </option>
                                        </select>
                                    </td>

                                    <td className="px-4 py-3">
                                        <select
                                            value={file.tier || "Hot"}
                                            onChange={(event) =>
                                                onTierChange(
                                                    file.id,
                                                    event.target.value
                                                )
                                            }
                                            className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
                                        >
                                            <option value="Hot">Hot</option>
                                            <option value="Cool">Cool</option>
                                            <option value="Cold">Cold</option>
                                            <option value="Archive">Archive</option>
                                        </select>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-2">

                                            <button
                                                onClick={() =>
                                                    onDownload(file.id, file.name)
                                                }
                                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                                            >
                                                Download
                                            </button>

                                            <button
                                                onClick={() =>
                                                    onDelete(file.id, file.name)
                                                }
                                                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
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
            </div>

        </div>
    );
}

export default AdminDashboard;