import React, { useMemo, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPoses } from '@/services/api/equipment';
import useSWR from 'swr';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getShifts, TypeWorkDay } from '@/services/api/finance';
import dayjs from 'dayjs';
import { getWorkers } from '@/services/api/hr';

import { Calendar, dayjsLocalizer } from 'react-big-calendar';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import ShiftCreateModal from '@/pages/Finance/ShiftManagement/ShiftCreateModal.tsx';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import {
  POS_FILTER_KEYS,
  updateSearchParamsPersisted,
} from '@/utils/filterStorage';
import { useRestoreFilters } from '@/hooks/useRestoreFilters';

import { Button, message, Select } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useUser } from '@/hooks/useUserStore';
import { Can } from '@/permissions/Can';
import useAuthStore from '@/config/store/authSlice';
import WeekendShiftInfoModal from './WeekendShiftInfoModal';

const Timesheet: React.FC = () => {
  const { t, i18n } = useTranslation();

  const currentLanguage = i18n.language;

  // Configure localizer with Russian locale
  const localize = dayjsLocalizer(dayjs);

  // Russian messages for calendar
  const messages = {
    allDay: t('calendar.ALL_DAY', 'All day'), // fallback optional
    previous: t('calendar.BACK'),
    next: t('calendar.NEXT'),
    today: t('calendar.TODAY'),
    month: t('calendar.MONTH'),
    week: t('calendar.WEEK'),
    day: t('calendar.DAY'),
    agenda: t('calendar.AGENDA'),
    date: t('calendar.DATE', 'Date'),
    time: t('calendar.TIME', 'Time'),
    event: t('calendar.EVENT', 'Event'),
    showMore: (total: number) => `+ ${t('calendar.MORE', { count: total })}`,
    noEventsInRange: t(
      'calendar.NO_EVENTS',
      'There are no events in this range'
    ),
    work_week: t('calendar.WORK_WEEK', 'Work week'),
  };

  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  useRestoreFilters(POS_FILTER_KEYS);

  const defaultStartDate = dayjs().startOf('month').format('YYYY-MM-DD HH:mm'); // "2025-07-01 00:00"
  const defaultEndDate = dayjs().endOf('month').format('YYYY-MM-DD HH:mm'); // "2025-07-31 23:59"
  const userPermissions = useAuthStore(state => state.permissions);

  const posId = Number(searchParams.get('posId')) || undefined;
  const dateStart = searchParams.get('dateStart') || defaultStartDate;
  const dateEnd = searchParams.get('dateEnd') || defaultEndDate;
  const placementId = Number(searchParams.get('city')) || undefined;
  const user = useUser();

  const shouldFetch = Boolean(dateStart && dateEnd && posId);

  const { data: poses, isLoading: isPosLoading } = useSWR(
    user.organizationId
      ? `get-pos-${placementId}-${user.organizationId}`
      : null,
    () =>
      getPoses({
        placementId: placementId,
        organizationId: user.organizationId,
      })
        .then(data => data?.sort((a, b) => a.id - b.id) || [])
        .then(data => {
          const options = data.map(item => ({
            label: item.name,
            value: item.id,
          }));

          return options;
        }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const {
    data: shiftsData,
    mutate: refetchShifts,
    isLoading: isLoadingShifts,
  } = useSWR(
    shouldFetch ? ['get-shifts', dateStart, dateEnd, posId] : null,
    () =>
      getShifts({
        posId: posId!,
        dateStart: new Date(dateStart),
        dateEnd: new Date(dateEnd),
      }),
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: employees } = useSWR(
    user.organizationId ? [`get-workers`, user.organizationId] : null,
    () =>
      getWorkers({
        organizationId: user.organizationId,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const [openSlot, setOpenSlot] = useState(false);
  const [selectedWeekendEvent, setSelectedWeekendEvent] = useState<(typeof calendarEvents)[0] | null>(null);

  const handleSelectSlot = useCallback(() => {
    if (posId) {
      setOpenSlot(true);
    } else {
      message.error(t('validation.posRequired'));
      return;
    }
  }, [posId]);

  const handleClose = () => {
    setOpenSlot(false);
  };

  const handleCreateEvent = () => {
    if (posId) {
      setOpenSlot(true);
    } else {
      message.error(t('validation.posRequired'));
    }
  };

  const handleCloseWeekendModal = () => setSelectedWeekendEvent(null);

  const handleWeekendDeleteSuccess = () => {
    refetchShifts();
  };

  // Transform shifts data to calendar events
  const calendarEvents = useMemo(() => {
    // If shiftsData is the direct array:
    if (!shiftsData || !Array.isArray(shiftsData) || !employees) {
      return [];
    }

    return shiftsData.map(shift => {
      const startDate = dayjs(shift.props.startWorkingTime).toDate();
      const endDate = dayjs(shift.props.endWorkingTime).toDate();

      return {
        id: shift.props.id,
        title: `${
          employees.find(emp => emp.props.id === shift.props.workerId)?.props
            ?.name || t('tables.unknownWorker')
        }`,
        start: startDate,
        end: endDate,
        resource: {
          type: TypeWorkDay[
            shift.props.typeWorkDay as keyof typeof TypeWorkDay
          ],
          shiftId: shift.props.id,
          posId: shift.props.posId,
          createdById: shift.props.createdById,
          workerId: shift.props.workerId,
          status: shift.props.status,
        },
      };
    });
  }, [shiftsData, poses, employees]);

  const handleSelectEvent = (event: (typeof calendarEvents)[0]) => {
    if (event.resource?.type === TypeWorkDay.WORKING) {
      navigate(
        `/finance/timesheet/view?id=${event.resource.shiftId}&posId=${event.resource.posId}`
      );
    } else if (event.resource?.type === TypeWorkDay.WEEKEND) {
      setSelectedWeekendEvent(event);
    }
  };

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.employee')}
          </span>
        </div>
      </div>
      <div className="mb-5">
        <div className={`flex flex-col`}>
          <label className="text-sm text-text02">{t('analysis.posId')}</label>
          <Select
            className="w-full sm:w-80"
            placeholder="Выберите объект"
            options={poses}
            value={posId}
            onChange={value => {
              updateSearchParamsPersisted(searchParams, setSearchParams, {
                posId: value,
              });
            }}
            loading={isPosLoading}
            showSearch={true}
            filterOption={(input, option) =>
              (option?.label ?? '')
                .toString()
                .toLowerCase()
                .includes(input.toLowerCase())
            }
          />
        </div>
      </div>
      <Can requiredPermissions={[{ action: 'create', subject: 'ShiftReport' }, { action: 'manage', subject: 'ShiftReport' }]} userPermissions={userPermissions}>
        {allowed => allowed && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateEvent}>
            {t('shift.createShift')}
          </Button>
        )}
      </Can>

      <div className="mt-8">
        <ShiftCreateModal
          isOpen={openSlot}
          onClose={handleClose}
          onSubmit={refetchShifts}
          employeeData={{
            organizationId: user.organizationId,
          }}
        />

        {selectedWeekendEvent && (
          <WeekendShiftInfoModal
            open={!!selectedWeekendEvent}
            onClose={handleCloseWeekendModal}
            shiftData={{
              id: selectedWeekendEvent.resource.shiftId,
              workerName: selectedWeekendEvent.title,
              typeWorkDay: selectedWeekendEvent.resource.type,
              start: selectedWeekendEvent.start,
              end: selectedWeekendEvent.end,
            }}
            onDeleteSuccess={handleWeekendDeleteSuccess}
          />
        )}

        <div
          className={`${isLoadingShifts ? 'pointer-events-none opacity-30' : ''}`}
        >
          <Calendar
            localizer={localize}
            events={calendarEvents}
            messages={messages}
            culture={currentLanguage}
            style={{ height: '100vh' }}
            defaultView="month"
            onSelectEvent={handleSelectEvent}
            onSelectSlot={handleSelectSlot}
            selectable
            eventPropGetter={event => ({
              style: {
                backgroundColor:
                  event.resource?.type === TypeWorkDay.WORKING
                    ? '#1890ff'
                    : '#52c41a',
                borderColor:
                  event.resource?.type === TypeWorkDay.WORKING
                    ? '#1890ff'
                    : '#52c41a',
                color: 'white',
              },
            })}
            onNavigate={(date, view) => {
              let start, end;

              if (view === 'month') {
                start = dayjs(date)
                  .startOf('month')
                  .startOf('week')
                  .format('YYYY-MM-DD HH:mm');
                end = dayjs(date)
                  .endOf('month')
                  .endOf('week')
                  .format('YYYY-MM-DD HH:mm');
                updateSearchParams(searchParams, setSearchParams, {
                  posId: posId,
                  dateStart: start,
                  dateEnd: end,
                });
              }

              return { start, end };
            }}
            components={{
              event: ({ event }) => {
                let circleColor = '#faad14'; 
                if (event.resource?.status === 'SENT') {
                  circleColor = '#98fb98'; 
                }

                return (
                  <span style={{ display: 'flex', alignItems: 'center' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: circleColor,
                        marginRight: 6,
                        flexShrink: 0,
                      }}
                    />
                    {event.title}
                  </span>
                );
              },
            }}
          />
        </div>
      </div>
    </>
  );
};

export default Timesheet;
