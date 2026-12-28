import dayjs from 'dayjs';
import { EIncidentStatus, type Incident } from '@/services/api/equipment';

export type IncidentGroup = { label: string; open: number; resolved: number };

export type IncidentChartData = {
  total: number;
  open: number;
  withDowntime: number;
  /** Unresolved ones that appeared outside the chosen dates. */
  outsidePeriod: number;
  /** Days of the period that had incidents, oldest first. */
  byDay: IncidentGroup[];
  /** Most frequent first; an empty label means the unit is not specified. */
  byKnot: IncidentGroup[];
};

const isOpen = (incident: Incident) => incident.status === EIncidentStatus.NEW;

const group = (
  incidents: Incident[],
  getLabel: (incident: Incident) => string
): IncidentGroup[] => {
  const groups = new Map<string, IncidentGroup>();
  incidents.forEach(incident => {
    const label = getLabel(incident);
    const item = groups.get(label) ?? { label, open: 0, resolved: 0 };
    if (isOpen(incident)) item.open += 1;
    else item.resolved += 1;
    groups.set(label, item);
  });
  return [...groups.values()];
};

/**
 * The API returns unresolved incidents whatever their date, so the daily chart
 * takes only those that appeared within the chosen dates.
 */
export function buildIncidentChartData(
  incidents: Incident[],
  dateStart: string,
  dateEnd: string
): IncidentChartData {
  const start = dayjs(dateStart);
  const end = dayjs(dateEnd);
  const inPeriod = incidents.filter(({ appearanceDate }) => {
    const date = dayjs(appearanceDate);
    return !date.isBefore(start) && !date.isAfter(end);
  });

  return {
    total: incidents.length,
    open: incidents.filter(isOpen).length,
    // The API sends downtime as text.
    withDowntime: incidents.filter(incident => incident.downtime === 'Да')
      .length,
    outsidePeriod: incidents.length - inPeriod.length,
    byDay: group(inPeriod, incident =>
      dayjs(incident.appearanceDate).format('YYYY-MM-DD')
    ).sort((a, b) => a.label.localeCompare(b.label)),
    byKnot: group(incidents, incident => incident.equipmentKnot || '').sort(
      (a, b) => b.open + b.resolved - (a.open + a.resolved)
    ),
  };
}
