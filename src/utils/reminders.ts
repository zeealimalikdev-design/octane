import type { MaintenanceRecord, ServiceReminder } from '../types';

export function evaluateServiceReminders(
  maintenanceRecords: MaintenanceRecord[],
  currentOdometer: number,
  reminderDaysThreshold = 14,
  reminderKmThreshold = 500
): {
  overdue: ServiceReminder[];
  upcoming: ServiceReminder[];
  allActive: ServiceReminder[];
} {
  const overdue: ServiceReminder[] = [];
  const upcoming: ServiceReminder[] = [];
  const allActive: ServiceReminder[] = [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const record of maintenanceRecords) {
    if (!record.reminderEnabled) continue;
    if (!record.nextServiceDate && record.nextServiceOdometer === undefined) continue;

    let daysRemaining: number | undefined = undefined;
    let kmRemaining: number | undefined = undefined;
    let isDateOverdue = false;
    let isDateUpcoming = false;
    let isKmOverdue = false;
    let isKmUpcoming = false;

    if (record.nextServiceDate) {
      const targetDate = new Date(record.nextServiceDate);
      targetDate.setHours(0, 0, 0, 0);
      const diffTime = targetDate.getTime() - today.getTime();
      daysRemaining = Math.round(diffTime / (1000 * 60 * 60 * 24));

      if (daysRemaining < 0) {
        isDateOverdue = true;
      } else if (daysRemaining <= reminderDaysThreshold) {
        isDateUpcoming = true;
      }
    }

    if (record.nextServiceOdometer !== undefined && record.nextServiceOdometer !== null) {
      kmRemaining = record.nextServiceOdometer - currentOdometer;

      if (kmRemaining <= 0) {
        isKmOverdue = true;
      } else if (kmRemaining <= reminderKmThreshold) {
        isKmUpcoming = true;
      }
    }

    const isOverdue = isDateOverdue || isKmOverdue;
    const isUpcoming = !isOverdue && (isDateUpcoming || isKmUpcoming);

    const reminder: ServiceReminder = {
      id: `rem-${record.id}`,
      maintenanceId: record.id,
      category: record.category,
      description: record.description,
      targetDate: record.nextServiceDate,
      targetOdometer: record.nextServiceOdometer,
      currentOdometer,
      todayDate: today.toISOString().split('T')[0],
      isOverdue,
      isUpcoming,
      daysRemaining,
      kmRemaining,
    };

    if (isOverdue) {
      overdue.push(reminder);
      allActive.push(reminder);
    } else if (isUpcoming) {
      upcoming.push(reminder);
      allActive.push(reminder);
    }
  }

  // Sort overdue by most urgent
  overdue.sort((a, b) => {
    if (a.kmRemaining !== undefined && b.kmRemaining !== undefined) return a.kmRemaining - b.kmRemaining;
    if (a.daysRemaining !== undefined && b.daysRemaining !== undefined) return a.daysRemaining - b.daysRemaining;
    return 0;
  });

  // Sort upcoming by soonest
  upcoming.sort((a, b) => {
    if (a.daysRemaining !== undefined && b.daysRemaining !== undefined) return a.daysRemaining - b.daysRemaining;
    if (a.kmRemaining !== undefined && b.kmRemaining !== undefined) return a.kmRemaining - b.kmRemaining;
    return 0;
  });

  return { overdue, upcoming, allActive };
}
