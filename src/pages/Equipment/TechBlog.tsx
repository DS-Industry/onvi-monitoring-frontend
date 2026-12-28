import React from 'react';
import dayjs from 'dayjs';
import useSWR from 'swr';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Empty, Spin, Tag } from 'antd';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { useUser } from '@/hooks/useUserStore';
import {
  EIncidentStatus,
  getIncident,
  getPoses,
  type Incident,
} from '@/services/api/equipment';

const swrOptions = { shouldRetryOnError: false, revalidateOnFocus: false };

/** Read-only feed of equipment breakdowns, newest first. */
const TechBlog: React.FC = () => {
  const { t } = useTranslation();
  const user = useUser();
  const [searchParams] = useSearchParams();
  const today = dayjs().format('YYYY-MM-DD');
  const dateStart = searchParams.get('dateStart') || `${today}T00:00`;
  const dateEnd = searchParams.get('dateEnd') || `${today}T23:59`;
  const posId = Number(searchParams.get('posId')) || undefined;
  const placementId = Number(searchParams.get('city')) || undefined;

  const { data, isLoading, error } = useSWR(
    ['tech-blog-incidents', dateStart, dateEnd, posId, placementId],
    () =>
      getIncident({
        dateStart,
        dateEnd,
        posId,
        placementId,
      }),
    swrOptions
  );
  const { data: poses } = useSWR(
    user.organizationId ? ['tech-blog-poses', user.organizationId] : null,
    () => getPoses({ organizationId: user.organizationId }),
    swrOptions
  );

  const incidents = [...(data ?? [])].sort((a, b) =>
    dayjs(b.appearanceDate).diff(a.appearanceDate)
  );

  const getDetails = (incident: Incident) =>
    [
      { label: t('equipment.device'), value: incident.objectName },
      { label: t('equipment.knot'), value: incident.equipmentKnot },
      { label: t('equipment.cause'), value: incident.incidentReason },
      { label: t('equipment.measures'), value: incident.incidentSolution },
      { label: t('equipment.time'), value: incident.repair },
      { label: t('equipment.comment'), value: incident.comment },
    ].filter(({ value }) => value && value !== '-');

  return (
    <div>
      <h1 className="ml-12 md:ml-0 mb-5 text-xl sm:text-3xl font-normal text-text01">
        {t('routes.techBlog')}
      </h1>
      <GeneralFilters
        count={incidents.length}
        display={['city', 'pos', 'dateTime', 'reset', 'count']}
      />
      {error ? (
        <Alert
          type="error"
          showIcon
          message={t('posOverview.loadError')}
          className="mt-6"
        />
      ) : null}
      <Spin spinning={isLoading}>
        <div className="mt-6 space-y-4">
          {!isLoading && !error && incidents.length === 0 ? (
            <Empty description={t('table.noData')} />
          ) : null}
          {incidents.map(incident => {
            const isOpen = incident.status === EIncidentStatus.NEW;
            return (
              <article
                key={incident.id}
                className="bg-white rounded-xl shadow-sm p-5"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-text02">
                  <span>
                    {dayjs(incident.appearanceDate).format('DD.MM.YYYY HH:mm')}
                    {' · '}
                    {poses?.find(pos => pos.id === incident.posId)?.name ?? '—'}
                  </span>
                  <Tag color={isOpen ? 'orange' : 'green'} className="m-0">
                    {isOpen
                      ? t('equipmentCharts.incidentsOpen')
                      : t('equipmentCharts.resolved')}
                  </Tag>
                </div>
                <h2 className="mb-2 text-base font-semibold text-text01">
                  {incident.incidentName || t('equipment.break')}
                </h2>
                <dl className="m-0 space-y-1 text-sm">
                  {getDetails(incident).map(({ label, value }) => (
                    <div key={label} className="flex flex-wrap gap-x-2">
                      <dt className="text-text02">{label}:</dt>
                      <dd className="m-0 text-text01">{value}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </Spin>
    </div>
  );
};

export default TechBlog;
