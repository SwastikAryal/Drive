function SearchBar({
    search,
    setSearch,
}) {
    return (
        <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
            <label className="mb-2 block text-sm font-medium text-gray-700">
                Search Files
            </label>

            <input
                type="text"
                value={search}
                onChange={(event) =>
                    setSearch(event.target.value)
                }
                placeholder="Search by filename, description, or category..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
        </div>
    );
}

export default SearchBar;