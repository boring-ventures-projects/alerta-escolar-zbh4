"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Phone,
  Mail,
  MessageSquare,
  Home,
  FileText,
  Plus,
  CheckCircle2,
  XCircle,
  Users,
  AlertCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type {
  FamilyNotification,
  NotificationMethod,
  CreateFamilyNotificationInput,
} from "@/types/family-notification";
import {
  NOTIFICATION_METHOD_LABELS,
  COMMON_RELATIONSHIPS,
} from "@/types/family-notification";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface FamilyNotificationsManagerProps {
  caseId: string;
  caseNumber: string;
  severity?: "LIGHT" | "MEDIUM" | "SEVERE"; // Unused but kept for future alerts
  onNotificationAdded?: () => void;
}

const methodIcons: Record<NotificationMethod, LucideIcon> = {
  PHONE_CALL: Phone,
  WHATSAPP: MessageSquare,
  EMAIL: Mail,
  IN_PERSON_VISIT: Home,
  WRITTEN_NOTICE: FileText,
  SMS: MessageSquare,
  OTHER: AlertCircle,
};

export function FamilyNotificationsManager({
  caseId,
  caseNumber,
  onNotificationAdded,
}: Omit<FamilyNotificationsManagerProps, "severity">) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<FamilyNotification[]>([]);
  const [stats, setStats] = useState({
    familyNotified: false,
    familyAttended: false,
    familyAgreementSigned: false,
  });

  const { toast } = useToast();

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch(`/api/cases/${caseId}/family-notifications`);
      const data = await res.json();

      if (data.success) {
        setNotifications(data.data.notifications || []);
        setStats({
          familyNotified: data.data.familyNotified,
          familyAttended: data.data.familyAttended,
          familyAgreementSigned: data.data.familyAgreementSigned,
        });
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, [caseId]);

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open, fetchNotifications]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Users className="h-4 w-4" />
          Notificaciones a Familia
          {stats.familyNotified && (
            <Badge variant="secondary" className="ml-1">
              {notifications.length}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Notificaciones a Familia</DialogTitle>
          <DialogDescription>
            Caso {caseNumber} - Registro de notificaciones a padres/tutores
          </DialogDescription>
        </DialogHeader>

        {/* Stats Summary */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">
                Notificaciones
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{notifications.length}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Intentos registrados
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Asistencia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {stats.familyAttended ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-green-600">
                      Sí asistió
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-amber-600" />
                    <span className="font-medium text-amber-600">
                      Sin asistencia
                    </span>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Acuerdo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {stats.familyAgreementSigned ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-green-600">Firmado</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-gray-400" />
                    <span className="font-medium text-gray-500">
                      Sin firmar
                    </span>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Separator />

        {/* Add New Notification */}
        <AddNotificationForm
          caseId={caseId}
          onSuccess={() => {
            fetchNotifications();
            onNotificationAdded?.();
            toast({
              title: "Notificación registrada",
              description:
                "La notificación a familia ha sido registrada exitosamente.",
            });
          }}
        />

        <Separator />

        {/* Notifications History */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Historial de Notificaciones</h3>
          {notifications.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center text-muted-foreground">
                <Users className="mx-auto mb-2 h-12 w-12 opacity-20" />
                <p>No hay notificaciones registradas aún</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {notifications
                .sort(
                  (a, b) =>
                    new Date(b.notifiedAt).getTime() -
                    new Date(a.notifiedAt).getTime()
                )
                .map(notification => (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    caseId={caseId}
                    onUpdate={() => {
                      fetchNotifications();
                      onNotificationAdded?.();
                    }}
                  />
                ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface AddNotificationFormProps {
  caseId: string;
  onSuccess: () => void;
}

function AddNotificationForm({ caseId, onSuccess }: AddNotificationFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<
    Omit<CreateFamilyNotificationInput, "caseId">
  >({
    method: "PHONE_CALL",
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    relationshipToVictim: "",
    notes: "",
  });

  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`/api/cases/${caseId}/family-notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (data.success) {
        onSuccess();
        // Reset form
        setFormData({
          method: "PHONE_CALL",
          contactName: "",
          contactPhone: "",
          contactEmail: "",
          relationshipToVictim: "",
          notes: "",
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Error al registrar notificación",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Error al registrar notificación",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Plus className="h-4 w-4" />
          Registrar Nueva Notificación
        </CardTitle>
        <CardDescription>
          Registra el contacto realizado con la familia del estudiante
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="method">Método de Notificación *</Label>
              <Select
                value={formData.method}
                onValueChange={value =>
                  setFormData({
                    ...formData,
                    method: value as NotificationMethod,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(NOTIFICATION_METHOD_LABELS).map(
                    ([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="relationshipToVictim">
                Relación con Víctima *
              </Label>
              <Select
                value={formData.relationshipToVictim}
                onValueChange={value =>
                  setFormData({ ...formData, relationshipToVictim: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona relación" />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_RELATIONSHIPS.map(rel => (
                    <SelectItem key={rel} value={rel}>
                      {rel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contactName">Nombre del Familiar *</Label>
            <Input
              id="contactName"
              value={formData.contactName}
              onChange={e =>
                setFormData({ ...formData, contactName: e.target.value })
              }
              placeholder="Ej: María González"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactPhone">Teléfono</Label>
              <Input
                id="contactPhone"
                value={formData.contactPhone}
                onChange={e =>
                  setFormData({ ...formData, contactPhone: e.target.value })
                }
                placeholder="Ej: +591 71234567"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactEmail">Correo Electrónico</Label>
              <Input
                id="contactEmail"
                type="email"
                value={formData.contactEmail}
                onChange={e =>
                  setFormData({ ...formData, contactEmail: e.target.value })
                }
                placeholder="Ej: maria@example.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notas Adicionales</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={e =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Detalles del contacto, respuesta recibida, etc."
              rows={3}
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Registrando..." : "Registrar Notificación"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface NotificationCardProps {
  notification: FamilyNotification;
  caseId: string;
  onUpdate: () => void;
}

function NotificationCard({
  notification,
  caseId,
  onUpdate,
}: NotificationCardProps) {
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const Icon = methodIcons[notification.method];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 rounded-lg p-2">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">
                {notification.contactName}
              </CardTitle>
              <CardDescription>
                {notification.relationshipToVictim} •{" "}
                {NOTIFICATION_METHOD_LABELS[notification.method]}
              </CardDescription>
            </div>
          </div>
          <div className="flex gap-2">
            {notification.attended && (
              <Badge variant="default" className="bg-green-600">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                Asistió
              </Badge>
            )}
            {notification.agreementSigned && (
              <Badge variant="default" className="bg-blue-600">
                <FileText className="mr-1 h-3 w-3" />
                Acuerdo
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Fecha/Hora</p>
            <p className="font-medium">
              {format(
                new Date(notification.notifiedAt),
                "d 'de' MMMM, yyyy HH:mm",
                {
                  locale: es,
                }
              )}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Registrado por</p>
            <p className="font-medium">{notification.notifiedByName}</p>
          </div>
          {notification.contactPhone && (
            <div>
              <p className="text-muted-foreground">Teléfono</p>
              <p className="font-medium">{notification.contactPhone}</p>
            </div>
          )}
          {notification.contactEmail && (
            <div>
              <p className="text-muted-foreground">Email</p>
              <p className="font-medium">{notification.contactEmail}</p>
            </div>
          )}
        </div>

        {notification.notes && (
          <div>
            <p className="mb-1 text-sm text-muted-foreground">Notas</p>
            <p className="text-sm">{notification.notes}</p>
          </div>
        )}

        {notification.attendanceNotes && (
          <div>
            <p className="mb-1 text-sm text-muted-foreground">
              Notas de Asistencia
            </p>
            <p className="text-sm">{notification.attendanceNotes}</p>
          </div>
        )}

        {notification.agreementDetails && (
          <div>
            <p className="mb-1 text-sm text-muted-foreground">
              Detalles del Acuerdo
            </p>
            <p className="text-sm">{notification.agreementDetails}</p>
          </div>
        )}

        {!notification.attended && !showUpdateForm && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowUpdateForm(true)}
            className="mt-2 w-full"
          >
            Actualizar Información
          </Button>
        )}

        {showUpdateForm && (
          <UpdateNotificationForm
            caseId={caseId}
            notificationId={notification.id}
            onSuccess={() => {
              setShowUpdateForm(false);
              onUpdate();
            }}
            onCancel={() => setShowUpdateForm(false)}
          />
        )}
      </CardContent>
    </Card>
  );
}

interface UpdateNotificationFormProps {
  caseId: string;
  notificationId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

function UpdateNotificationForm({
  caseId,
  notificationId,
  onSuccess,
  onCancel,
}: UpdateNotificationFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    attended: false,
    attendanceNotes: "",
    agreementSigned: false,
    agreementDetails: "",
  });

  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`/api/cases/${caseId}/family-notifications`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notificationId,
          attended: formData.attended,
          attendanceDate: formData.attended
            ? new Date().toISOString()
            : undefined,
          attendanceNotes: formData.attendanceNotes || undefined,
          agreementSigned: formData.agreementSigned,
          agreementDate: formData.agreementSigned
            ? new Date().toISOString()
            : undefined,
          agreementDetails: formData.agreementDetails || undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        onSuccess();
        toast({
          title: "Actualizado",
          description: "La notificación ha sido actualizada exitosamente.",
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Error al actualizar",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Error al actualizar notificación",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border-t pt-4">
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="attended"
            checked={formData.attended}
            onChange={e =>
              setFormData({ ...formData, attended: e.target.checked })
            }
            className="rounded border-gray-300"
          />
          <Label htmlFor="attended" className="cursor-pointer">
            La familia asistió a la reunión
          </Label>
        </div>

        {formData.attended && (
          <div className="space-y-2 pl-6">
            <Label htmlFor="attendanceNotes">Notas de la Reunión</Label>
            <Textarea
              id="attendanceNotes"
              value={formData.attendanceNotes}
              onChange={e =>
                setFormData({ ...formData, attendanceNotes: e.target.value })
              }
              placeholder="Detalles de lo discutido en la reunión..."
              rows={3}
            />

            <div className="mt-3 flex items-center space-x-2">
              <input
                type="checkbox"
                id="agreementSigned"
                checked={formData.agreementSigned}
                onChange={e =>
                  setFormData({
                    ...formData,
                    agreementSigned: e.target.checked,
                  })
                }
                className="rounded border-gray-300"
              />
              <Label htmlFor="agreementSigned" className="cursor-pointer">
                Se firmó un acuerdo de apoyo
              </Label>
            </div>

            {formData.agreementSigned && (
              <div className="space-y-2 pl-6">
                <Label htmlFor="agreementDetails">Detalles del Acuerdo</Label>
                <Textarea
                  id="agreementDetails"
                  value={formData.agreementDetails}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      agreementDetails: e.target.value,
                    })
                  }
                  placeholder="Compromisos acordados con la familia..."
                  rows={3}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? "Guardando..." : "Guardar Actualización"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
