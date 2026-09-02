import { useEffect, useState } from "react";
import './App.css'

function App() {
  const [files, setFiles] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/files")
      .then((response) => response.json())
      .then((data) => setFiles(data))
      .catch((error) => console.error("Error:", error));
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <h1 className="mb-6 text-3xl font-bold">
        Cloud File Manager
      </h1>

      <h2 className="mb-3 text-xl font-semibold">
        Files
      </h2>

      {files.length === 0 ? (
        <p>No files found.</p>
      ) : (
        <ul>
          {files.map((file) => (
            <li key={file.name} className="mb-2">
              {file.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;