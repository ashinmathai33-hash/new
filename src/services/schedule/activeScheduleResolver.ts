import { AppSettings, DateModeMapping, TimetableEvent, TimetableTemplate } from '../../types';
import { getLocalDateKey } from '../../utils/dateUtils';

export function parseLocalDateDayOfWeek(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length === 3 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1]) && !Number.isNaN(parts[2])) {
    return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  }
  return new Date().getDay();
}

export function isWeekendDate(dateKey: string = getLocalDateKey()): boolean {
  const day = parseLocalDateDayOfWeek(dateKey);
  return day === 0 || day === 6;
}

export function isTimetablePausedForDate(
  dateKey: string,
  settings: AppSettings,
  activeTemplate?: TimetableTemplate
): { paused: boolean; reason: 'travel' | 'weekend_off' | 'holiday' | null } {
  if (settings.travelHangoutMode) {
    return { paused: true, reason: 'travel' };
  }
  if (settings.weekendTimetableOff && isWeekendDate(dateKey)) {
    return { paused: true, reason: 'weekend_off' };
  }
  if (activeTemplate?.id === 'tmpl_holiday' || activeTemplate?.category === 'holiday') {
    return { paused: true, reason: 'holiday' };
  }
  return { paused: false, reason: null };
}

export function resolveActiveTemplateForDate(params: {
  dateKey: string;
  dateModes: DateModeMapping[];
  templates: TimetableTemplate[];
  weekendAutoSwitch?: boolean;
}): TimetableTemplate | undefined {
  const { dateKey, dateModes, templates, weekendAutoSwitch = true } = params;
  const mapping = dateModes.find(m => m.date === dateKey);
  if (mapping) {
    const mapped = templates.find(t => t.id === mapping.templateId);
    if (mapped) return mapped;
  }

  if (weekendAutoSwitch && isWeekendDate(dateKey)) {
    const weekendTemplate = templates.find(t => t.id === 'tmpl_personal');
    if (weekendTemplate) return weekendTemplate;
  }

  return templates.find(t => t.isDefault) || templates.find(t => t.id === 'tmpl_work') || templates[0];
}

export function resolveEventsForDate(params: {
  events: TimetableEvent[];
  templateId?: string;
  dateKey: string;
  paused?: boolean;
}): TimetableEvent[] {
  if (params.paused || !params.templateId) return [];
  const dayOfWeek = parseLocalDateDayOfWeek(params.dateKey);
  return params.events
    .filter(e => {
      if (e.templateId !== params.templateId) return false;
      if (e.date && e.date !== params.dateKey) return false;
      if (e.dayOfWeek !== undefined && e.dayOfWeek !== dayOfWeek) return false;
      return true;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}
