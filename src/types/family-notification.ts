/**
 * Family Notification Types
 * For registering notifications to family members (parents/guardians)
 */

export type NotificationMethod =
  | 'PHONE_CALL'      // Llamada telefónica
  | 'WHATSAPP'        // Mensaje WhatsApp
  | 'EMAIL'           // Correo electrónico
  | 'IN_PERSON_VISIT' // Visita domiciliaria
  | 'WRITTEN_NOTICE'  // Nota escrita enviada con estudiante
  | 'SMS'             // Mensaje de texto SMS
  | 'OTHER';          // Otro medio

export interface FamilyNotification {
  id: string;

  // Notification details
  notifiedAt: string; // ISO 8601 timestamp
  method: NotificationMethod;

  // Family member contacted
  contactName: string; // e.g., "María González"
  contactPhone?: string;
  contactEmail?: string;
  relationshipToVictim: string; // "Madre", "Padre", "Tutor legal", "Abuela", etc.

  // Who made the notification
  notifiedBy: string; // Profile ID
  notifiedByName: string; // Name of staff member who made the notification
  notifiedByRole: string; // Role (Director, Profesor, etc.)

  // Response tracking
  attended?: boolean; // Did the family member attend the meeting?
  attendanceDate?: string; // ISO 8601 timestamp
  attendanceNotes?: string; // Notes about the meeting

  // Agreement tracking
  agreementSigned?: boolean; // Was an agreement signed?
  agreementDate?: string; // ISO 8601 timestamp
  agreementUrl?: string; // URL to scanned signed agreement
  agreementDetails?: string; // Details of the agreement/commitments

  // Follow-up
  followUpRequired?: boolean;
  followUpDate?: string; // ISO 8601 timestamp
  followUpCompleted?: boolean;
  followUpNotes?: string;

  // Additional notes
  notes?: string; // General notes about the notification attempt
}

export interface FamilyNotificationsData {
  notifications: FamilyNotification[];
}

/**
 * Form data for creating a new family notification
 */
export interface CreateFamilyNotificationInput {
  caseId: string;
  method: NotificationMethod;
  contactName: string;
  contactPhone?: string;
  contactEmail?: string;
  relationshipToVictim: string;
  notes?: string;
}

/**
 * Form data for updating notification with attendance/agreement info
 */
export interface UpdateFamilyNotificationInput {
  caseId: string;
  notificationId: string;
  attended?: boolean;
  attendanceDate?: string;
  attendanceNotes?: string;
  agreementSigned?: boolean;
  agreementDate?: string;
  agreementUrl?: string;
  agreementDetails?: string;
  followUpRequired?: boolean;
  followUpDate?: string;
  followUpNotes?: string;
}

/**
 * Notification method labels for UI
 */
export const NOTIFICATION_METHOD_LABELS: Record<NotificationMethod, string> = {
  PHONE_CALL: 'Llamada telefónica',
  WHATSAPP: 'WhatsApp',
  EMAIL: 'Correo electrónico',
  IN_PERSON_VISIT: 'Visita domiciliaria',
  WRITTEN_NOTICE: 'Nota escrita',
  SMS: 'Mensaje SMS',
  OTHER: 'Otro medio',
};

/**
 * Common relationship types for autocomplete
 */
export const COMMON_RELATIONSHIPS = [
  'Madre',
  'Padre',
  'Tutor legal',
  'Abuela',
  'Abuelo',
  'Tía',
  'Tío',
  'Hermana mayor',
  'Hermano mayor',
  'Otro familiar',
];
