import { useEffect, useState } from "react";
import {
    Users,
    Files,
    HardDrive,
    Flame,
    Snowflake,
    Archive,
    Download,
    Trash2,
    Home,
    LayoutDashboard,
    User,
    ShieldCheck,
    Moon,
    Sun,
    Search,
    ChevronDown,
    Folder,
    Image as ImageIcon,
    Video,
    FileText,
    Presentation,
    FileSpreadsheet,
    FileAudio,
    Archive as ArchiveIcon,
    Menu,
    X,
} from "lucide-react";


function AdminFileIcon({ file }) {
    if (file.type === "folder") return <Folder size={17} />;
    const ext = String(file.name || "").split(".").pop().toLowerCase();
    if (["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif"].includes(ext)) return <ImageIcon size={17} />;
    if (["mp4", "mov", "avi", "mkv", "webm", "mpeg", "mpg"].includes(ext)) return <Video size={17} />;
    if (["ppt", "pptx", "pps", "ppsx", "key"].includes(ext)) return <Presentation size={17} />;
    if (["xls", "xlsx", "csv", "ods"].includes(ext)) return <FileSpreadsheet size={17} />;
    if (["mp3", "wav", "flac", "aac", "m4a", "ogg"].includes(ext)) return <FileAudio size={17} />;
    if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return <ArchiveIcon size={17} />;
    return <FileText size={17} />;
}

function formatBytes(bytes = 0) {
    if (!bytes) {
        return "0 Bytes";
    }

    const units = ["Bytes", "KB", "MB", "GB", "TB"];

    const index = Math.floor(
        Math.log(bytes) / Math.log(1024)
    );

    return `${parseFloat(
        (bytes / Math.pow(1024, index)).toFixed(2)
    )} ${units[index]}`;
}

function formatDate(date) {
    if (!date) {
        return "—";
    }

    return new Date(date).toLocaleDateString(
        undefined,
        {
            year: "numeric",
            month: "short",
            day: "numeric",
        }
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    description,
}) {
    return (
        <div className="min-w-0">
            <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Icon size={20} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {label}
                    </p>

                    <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                        {value}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
}

function TierCard({
    icon: Icon,
    name,
    count,
    description,
}) {
    return (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                    <Icon size={17} />
                </div>

                <span className="text-2xl font-bold text-slate-950 dark:text-white">
                    {count}
                </span>
            </div>

            <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {name}
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                {description}
            </p>
        </div>
    );
}

function OverviewPage({ adminOverview }) {
    const tierCounts = adminOverview.tierCounts || {};

    return (
        <>
            {/* Overview */}
            <section className="border-b border-slate-200 py-7 dark:border-slate-800">
                <div className="mb-5">
                    <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                        Overview
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        A quick view of the entire file manager.
                    </p>
                </div>

                <div className="grid gap-6 sm:grid-cols-3">
                    <StatCard
                        icon={Users}
                        label="Total Users"
                        value={adminOverview.totalUsers}
                        description="Registered accounts"
                    />

                    <StatCard
                        icon={Files}
                        label="Total Files"
                        value={adminOverview.totalFiles}
                        description="Files in the system"
                    />

                    <StatCard
                        icon={HardDrive}
                        label="Storage Used"
                        value={formatBytes(
                            adminOverview.totalStorage
                        )}
                        description="Across all users"
                    />
                </div>
            </section>

            {/* Storage tiers */}
            <section className="py-7">
                <div className="mb-5">
                    <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                        Storage Tiers
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Distribution of files across Azure storage tiers.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <TierCard
                        icon={Flame}
                        name="Hot"
                        count={tierCounts.Hot || 0}
                        description="Frequently accessed files."
                    />

                    <TierCard
                        icon={Snowflake}
                        name="Cool"
                        count={tierCounts.Cool || 0}
                        description="Less frequently accessed files."
                    />

                    <TierCard
                        icon={Snowflake}
                        name="Cold"
                        count={tierCounts.Cold || 0}
                        description="Rarely accessed files."
                    />

                    <TierCard
                        icon={Archive}
                        name="Archive"
                        count={tierCounts.Archive || 0}
                        description="Long-term storage files."
                    />
                </div>
            </section>
        </>
    );
}

function UsersPage({ adminUsers, onRoleChange, onUserDelete }) {
    return (
        <section className="py-7">
            <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                        Users
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Manage registered users and their roles.
                    </p>
                </div>

                <span className="text-sm text-slate-500 dark:text-slate-400">
                    {adminUsers.length}{" "}
                    {adminUsers.length === 1
                        ? "user"
                        : "users"}
                </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full min-w-[760px] text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950">
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                User
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Role
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Files
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Storage
                            </th>

                            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Actions
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {adminUsers.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="5"
                                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                                >
                                    No users found.
                                </td>
                            </tr>
                        ) : (
                            adminUsers.map((user) => (
                                <tr
                                    key={user.id}
                                    className="bg-white transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50"
                                >
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                <User size={16} />
                                            </div>

                                            <div>
                                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                    {user.username}
                                                </p>

                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    ID: {user.id}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-5 py-4">
                                        <select
                                            value={user.role}
                                            onChange={(event) =>
                                                onRoleChange(
                                                    user.id,
                                                    event.target.value
                                                )
                                            }
                                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                        >
                                            <option value="user">
                                                User
                                            </option>

                                            <option value="admin">
                                                Admin
                                            </option>
                                        </select>
                                    </td>

                                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                                        {user.fileCount}
                                    </td>

                                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                                        {formatBytes(
                                            user.storageUsed
                                        )}
                                    </td>

                                    <td className="px-5 py-4 text-right">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onUserDelete(
                                                    user.id,
                                                    user.username
                                                )
                                            }
                                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                                        >
                                            <Trash2 size={15} />
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function FilesPage({
    adminFiles,
    onVisibilityChange,
    onTierChange,
    onDownload,
    onDelete,
}) {
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("date");

    const filteredFiles = [...adminFiles]
        .filter((file) => {
            const term = search.toLowerCase().trim();

            if (!term) {
                return true;
            }

            return (
                String(file.name || "")
                    .toLowerCase()
                    .includes(term) ||
                String(file.owner || "")
                    .toLowerCase()
                    .includes(term) ||
                String(file.description || "")
                    .toLowerCase()
                    .includes(term) ||
                String(file.category || "")
                    .toLowerCase()
                    .includes(term)
            );
        })
        .sort((a, b) => {
            if (sortBy === "name") {
                return String(a.name || "").localeCompare(
                    String(b.name || "")
                );
            }

            if (sortBy === "size") {
                return (b.size || 0) - (a.size || 0);
            }

            return (
                new Date(b.createdAt) - new Date(a.createdAt)
            );
        });

    return (
        <section className="py-7">
            <div className="mb-5">
                <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                    All Files
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    View and manage every file uploaded by every user.
                </p>
            </div>

            {/* File controls */}
            <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Search files, description, category, or file type..."
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                </div>

                <div className="relative">
                    <select
                        value={sortBy}
                        onChange={(event) =>
                            setSortBy(event.target.value)
                        }
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:w-40"
                    >
                        <option value="date">Newest</option>

                        <option value="name">Name</option>

                        <option value="size">Largest</option>
                    </select>

                    <ChevronDown
                        size={16}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                </div>
            </div>

            {/* File table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full min-w-[1150px] text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950">
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                File
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Owner
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Description
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Category
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Date
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Visibility
                            </th>

                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Tier
                            </th>

                            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Actions
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {filteredFiles.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="8"
                                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                                >
                                    No files found.
                                </td>
                            </tr>
                        ) : (
                            filteredFiles.map((file) => (
                                <tr
                                    key={file.id}
                                    className="bg-white align-top transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50"
                                >
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                <AdminFileIcon file={file} />
                                            </div>

                                            <div className="min-w-0">
                                                <p
                                                    title={file.name}
                                                    className="max-w-[220px] truncate text-sm font-semibold text-slate-900 dark:text-slate-100"
                                                >
                                                    {file.name}
                                                </p>

                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    {formatBytes(
                                                        file.size
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                {file.owner
                                                    ?.charAt(0)
                                                    ?.toUpperCase() ||
                                                    "U"}
                                            </div>

                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                {file.owner}
                                            </span>
                                        </div>
                                    </td>

                                    <td className="max-w-[240px] px-5 py-4">
                                        <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                                            {file.description ||
                                                "No description"}
                                        </p>
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {file.category ||
                                                "General"}
                                        </span>
                                    </td>

                                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 dark:text-slate-400">
                                        {formatDate(
                                            file.createdAt
                                        )}
                                    </td>

                                    <td className="px-5 py-4">
                                        <select
                                            value={
                                                file.visibility ||
                                                "private"
                                            }
                                            onChange={(event) =>
                                                onVisibilityChange(
                                                    file.id,
                                                    event.target
                                                        .value
                                                )
                                            }
                                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                        >
                                            <option value="private">
                                                Private
                                            </option>

                                            <option value="public">
                                                Public
                                            </option>
                                        </select>
                                    </td>

                                    <td className="px-5 py-4">
                                        <select
                                            value={
                                                file.tier || "Hot"
                                            }
                                            onChange={(event) =>
                                                onTierChange(
                                                    file.id,
                                                    event.target
                                                        .value
                                                )
                                            }
                                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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

                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDownload(
                                                        file.id,
                                                        file.name
                                                    )
                                                }
                                                title="Download"
                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                            >
                                                <Download
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDelete(
                                                        file.id,
                                                        file.name
                                                    )
                                                }
                                                title="Delete"
                                                className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Showing {filteredFiles.length} of{" "}
                {adminFiles.length} files
            </div>
        </section>
    );
}

function AdminDashboard({
    adminOverview,
    adminUsers,
    adminFiles,
    adminLoading,
    username,
    theme,
    setTheme,
    onExit,
    onRoleChange,
    onUserDelete,
    onVisibilityChange,
    onTierChange,
    onDownload,
    onDelete,
}) {
    const [adminPage, setAdminPage] = useState("dashboard");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "auto",
        });
    }, [adminPage]);

    const navigation = [
        {
            id: "dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
        },
        {
            id: "users",
            label: "Users",
            icon: Users,
        },
        {
            id: "files",
            label: "All Files",
            icon: Files,
        },
    ];

    if (adminLoading && !adminOverview) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
                <div className="text-center">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />

                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        Loading administration data...
                    </p>
                </div>
            </div>
        );
    }

    if (!adminOverview) {
        return null;
    }

    const pageTitles = {
        dashboard: "Admin Dashboard",
        users: "Users",
        files: "All Files",
    };

    const handleAdminNavigation = (page) => {
        setAdminPage(page);
        setMobileMenuOpen(false);
    };

    return (
        <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
            {/* Admin sidebar */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex lg:flex-col">
                {/* Brand */}
                <div className="flex h-20 shrink-0 items-center border-b border-slate-200 px-6 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900">
                            <ShieldCheck size={21} strokeWidth={2.2} />
                        </div>

                        <div>
                            <h1 className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                                Admin Workspace
                            </h1>

                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                Full system control
                            </p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <div className="flex-1 px-4 py-6">
                    <div>
                        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Admin
                        </p>

                        <nav className="space-y-1">
                            {navigation.map((item) => {
                                const Icon = item.icon;
                                const active =
                                    adminPage === item.id;

                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handleAdminNavigation(item.id)}
                                        aria-current={active ? "page" : undefined}
                                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${active
                                            ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                            }`}
                                    >
                                        <Icon
                                            size={18}
                                            strokeWidth={1.9}
                                        />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="mt-8">
                        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Application
                        </p>

                        <button
                            type="button"
                            onClick={onExit}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            <Home size={18} strokeWidth={1.9} />
                            <span>Home</span>
                        </button>
                    </div>
                </div>

                {/* User / Theme */}
                <div className="shrink-0 border-t border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                            {username?.charAt(0)?.toUpperCase() || "A"}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {username}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Admin
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setTheme(theme === "dark" ? "light" : "dark")
                            }
                            title={
                                theme === "dark"
                                    ? "Switch to light mode"
                                    : "Switch to dark mode"
                            }
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            {theme === "dark" ? (
                                <Sun size={16} />
                            ) : (
                                <Moon size={16} />
                            )}
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main */}
            <div className="flex min-h-screen flex-col lg:ml-64">
                <main className="flex min-h-screen min-w-0 flex-1 flex-col">
                    <div className="px-4 py-6 sm:px-6 sm:py-8">
                        <div className="mx-auto w-full max-w-6xl">
                            <div className="mb-5 flex items-center justify-between lg:hidden">
                                <div>
                                    <p className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                                        Admin Workspace
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Full system control
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(true)}
                                    aria-label="Open admin navigation menu"
                                    aria-expanded={mobileMenuOpen}
                                    aria-controls="admin-mobile-navigation"
                                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    <Menu size={21} />
                                </button>
                            </div>

                            {mobileMenuOpen && (
                                <div className="fixed inset-0 z-50 lg:hidden">
                                    <button
                                        type="button"
                                        onClick={() => setMobileMenuOpen(false)}
                                        aria-label="Close admin navigation menu"
                                        className="absolute inset-0 h-full w-full bg-slate-950/50"
                                    />
                                    <aside
                                        id="admin-mobile-navigation"
                                        aria-label="Admin mobile navigation"
                                        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
                                    >
                                        <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900">
                                                    <ShieldCheck size={21} strokeWidth={2.2} />
                                                </div>
                                                <div>
                                                    <h2 className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                                                        Admin Workspace
                                                    </h2>
                                                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                                        Full system control
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setMobileMenuOpen(false)}
                                                aria-label="Close admin navigation menu"
                                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                            >
                                                <X size={20} />
                                            </button>
                                        </div>

                                        <div className="flex-1 overflow-y-auto px-4 py-6">
                                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                Admin
                                            </p>
                                            <nav aria-label="Admin" className="space-y-1">
                                                {navigation.map((item) => {
                                                    const Icon = item.icon;
                                                    const active = adminPage === item.id;

                                                    return (
                                                        <button
                                                            key={item.id}
                                                            type="button"
                                                            onClick={() => handleAdminNavigation(item.id)}
                                                            aria-current={active ? "page" : undefined}
                                                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${active
                                                                ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                                                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                                                }`}
                                                        >
                                                            <Icon size={18} strokeWidth={1.9} />
                                                            <span>{item.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </nav>

                                            <div className="mt-8">
                                                <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                    Application
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMobileMenuOpen(false);
                                                        onExit();
                                                    }}
                                                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                                >
                                                    <Home size={18} strokeWidth={1.9} />
                                                    <span>Home</span>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="shrink-0 border-t border-slate-200 p-4 dark:border-slate-800">
                                            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                                                    {username?.charAt(0)?.toUpperCase() || "A"}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                        {username}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                        Admin
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                                                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                                >
                                                    {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </aside>
                                </div>
                            )}

                            {/* Admin heading */}
                            <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
                                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                    Administration
                                </p>

                                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                                    {pageTitles[adminPage]}
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                                    Monitor users, storage usage,
                                    storage tiers and every file in the
                                    system from one workspace.
                                </p>
                            </div>

                            {adminPage === "dashboard" && (
                                <OverviewPage
                                    adminOverview={adminOverview}
                                />
                            )}

                            {adminPage === "users" && (
                                <UsersPage
                                    adminUsers={adminUsers}
                                    onRoleChange={onRoleChange}
                                    onUserDelete={onUserDelete}
                                />
                            )}

                            {adminPage === "files" && (
                                <FilesPage
                                    adminFiles={adminFiles}
                                    onVisibilityChange={
                                        onVisibilityChange
                                    }
                                    onTierChange={onTierChange}
                                    onDownload={onDownload}
                                    onDelete={onDelete}
                                />
                            )}
                        </div>

                        <footer className="mt-auto border-t border-slate-200 py-5 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-500">
                            Cloud File Manager <span className="mx-1.5">•</span> Azure Blob Storage
                        </footer>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default AdminDashboard;