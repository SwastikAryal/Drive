import { Moon, Sun } from "lucide-react";

function Header({
  username,
  role,
  onLogout,
  theme,
  onThemeToggle,
  currentPage = "home",
}) {
  const pageHeading = {
    home: {
      eyebrow: "Cloud Workspace",
      title: "Cloud File Manager",
      subtitle: "Secure cloud storage powered by Azure Blob Storage",
    },
    "my-files": {
      eyebrow: "Your workspace",
      title: "My Files",
      subtitle: "Files and folders uploaded by you.",
    },
    "public-files": {
      eyebrow: "Community",
      title: "Public Files",
      subtitle: "Files and folders shared publicly by users.",
    },
    settings: {
      eyebrow: "Account",
      title: "Settings",
      subtitle: "Profile, security, and preferences.",
    },
  }[currentPage] || {
    eyebrow: "Cloud Workspace",
    title: "Cloud File Manager",
    subtitle: "Secure cloud storage powered by Azure Blob Storage",
  };

  return (
    <header className="mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {pageHeading.eyebrow}
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-100 sm:text-3xl">
            {currentPage === "home" ? (
              <>
                Cloud File{" "}
                <span className="bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">
                  Manager
                </span>
              </>
            ) : (
              pageHeading.title
            )}
          </h1>

          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {pageHeading.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="mr-1 hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {username}
            </p>

            <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
              {role}
            </p>
          </div>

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
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-200"
          >
            {theme === "dark" ? (
              <Moon size={20} strokeWidth={1.8} />
            ) : (
              <Sun size={20} strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-200"
          >
            Logout
          </button>
        </div>
      </div>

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