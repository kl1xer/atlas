"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Paperclip, FileText, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { attachFile, deleteFile } from "@/app/actions/files";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ProjectFile {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FilesSection({ projectId, files }: { projectId: string; files: ProjectFile[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];

    if (file.size > 4 * 1024 * 1024) {
      toast.error("Файл слишком большой (максимум 4MB)");
      return;
    }

    setUploading(true);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const result = await attachFile({
      projectId,
      fileName: file.name,
      fileType: file.type || "application/octet-stream",
      fileSize: file.size,
      dataUrl,
    });
    setUploading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Файл прикреплён");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleDelete(fileId: string) {
    const result = await deleteFile(fileId, projectId);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Файл удалён");
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-muted-foreground" />
          Файлы проекта
        </CardTitle>
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "Загрузка..." : "Прикрепить"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </CardHeader>
      <CardContent>
        {files.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Нет прикреплённых файлов</p>
        ) : (
          <div className="space-y-2">
            {files.map((file, i) => (
              <motion.a
                key={file.id}
                href={file.dataUrl}
                download={file.fileName}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 transition-colors hover:bg-white/[0.05]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-sm">{file.fileName}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(file.fileSize)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDelete(file.id);
                  }}
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </motion.a>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
