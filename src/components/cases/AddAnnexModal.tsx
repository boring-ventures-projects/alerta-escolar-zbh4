"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/hooks/use-toast";
import { Loader2, Upload, FileText } from "lucide-react";

interface AddAnnexModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  onSuccess: () => void;
}

export function AddAnnexModal({
  open,
  onOpenChange,
  caseId,
  onSuccess,
}: AddAnnexModalProps) {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [annexType, setAnnexType] = useState<"TEXT" | "FILE">("TEXT");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Check file size (max 10MB)
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "El archivo no debe exceder 10MB",
          variant: "destructive",
        });
        return;
      }
      setFile(selectedFile);
    }
  };


  const handleSubmit = async () => {
    // Validate required fields
    if (!title.trim()) {
      toast({
        title: "Error",
        description: "El título es requerido",
        variant: "destructive",
      });
      return;
    }

    if (annexType === "TEXT" && !content.trim()) {
      toast({
        title: "Error",
        description: "El contenido es requerido para notas de texto",
        variant: "destructive",
      });
      return;
    }

    if (annexType === "FILE" && !file) {
      toast({
        title: "Error",
        description: "Debe seleccionar un archivo",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setUploading(annexType === "FILE");

    try {
      let response: Response;

      if (annexType === "FILE") {
        // Upload file via FormData
        const formData = new FormData();
        formData.append("type", annexType);
        formData.append("title", title.trim());
        formData.append("file", file!);

        response = await fetch(`/api/cases/${caseId}/annexes`, {
          method: "POST",
          body: formData,
        });
      } else {
        // Send text annex via JSON
        const annexData = {
          type: annexType,
          title: title.trim(),
          content: content.trim(),
        };

        response = await fetch(`/api/cases/${caseId}/annexes`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(annexData),
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al crear el anexo");
      }

      toast({
        title: "Anexo agregado",
        description: "El anexo ha sido agregado exitosamente al caso",
      });

      // Reset form
      setTitle("");
      setContent("");
      setFile(null);
      setAnnexType("TEXT");

      onSuccess();
    } catch (error) {
      console.error("Error creating annex:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al crear el anexo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Agregar Anexo al Caso</DialogTitle>
          <DialogDescription>
            Puedes agregar notas de texto o archivos como anexos al caso
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Type selector */}
          <div className="space-y-2">
            <Label>Tipo de anexo</Label>
            <RadioGroup
              value={annexType}
              onValueChange={(value) => setAnnexType(value as "TEXT" | "FILE")}
              disabled={loading || uploading}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="TEXT" id="text" />
                <Label htmlFor="text" className="flex items-center gap-2 cursor-pointer">
                  <FileText className="h-4 w-4" />
                  Nota de texto
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="FILE" id="file" />
                <Label htmlFor="file" className="flex items-center gap-2 cursor-pointer">
                  <Upload className="h-4 w-4" />
                  Archivo
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Título <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Ej: Informe de seguimiento, Acta de reunión, etc."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={loading || uploading}
              maxLength={200}
            />
            <p className="text-xs text-muted-foreground">
              Descripción breve del anexo (máximo 200 caracteres)
            </p>
          </div>

          {/* Content based on type */}
          {annexType === "TEXT" ? (
            <div className="space-y-2">
              <Label htmlFor="content">
                Contenido <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="content"
                placeholder="Escribe el contenido del anexo aquí..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={loading || uploading}
                rows={6}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                Puedes escribir notas, observaciones o cualquier información relevante
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="file-upload">
                Archivo <span className="text-destructive">*</span>
              </Label>
              <Input
                id="file-upload"
                type="file"
                onChange={handleFileSelect}
                disabled={loading || uploading}
                accept="*/*"
              />
              {file && (
                <p className="text-sm text-muted-foreground">
                  Archivo seleccionado: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Tamaño máximo: 10MB. Se aceptan todos los formatos de archivo
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading || uploading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || uploading || !title.trim() || (annexType === "TEXT" ? !content.trim() : !file)}
          >
            {loading || uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {uploading ? "Subiendo archivo..." : "Guardando..."}
              </>
            ) : (
              "Agregar Anexo"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}