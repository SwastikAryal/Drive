function Header({
    username,
    role,
    onLogout,
    onAdminClick,
    showAdmin,
    theme,
    onThemeToggle,
}) {
    return (
        <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                {/* Brand */}
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-100">
                        Cloud File{" "}
                        <span className="bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">
                            Manager
                        </span>
                    </h1>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Secure cloud storage powered by Azure Blob Storage
                    </p>
                </div>

                {/* User controls */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {/* User information */}
                    <div className="mr-1 hidden text-right sm:block">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {username}
                        </p>

                        <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                            {role}
                        </p>
                    </div>

                    {/* Theme toggle */}
                    <button
                        type="button"
                        onClick={onThemeToggle}
                        aria-label={
                            theme === "dark"
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                        title={
                            theme === "dark"
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                        {theme === "dark" ? (
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="h-5 w-5"
                            >
                                <circle cx="12" cy="12" r="4" />
                                <path d="M12 2v2" />
                                <path d="M12 20v2" />
                                <path d="m4.93 4.93 1.41 1.41" />
                                <path d="m17.66 17.66 1.41 1.41" />
                                <path d="M2 12h2" />
                                <path d="M20 12h2" />
                                <path d="m6.34 17.66-1.41 1.41" />
                                <path d="m19.07 4.93-1.41 1.41" />
                            </svg>
                        ) : (
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="h-5 w-5"
                            >
                                <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3 6.7 6.7 0 0 0 21 12.8Z" />
                            </svg>
                        )}
                    </button>

                    {/* Admin */}
                    {role === "admin" && (
                        <button
                            type="button"
                            onClick={onAdminClick}
                            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                        >
                            {showAdmin ? "Back to Files" : "Admin Panel"}
                        </button>
                    )}

                    {/* Logout */}
                    <button
                        type="button"
                        onClick={onLogout}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        Logout
                    </button>
                </div>
            </div>

            {/* Mobile user information */}
            <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:hidden">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {username}
                </p>

                <p className="mt-0.5 text-xs capitalize text-slate-500 dark:text-slate-400">
                    {role}
                </p>
            </div>
        </header>
    );
}

export default Header;