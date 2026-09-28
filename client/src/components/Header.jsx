function Header({
    username,
    role,
    onLogout,
    onAdminClick,
    showAdmin,
}) {
    return (
        <header className="mb-8 flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Cloud File Manager
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                    Secure cloud storage powered by Azure Blob Storage
                </p>
            </div>

            <div className="flex items-center gap-3">
                <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                        {username}
                    </p>

                    <p className="text-xs capitalize text-gray-500">
                        {role}
                    </p>
                </div>

                {role === "admin" && (
                    <button
                        onClick={onAdminClick}
                        className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-700"
                    >
                        {showAdmin ? "Back to Files" : "Admin Panel"}
                    </button>
                )}

                <button
                    onClick={onLogout}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                    Logout
                </button>
            </div>
        </header>
    );
}

export default Header;