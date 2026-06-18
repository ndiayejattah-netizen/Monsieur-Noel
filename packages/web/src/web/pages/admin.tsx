import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import {
  Upload, Trash2, FileText, Loader2, CheckCircle, AlertCircle, FolderOpen, Shield
} from "lucide-react";

type Doc = {
  id: string;
  name: string;
  description: string | null;
  fileKey: string;
  fileType: string;
  fileSize: number | null;
  uploadedAt: Date;
};

function formatSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminPage() {
  const qc = useQueryClient();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [docName, setDocName] = useState("");
  const [docDesc, setDocDesc] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-documents"],
    queryFn: async () => {
      const res = await api.admin.documents.$get();
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await (api.admin.documents as any)[":id"].$delete({ param: { id } });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-documents"] }),
  });

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) setSelectedFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadError(null);
    setUploadSuccess(false);

    try {
      // Get presigned URL
      const presignRes = await api.admin.upload.presign.$post({
        json: { filename: selectedFile.name, contentType: selectedFile.type },
      });
      const { url, key } = await presignRes.json();

      // Upload to S3 (if configured)
      if (url) {
        await fetch(url, {
          method: "PUT",
          body: selectedFile,
          headers: { "Content-Type": selectedFile.type },
        });
      }

      // Save to DB
      await api.admin.documents.$post({
        json: {
          name: docName || selectedFile.name,
          description: docDesc || null,
          fileKey: key,
          fileType: selectedFile.type,
          fileSize: selectedFile.size,
        },
      });

      qc.invalidateQueries({ queryKey: ["admin-documents"] });
      setUploadSuccess(true);
      setSelectedFile(null);
      setDocName("");
      setDocDesc("");
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err) {
      setUploadError("Erreur lors de l'upload. Vérifiez la configuration S3.");
    } finally {
      setUploading(false);
    }
  };

  const documents: Doc[] = (data as any)?.documents ?? [];

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <header style={{ background: "var(--primary)" }} className="px-6 py-4 shadow-lg">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.15)" }}
          >
            <Shield size={20} color="white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg">Panel Administration</h1>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.65)" }}>
              Monsieur Noël — Gestion des documents de référence
            </p>
          </div>
          <a
            href="/"
            className="ml-auto text-sm px-4 py-2 rounded-xl font-medium"
            style={{ background: "rgba(255,255,255,0.15)", color: "white" }}
          >
            ← Retour au chat
          </a>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col gap-8">
        {/* Upload section */}
        <div
          className="rounded-2xl p-6"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <h2 className="font-bold text-base mb-4" style={{ color: "var(--primary)" }}>
            📂 Ajouter un document de référence
          </h2>
          <p className="text-sm mb-5" style={{ color: "var(--text-secondary)" }}>
            Uploadez des guides, procédures ou modèles de courrier pour enrichir la base de connaissances de l'assistant.
          </p>

          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleFileDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all mb-5"
            style={{
              borderColor: dragOver ? "var(--primary)" : "var(--border)",
              background: dragOver ? "rgba(27,79,114,0.05)" : "var(--bg)",
            }}
          >
            <div className="flex flex-col items-center gap-2">
              {selectedFile ? (
                <>
                  <FileText size={32} style={{ color: "var(--primary)" }} />
                  <p className="font-semibold text-sm" style={{ color: "var(--primary)" }}>
                    {selectedFile.name}
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {formatSize(selectedFile.size)}
                  </p>
                </>
              ) : (
                <>
                  <Upload size={32} style={{ color: "var(--text-secondary)" }} />
                  <p className="font-medium text-sm" style={{ color: "var(--text-primary)" }}>
                    Glissez un fichier ici ou cliquez pour sélectionner
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    PDF, Word, images — jusqu'à 20 MB
                  </p>
                </>
              )}
            </div>
          </div>
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} />

          {/* Metadata */}
          <div className="flex flex-col gap-3 mb-5">
            <input
              type="text"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Nom du document (ex: Guide CAF 2024)"
              className="px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                border: "1.5px solid var(--border)",
                background: "var(--bg)",
                color: "var(--text-primary)",
                fontFamily: "'Poppins', sans-serif",
              }}
            />
            <textarea
              value={docDesc}
              onChange={(e) => setDocDesc(e.target.value)}
              placeholder="Description (optionnel)"
              rows={2}
              className="px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
              style={{
                border: "1.5px solid var(--border)",
                background: "var(--bg)",
                color: "var(--text-primary)",
                fontFamily: "'Poppins', sans-serif",
              }}
            />
          </div>

          {/* Status messages */}
          {uploadError && (
            <div
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm mb-4"
              style={{ background: "rgba(231,76,60,0.1)", color: "var(--error)" }}
            >
              <AlertCircle size={16} /> {uploadError}
            </div>
          )}
          {uploadSuccess && (
            <div
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm mb-4"
              style={{ background: "rgba(39,174,96,0.1)", color: "var(--success)" }}
            >
              <CheckCircle size={16} /> Document ajouté avec succès !
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm cursor-pointer disabled:opacity-40 transition-all"
            style={{ background: "var(--primary)", color: "white" }}
          >
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {uploading ? "Upload en cours..." : "Enregistrer le document"}
          </button>
        </div>

        {/* Documents list */}
        <div
          className="rounded-2xl"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <div className="px-6 py-4 border-b" style={{ borderColor: "var(--border)" }}>
            <h2 className="font-bold text-base" style={{ color: "var(--primary)" }}>
              📚 Documents de référence ({documents.length})
            </h2>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 size={24} className="animate-spin" style={{ color: "var(--primary)" }} />
            </div>
          ) : documents.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12">
              <FolderOpen size={36} style={{ color: "var(--border)" }} />
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Aucun document ajouté pour l'instant
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--border)" }}>
              {documents.map((doc) => (
                <div key={doc.id} className="flex items-center gap-4 px-6 py-4">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(27,79,114,0.08)" }}
                  >
                    <FileText size={18} style={{ color: "var(--primary)" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate" style={{ color: "var(--text-primary)" }}>
                      {doc.name}
                    </p>
                    {doc.description && (
                      <p className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                        {doc.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        {formatSize(doc.fileSize)}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        {formatDate(doc.uploadedAt)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm("Supprimer ce document ?")) deleteMutation.mutate(doc.id);
                    }}
                    className="p-2 rounded-xl cursor-pointer transition-colors hover:bg-red-50"
                    style={{ color: "var(--error)" }}
                    disabled={deleteMutation.isPending}
                  >
                    {deleteMutation.isPending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info box */}
        <div
          className="rounded-2xl p-5 text-sm"
          style={{ background: "rgba(27,79,114,0.06)", border: "1px solid rgba(27,79,114,0.15)" }}
        >
          <p className="font-semibold mb-2" style={{ color: "var(--primary)" }}>
            ℹ️ À propos de la base de connaissances
          </p>
          <ul className="list-disc list-inside space-y-1" style={{ color: "var(--text-secondary)" }}>
            <li>Les documents ajoutés ici servent de référence pour l'assistant</li>
            <li>Privilégiez les guides officiels, formulaires et procédures à jour</li>
            <li>Les formats supportés : PDF, Word (.docx), images</li>
            <li>Pour que l'assistant utilise ces documents, configurez le RAG dans l'API</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
