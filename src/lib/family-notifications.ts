/**
 * Family Notification Helper Functions
 * Utilities for managing family notification records in cases
 */

import { v4 as uuidv4 } from "uuid";
import type {
  FamilyNotification,
  FamilyNotificationsData,
} from "@/types/family-notification";

/**
 * Add a new notification to the existing notifications array
 */
export function addFamilyNotification(
  existingNotifications: FamilyNotificationsData | null | undefined,
  notification: Omit<FamilyNotification, "id">
): FamilyNotificationsData {
  const current: FamilyNotification[] =
    existingNotifications?.notifications || [];

  const newNotification: FamilyNotification = {
    id: uuidv4(),
    ...notification,
  };

  return {
    notifications: [...current, newNotification],
  };
}

/**
 * Update an existing notification (e.g., to add attendance or agreement info)
 */
export function updateFamilyNotification(
  existingNotifications: FamilyNotificationsData | null | undefined,
  notificationId: string,
  updates: Partial<FamilyNotification>
): FamilyNotificationsData {
  const current: FamilyNotification[] =
    existingNotifications?.notifications || [];

  const updatedNotifications = current.map(notification => {
    if (notification.id === notificationId) {
      return {
        ...notification,
        ...updates,
      };
    }
    return notification;
  });

  return {
    notifications: updatedNotifications,
  };
}

/**
 * Get the latest notification from the history
 */
export function getLatestNotification(
  familyNotifications: FamilyNotificationsData | null | undefined
): FamilyNotification | null {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  if (notifications.length === 0) {
    return null;
  }

  // Return the last notification (most recent)
  return notifications[notifications.length - 1];
}

/**
 * Get all notifications sorted by date (newest first)
 */
export function getAllNotifications(
  familyNotifications: FamilyNotificationsData | null | undefined
): FamilyNotification[] {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  return [...notifications].sort((a, b) => {
    const dateA = new Date(a.notifiedAt);
    const dateB = new Date(b.notifiedAt);
    return dateB.getTime() - dateA.getTime();
  });
}

/**
 * Check if family has attended at least once
 */
export function hasFamilyAttended(
  familyNotifications: FamilyNotificationsData | null | undefined
): boolean {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  return notifications.some(n => n.attended === true);
}

/**
 * Check if any agreement has been signed
 */
export function hasAgreementSigned(
  familyNotifications: FamilyNotificationsData | null | undefined
): boolean {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  return notifications.some(n => n.agreementSigned === true);
}

/**
 * Get count of notification attempts
 */
export function getNotificationCount(
  familyNotifications: FamilyNotificationsData | null | undefined
): number {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  return notifications.length;
}

/**
 * Get notifications by method
 */
export function getNotificationsByMethod(
  familyNotifications: FamilyNotificationsData | null | undefined,
  method: string
): FamilyNotification[] {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  return notifications.filter(n => n.method === method);
}

/**
 * Get all unique family members contacted
 */
export function getContactedFamilyMembers(
  familyNotifications: FamilyNotificationsData | null | undefined
): Array<{ name: string; relationship: string; phone?: string }> {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  const uniqueMembers = new Map<
    string,
    { name: string; relationship: string; phone?: string }
  >();

  notifications.forEach(n => {
    const key = `${n.contactName}-${n.relationshipToVictim}`;
    if (!uniqueMembers.has(key)) {
      uniqueMembers.set(key, {
        name: n.contactName,
        relationship: n.relationshipToVictim,
        phone: n.contactPhone,
      });
    }
  });

  return Array.from(uniqueMembers.values());
}

/**
 * Check if follow-up is overdue
 */
export function isFollowUpOverdue(
  familyNotifications: FamilyNotificationsData | null | undefined
): boolean {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  const now = new Date();

  return notifications.some(n => {
    if (!n.followUpRequired || n.followUpCompleted) {
      return false;
    }

    if (n.followUpDate) {
      const followUpDate = new Date(n.followUpDate);
      return followUpDate < now;
    }

    return false;
  });
}

/**
 * Get notification statistics for a case
 */
export function getNotificationStats(
  familyNotifications: FamilyNotificationsData | null | undefined
) {
  const notifications: FamilyNotification[] =
    familyNotifications?.notifications || [];

  return {
    totalNotifications: notifications.length,
    attended: notifications.filter(n => n.attended === true).length,
    notAttended: notifications.filter(n => n.attended === false).length,
    agreementsSigned: notifications.filter(n => n.agreementSigned === true)
      .length,
    followUpsRequired: notifications.filter(n => n.followUpRequired === true)
      .length,
    followUpsCompleted: notifications.filter(n => n.followUpCompleted === true)
      .length,
    byMethod: notifications.reduce(
      (acc, n) => {
        acc[n.method] = (acc[n.method] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    ),
  };
}

/**
 * Calculate flags for Case model update
 * Returns the boolean flags that should be set on the Case model
 */
export function calculateFamilyNotificationFlags(
  familyNotifications: FamilyNotificationsData
): {
  familyNotified: boolean;
  lastFamilyNotificationAt: Date | null;
  familyAttended: boolean;
  familyAgreementSigned: boolean;
} {
  const notifications = familyNotifications.notifications;

  if (notifications.length === 0) {
    return {
      familyNotified: false,
      lastFamilyNotificationAt: null,
      familyAttended: false,
      familyAgreementSigned: false,
    };
  }

  // Get the latest notification date
  const latestNotification = notifications[notifications.length - 1];
  const lastNotificationDate = new Date(latestNotification.notifiedAt);

  return {
    familyNotified: true,
    lastFamilyNotificationAt: lastNotificationDate,
    familyAttended: notifications.some(n => n.attended === true),
    familyAgreementSigned: notifications.some(n => n.agreementSigned === true),
  };
}
