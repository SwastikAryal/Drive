function EditFileModal({
    file,
    fileName,
    setFileName,
    description,
    setDescription,
    category,
    setCategory,
    visibility,
    setVisibility,
    tier,
    setTier,
    onSave,
    onClose,
    onPreview,
    saving,
}) {
    if (!file) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">
                        Edit File
                    </h2>

                    <p className="mt-1 truncate text-sm text-gray-500">
                        Update your file settings and details.
                    </p>
                </div>

                <div className="space-y-4">
                    {/* File Name */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            File Name
                        </label>

                        <input
                            type="text"
                            value={fileName}
                            onChange={(event) =>
                                setFileName(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Description
                        </label>

                        <textarea
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            rows="3"
                            placeholder="Add a description..."
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {/* Category */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Category
                        </label>

                        <select
                            value={category}
                            onChange={(event) =>
                                setCategory(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="General">General</option>
                            <option value="Documents">Documents</option>
                            <option value="Images">Images</option>
                            <option value="Videos">Videos</option>
                            <option value="Audio">Audio</option>
                            <option value="Projects">Projects</option>
                            <option value="Work">Work</option>
                            <option value="Personal">Personal</option>
                        </select>
                    </div>

                    {/* Visibility */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Visibility
                        </label>

                        <select
                            value={visibility}
                            onChange={(event) =>
                                setVisibility(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="private">
                                Private — Only you can access
                            </option>

                            <option value="public">
                                Public — Other users can access
                            </option>
                        </select>
                    </div>

                    {/* Storage Tier */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Storage Tier
                        </label>

                        <select
                            value={tier}
                            onChange={(event) =>
                                setTier(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="Hot">Hot</option>
                            <option value="Cool">Cool</option>
                            <option value="Cold">Cold</option>
                            <option value="Archive">Archive</option>
                        </select>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => onPreview(file)}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Preview
                    </button>

                    <div className="flex justify-end gap-3">
                        <button
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            onClick={onSave}
                            disabled={saving}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default EditFileModal;