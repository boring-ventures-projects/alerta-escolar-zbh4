"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  FileText,
  File,
  Download,
  Trash2,
  Clock,
  User,
  Eye,
  Loader2,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { translateRole } from "@/lib/translations";
import { AddAnnexModal } from "./AddAnnexModal";
import { CaseAnnexType, Role } from "@prisma/client";

interface CaseAnnex {
  id: string;
  caseId: string;
  type: CaseAnnexType;
  title: string;
  content: string | null;
  fileName: string | null;
  fileUrl: string | null;
  fileSize: string | null;
  mimeType: string | null;
  createdById: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  createdAt: string;
  updatedAt: string;
}

interface CaseAnnexesProps {
  caseId: string;
  currentUserId: string;
  currentUserRole: Role;
}

export function CaseAnnexes({ caseId, currentUserId, currentUserRole }: CaseAnnexesProps) {
  const [annexes, setAnnexes] = useState<CaseAnnex[]>([]);
  const [loading, setLoading] = useState(true);
  const [canAddAnnex, setCanAddAnnex] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [annexToDelete, setAnnexToDelete] = useState<CaseAnnex | null>(null);
  const [viewingContent, setViewingContent] = useState<string | null>(null);

  // Fetch annexes
  const fetchAnnexes = useCallback(async () => {
    try {
      const response = await fetch(`/api/cases/${caseId}/annexes`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al cargar los anexos');
      }

      setAnnexes(data.annexes || []);
      setCanAddAnnex(data.canAddAnnex || false);
    } catch (error) {
      console.error('Error fetching annexes:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cargar los anexos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchAnnexes();
  }, [fetchAnnexes]);

  // Handle delete annex
  const handleDelete = async () => {
    if (!annexToDelete) return;

    try {
      const response = await fetch(
        `/api/cases/${caseId}/annexes/${annexToDelete.id}`,
        { method: 'DELETE' }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al eliminar el anexo');
      }

      toast({
        title: "Anexo eliminado",
        description: "El anexo ha sido eliminado exitosamente",
      });

      setDeleteDialogOpen(false);
      setAnnexToDelete(null);
      fetchAnnexes();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar el anexo",
        variant: "destructive",
      });
    }
  };

  // Format file size
  const formatFileSize = (bytes: string | null): string => {
    if (!bytes) return "";
    const size = parseInt(bytes);
    if (size < 1024) return size + " B";
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
    return (size / (1024 * 1024)).toFixed(1) + " MB";
  };

  // Check if user can delete an annex
  const canDeleteAnnex = (annex: CaseAnnex): boolean => {
    return (
      annex.createdBy.id === currentUserId ||
      currentUserRole === 'ADMIN' ||
      currentUserRole === 'SUPER_ADMIN' ||
      currentUserRole === 'DIRECTOR'
    );
  };

  // Get icon for file type
  const getFileIcon = (mimeType: string | null) => {
    if (!mimeType) return <File className="h-4 w-4" />;

    if (mimeType.startsWith('image/')) return <File className="h-4 w-4 text-blue-500" />;
    if (mimeType.startsWith('video/')) return <File className="h-4 w-4 text-purple-500" />;
    if (mimeType.startsWith('audio/')) return <File className="h-4 w-4 text-green-500" />;
    if (mimeType.includes('pdf')) return <File className="h-4 w-4 text-red-500" />;
    if (mimeType.includes('word') || mimeType.includes('document')) return <File className="h-4 w-4 text-blue-600" />;
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return <File className="h-4 w-4 text-green-600" />;

    return <File className="h-4 w-4" />;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Anexos del Caso</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl">Anexos del Caso</CardTitle>
          {canAddAnnex && (
            <Button onClick={() => setShowAddModal(true)} size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Agregar Anexo
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {annexes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No hay anexos en este caso</p>
              {canAddAnnex && (
                <p className="text-sm mt-2">
                  Puedes agregar notas de texto o archivos como anexos
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {annexes.map((annex) => (
                <Card key={annex.id} className="border">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        {/* Title and type badge */}
                        <div className="flex items-start gap-2">
                          {annex.type === 'TEXT' ? (
                            <FileText className="h-5 w-5 mt-0.5 text-muted-foreground" />
                          ) : (
                            getFileIcon(annex.mimeType)
                          )}
                          <div className="flex-1">
                            <h4 className="font-medium">{annex.title}</h4>
                            <Badge variant="outline" className="mt-1">
                              {annex.type === 'TEXT' ? 'Nota de texto' : 'Archivo'}
                            </Badge>
                          </div>
                        </div>

                        {/* Content preview or file info */}
                        {annex.type === 'TEXT' && annex.content && (
                          <div className="mt-3">
                            {viewingContent === annex.id ? (
                              <div className="bg-muted/50 rounded p-3 text-sm whitespace-pre-wrap">
                                {annex.content}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setViewingContent(null)}
                                  className="mt-2"
                                >
                                  Ocultar
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setViewingContent(annex.id)}
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                Ver contenido
                              </Button>
                            )}
                          </div>
                        )}

                        {annex.type === 'FILE' && (
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>{annex.fileName}</span>
                            {annex.fileSize && (
                              <span>{formatFileSize(annex.fileSize)}</span>
                            )}
                          </div>
                        )}

                        {/* Audit info */}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>{annex.createdBy.name}</span>
                            <span>({translateRole(annex.createdBy.role)})</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>
                              {formatDistanceToNow(new Date(annex.createdAt), {
                                addSuffix: true,
                                locale: es
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {annex.type === 'FILE' && annex.fileUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(annex.fileUrl!, '_blank')}
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Descargar
                          </Button>
                        )}
                        {canDeleteAnnex(annex) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setAnnexToDelete(annex);
                              setDeleteDialogOpen(true);
                            }}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Annex Modal */}
      {showAddModal && (
        <AddAnnexModal
          open={showAddModal}
          onOpenChange={setShowAddModal}
          caseId={caseId}
          onSuccess={() => {
            setShowAddModal(false);
            fetchAnnexes();
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar anexo?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará el anexo &quot;{annexToDelete?.title}&quot;.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}