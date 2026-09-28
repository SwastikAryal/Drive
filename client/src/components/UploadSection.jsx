function UploadSection({
    selectedFile,
    setSelectedFile,
    description,
    setDescription,
    category,
    setCategory,
    visibility,
    setVisibility,
    tier,
    setTier,
    handleUpload,
    uploading,
    uploadProgress,
}) {
    return (
        <section className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900">
                Upload File
            </h2>

            <p className="mt-1 text-sm text-gray-500">
                Upload a file and add information to help organize it.
            </p>

            <div className="mt-5 space-y-4">

                {/* File */}
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                        Select File
                    </label>

                    <input
                        type="file"
                        onChange={(event) =>
                            setSelectedFile(event.target.files[0])
                        }
                        className="block w-full rounded-lg border border-gray-300 p-2 text-sm"
                    />
                </div>

                {/* Description */}
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                        Description
                    </label>

                    <input
                        type="text"
                        value={description}
                        onChange={(event) =>
                            setDescription(event.target.value)
                        }
                        placeholder="Enter a description"
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm"
                    >
                        <option value="General">General</option>
                        <option value="Academic">Academic</option>
                        <option value="Work">Work</option>
                        <option value="Personal">Personal</option>
                        <option value="Images">Images</option>
                        <option value="Documents">Documents</option>
                        <option value="Other">Other</option>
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
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm"
                    >
                        <option value="private">Private</option>
                        <option value="public">Public</option>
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
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm"
                    >
                        <option value="Hot">Hot</option>
                        <option value="Cool">Cool</option>
                        <option value="Cold">Cold</option>
                        <option value="Archive">Archive</option>
                    </select>
                </div>

                {/* Upload Button */}
                <button
                    onClick={handleUpload}
                    disabled={uploading || !selectedFile}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                    {uploading
                        ? `Uploading... ${uploadProgress}%`
                        : "Upload File"}
                </button>

                {/* Progress */}
                {uploading && (
                    <div>
                        <div className="mb-1 flex justify-between text-xs text-gray-500">
                            <span>Upload progress</span>
                            <span>{uploadProgress}%</span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                            <div
                                className="h-full rounded-full bg-blue-600 transition-all"
                                style={{
                                    width: `${uploadProgress}%`,
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

export default UploadSection;