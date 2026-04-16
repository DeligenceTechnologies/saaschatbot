import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAppStore } from "../../lib/store/appStore.js";
import { loadBotByIdOnce } from "../../lib/store/loaders.js";

export default function DashboardFilesPage() {
  const router = useRouter();
  const { botId } = router.query;
  const store = useAppStore();

  const [bot, setBot] = useState(null);
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploads, setUploads] = useState([]);

  useEffect(() => {
    if (botId) {
      loadBotAndFiles();
    }
  }, [botId]);

  async function loadBotAndFiles() {
    try {
      setLoading(true);
      setStatus("");

      const [loadedBot, filesResponse] = await Promise.all([
        loadBotByIdOnce(store, botId),
        fetch(`/api/files/list?chatbotId=${botId}`)
      ]);

      const filesData = await filesResponse.json();

      if (!loadedBot) {
        throw new Error("Failed to load chatbot.");
      }

      if (!filesResponse.ok) {
        throw new Error(filesData.error || "Failed to load files.");
      }

      setBot(loadedBot);
      setFiles(filesData.files || []);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleFilesSelected(fileList) {
    const selectedFiles = Array.from(fileList || []);

    if (selectedFiles.length === 0) {
      return;
    }

    const newUploads = selectedFiles.map((file) => ({
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `upload-${Date.now()}-${Math.random()}`,
      file,
      progress: 0,
      status: "pending",
      error: ""
    }));

    setUploads((prev) => [...prev, ...newUploads]);
    setStatus(`${selectedFiles.length} file(s) selected.`);
  }

  function updateUpload(id, updates) {
    setUploads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  }

  function uploadToS3WithProgress(url, file, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.open("PUT", url);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error("Upload request failed"));

      xhr.setRequestHeader(
        "Content-Type",
        file.type || "application/octet-stream"
      );

      xhr.send(file);
    });
  }

  async function uploadSingleFile(uploadItem) {
    try {
      updateUpload(uploadItem.id, {
        status: "uploading",
        progress: 0,
        error: ""
      });

      const presignRes = await fetch("/api/files/get-upload-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fileName: uploadItem.file.name,
          fileType: uploadItem.file.type || "application/octet-stream",
          chatbotId: bot.id,
          organizationId: bot.organization_id
        })
      });

      const presignData = await presignRes.json();

      if (!presignRes.ok) {
        throw new Error(presignData.error || "Failed to get upload URL.");
      }

      await uploadToS3WithProgress(
        presignData.uploadUrl,
        uploadItem.file,
        (progress) => {
          updateUpload(uploadItem.id, { progress });
        }
      );

      const completeRes = await fetch("/api/files/complete-upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fileId: presignData.fileId,
          chatbotId: bot.id,
          organizationId: bot.organization_id,
          fileName: uploadItem.file.name,
          fileType: uploadItem.file.type || "application/octet-stream",
          storageKey: presignData.storageKey
        })
      });

      const completeData = await completeRes.json();

      if (!completeRes.ok) {
        throw new Error(completeData.error || "Failed to complete upload.");
      }

      updateUpload(uploadItem.id, {
        status: "processing",
        progress: 100,
        error: ""
      });

      return { success: true };
    } catch (error) {
      updateUpload(uploadItem.id, {
        status: "error",
        error: error.message || "Upload failed."
      });
      return { success: false, error };
    }
  }

  async function startUploads(event) {
    event.preventDefault();

    if (!bot?.organization_id || !bot?.id) {
      setStatus("Chatbot details are not loaded yet.");
      return;
    }

    const pendingUploads = uploads.filter(
      (item) => item.status === "pending" || item.status === "error"
    );

    if (pendingUploads.length === 0) {
      setStatus("Please choose at least one file.");
      return;
    }

    try {
      setUploading(true);
      setStatus("Uploading files...");

      const queue = [...pendingUploads];
      const CONCURRENCY = 3;

      const workers = Array.from({ length: CONCURRENCY }).map(async () => {
        while (queue.length > 0) {
          const item = queue.shift();
          if (!item) break;
          await uploadSingleFile(item);
        }
      });

      await Promise.all(workers);

      setStatus("Uploads finished. Processing started for uploaded files.");

      setTimeout(() => {
        loadBotAndFiles();
      }, 1500);
    } catch (error) {
      setStatus(error.message || "Some uploads failed.");
    } finally {
      setUploading(false);
    }
  }

  async function deleteFile(fileId) {
    try {
      const response = await fetch("/api/files/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ fileId })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Delete failed.");
      }

      setFiles((prev) => prev.filter((file) => file.id !== fileId));
      setStatus("File deleted successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  function removePendingUpload(uploadId) {
    setUploads((prev) => prev.filter((item) => item.id !== uploadId));
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <div style={cardStyle}>
          <h1 style={{ marginTop: 0 }}>Files</h1>
          <p style={{ color: "#6b7280" }}>
            {loading
              ? "Loading chatbot..."
              : bot
              ? `Managing files for ${bot.name}`
              : "Chatbot not found."}
          </p>
          <a href="/dashboard" style={linkStyle}>
            ← Back to Dashboard
          </a>
        </div>

        <div style={{ ...cardStyle, marginTop: "20px" }}>
          <h2 style={{ marginTop: 0 }}>Upload Knowledge Files</h2>

          <form onSubmit={startUploads}>
            <input
              type="file"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              style={inputStyle}
            />

            <button
              type="submit"
              style={buttonStyle}
              disabled={!bot || loading || uploading || uploads.length === 0}
            >
              {uploading ? "Uploading..." : "Start Upload"}
            </button>
          </form>

          {uploads.length > 0 ? (
            <div style={{ marginTop: "16px" }}>
              {uploads.map((upload) => (
                <div key={upload.id} style={uploadCardStyle}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      alignItems: "center"
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {upload.file.name}
                      </div>
                      <div style={{ fontSize: "13px", color: "#6b7280" }}>
                        {upload.progress}% · {upload.status}
                      </div>
                    </div>

                    {!uploading &&
                    (upload.status === "pending" || upload.status === "error") ? (
                      <button
                        onClick={() => removePendingUpload(upload.id)}
                        style={removeButtonStyle}
                        type="button"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>

                  <div style={progressTrackStyle}>
                    <div
                      style={{
                        ...progressBarStyle(upload.status),
                        width: `${upload.progress}%`
                      }}
                    />
                  </div>

                  {upload.error ? (
                    <div style={uploadErrorStyle}>{upload.error}</div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div style={{ ...cardStyle, marginTop: "20px" }}>
          <h2 style={{ marginTop: 0 }}>Uploaded Files</h2>

          {files.length === 0 ? (
            <div style={emptyStyle}>No files uploaded yet.</div>
          ) : (
            files.map((file) => (
              <div key={file.id} style={rowStyle}>
                <div>
                  <div style={{ fontWeight: 700 }}>{file.file_name}</div>
                  <div style={{ fontSize: "13px", color: "#6b7280" }}>
                    {file.file_type} · {file.status}
                  </div>
                  {file.error_message ? (
                    <div
                      style={{
                        fontSize: "13px",
                        color: "#dc2626",
                        marginTop: "4px"
                      }}
                    >
                      {file.error_message}
                    </div>
                  ) : null}
                </div>

                {!String(file.id).startsWith("temp-") ? (
                  <button
                    onClick={() => deleteFile(file.id)}
                    style={deleteButtonStyle}
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            ))
          )}
        </div>

        {status ? <div style={statusStyle}>{status}</div> : null}
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#f3f4f6",
  padding: "24px",
  fontFamily: "Arial, sans-serif"
};

const containerStyle = {
  maxWidth: "1000px",
  margin: "0 auto"
};

const cardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  borderRadius: "10px",
  border: "1px solid #d1d5db",
  marginBottom: "12px",
  boxSizing: "border-box"
};

const buttonStyle = {
  padding: "12px 16px",
  borderRadius: "10px",
  border: "none",
  background: "#111827",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer"
};

const deleteButtonStyle = {
  padding: "10px 14px",
  borderRadius: "10px",
  border: "none",
  background: "#dc2626",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer"
};

const removeButtonStyle = {
  padding: "8px 12px",
  borderRadius: "10px",
  border: "none",
  background: "#6b7280",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer"
};

const rowStyle = {
  padding: "14px",
  borderRadius: "14px",
  border: "1px solid #e5e7eb",
  marginBottom: "12px",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "16px"
};

const uploadCardStyle = {
  padding: "14px",
  borderRadius: "14px",
  border: "1px solid #e5e7eb",
  marginBottom: "12px",
  background: "#f9fafb"
};

const progressTrackStyle = {
  width: "100%",
  height: "10px",
  background: "#e5e7eb",
  borderRadius: "999px",
  overflow: "hidden",
  marginTop: "10px"
};

function progressBarStyle(status) {
  const colorMap = {
    pending: "#9ca3af",
    uploading: "#2563eb",
    processing: "#f59e0b",
    done: "#10b981",
    error: "#dc2626"
  };

  return {
    height: "100%",
    background: colorMap[status] || "#2563eb",
    transition: "width 0.2s ease"
  };
}

const uploadErrorStyle = {
  marginTop: "8px",
  fontSize: "13px",
  color: "#dc2626"
};

const linkStyle = {
  textDecoration: "none",
  color: "#111827",
  fontWeight: 700
};

const emptyStyle = {
  padding: "14px",
  background: "#f9fafb",
  borderRadius: "12px",
  color: "#6b7280"
};

const statusStyle = {
  marginTop: "20px",
  background: "#eef2ff",
  padding: "16px",
  borderRadius: "14px"
};