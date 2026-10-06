import {
    Home,
    FolderOpen,
    Globe2,
    Settings,
    ShieldCheck,
    Moon,
    Sun,
    Cloud,
} from "lucide-react";

function Sidebar({
    currentPage,
    setCurrentPage,
    username,
    role,
    theme,
    setTheme,
}) {
    const isAdmin = role === "admin";

    const navigation = [
        {
            id: "home",
            label: "Home",
            icon: Home,
        },
        {
            id: "my-files",
            label: "My Files",
            icon: FolderOpen,
        },
        {
            id: "public-files",
            label: "Public Files",
            icon: Globe2,
        },
    ];

    const navClass = (active) =>
        `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${active
            ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        }`;

    return (
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex lg:flex-col">
            {/* Brand */}
            <div className="flex h-20 shrink-0 items-center border-b border-slate-200 px-6 dark:border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <Cloud size={21} strokeWidth={2.2} />
                    </div>

                    <div>
                        <h1 className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                            Cloud File Manager
                        </h1>

                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            Azure Blob Storage
                        </p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex-1 px-4 py-6">
                <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Workspace
                </p>

                <nav className="space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const active = currentPage === item.id;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setCurrentPage(item.id)}
                                className={navClass(active)}
                            >
                                <Icon size={18} strokeWidth={1.9} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {isAdmin && (
                    <div className="mt-8">
                        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Administration
                        </p>

                        <button
                            type="button"
                            onClick={() => setCurrentPage("admin")}
                            className={navClass(currentPage === "admin")}
                        >
                            <ShieldCheck size={18} strokeWidth={1.9} />
                            <span>Admin Dashboard</span>
                        </button>
                    </div>
                )}

                <div className="mt-8">
                    <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Account
                    </p>

                    <button
                        type="button"
                        onClick={() => setCurrentPage("settings")}
                        className={navClass(currentPage === "settings")}
                    >
                        <Settings size={18} strokeWidth={1.9} />
                        <span>Settings</span>
                    </button>
                </div>
            </div>

            {/* User */}
            <div className="shrink-0 border-t border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                        {username?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {username}
                        </p>

                        <p className="mt-0.5 text-xs capitalize text-slate-500 dark:text-slate-400">
                            {role}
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
    );
}

export default Sidebar;