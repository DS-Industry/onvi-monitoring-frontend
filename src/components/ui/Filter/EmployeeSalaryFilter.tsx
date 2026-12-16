import React, { useRef, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Select, Collapse, DatePicker, TimePicker, Typography } from 'antd';
import Button from '@ui/Button/Button.tsx';
import dayjs, { Dayjs } from 'dayjs';
import { getParam, updateSearchParams } from '@/utils/searchParamsUtils';
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE } from '@/utils/constants.ts';
import PosFilter from '@/components/ui/Filter/PosFilter.tsx';
import { useRestoreFilters } from '@/hooks/useRestoreFilters';
import {
  clearSavedFilters,
  type PersistedFilterKey,
} from '@/utils/filterStorage';

const PERSISTED_KEYS: PersistedFilterKey[] = ['posId'];

const Text = Typography.Text;

type Optional = {
  name: string;
  value?: number;
};

type SalaryCalculationFilterProps = {
  count: number;
  workers?: Optional[];
  period?: boolean;
};

const periodFormat = 'YYYY-MM-DDTHH:mm';

const currentMonthPeriod = (): [Dayjs, Dayjs] => [
  dayjs().startOf('month').startOf('day'),
  dayjs().endOf('month').endOf('day'),
];

const SalaryCalculationFilter: React.FC<SalaryCalculationFilterProps> = ({
  count,
  workers,
  period = false,
}) => {
  const { t } = useTranslation();
  const contentRef = useRef<HTMLDivElement>(null);

  const [activeFilterKey, setActiveFilterKey] = useState<string[]>([]);

  const [searchParams, setSearchParams] = useSearchParams();
  const { restoredAny } = useRestoreFilters(PERSISTED_KEYS);

  useEffect(() => {
    if (!restoredAny) return;
    setActiveFilterKey(prev =>
      prev.includes('filter-1') ? prev : [...prev, 'filter-1']
    );
  }, [restoredAny]);

  const getInitialMonth = (): Dayjs | null => {
    const startParam = getParam(searchParams, 'startPaymentDate');
    if (startParam) {
      const parsed = dayjs(startParam);
      if (parsed.isValid()) {
        return parsed.startOf('month');
      }
    }
    return dayjs().startOf('month');
  };

  const [selectedMonth, setSelectedMonth] = useState<Dayjs | null>(getInitialMonth);
  const [selectedPeriod, setSelectedPeriod] = useState<[Dayjs, Dayjs] | null>(
    () => {
      const start = dayjs(getParam(searchParams, 'startPaymentDate'));
      const end = dayjs(getParam(searchParams, 'endPaymentDate'));
      if (start.isValid() && end.isValid()) {
        return [start, end];
      }
      return currentMonthPeriod();
    },
  );

  const handleMonthChange = (date: Dayjs | null) => {
    setSelectedMonth(date);
    if (date) {
      const start = date.startOf('month').startOf('day');
      const end = date.endOf('month').endOf('day');
      updateSearchParams(searchParams, setSearchParams, {
        startPaymentDate: start.format('YYYY-MM-DDTHH:mm'),
        endPaymentDate: end.format('YYYY-MM-DDTHH:mm'),
        page: DEFAULT_PAGE,
      });
    } else {
      updateSearchParams(searchParams, setSearchParams, {
        startPaymentDate: undefined,
        endPaymentDate: undefined,
        page: DEFAULT_PAGE,
      });
    }
  };

  const writePeriod = (start: Dayjs, end: Dayjs) => {
    updateSearchParams(searchParams, setSearchParams, {
      startPaymentDate: start.format(periodFormat),
      endPaymentDate: end.format(periodFormat),
      page: DEFAULT_PAGE,
    });
  };

  const applyPeriod = (start: Dayjs, end: Dayjs) => {
    setSelectedPeriod([start, end]);
    writePeriod(start, end);
  };

  const periodBounds = (): [Dayjs, Dayjs] => selectedPeriod ?? currentMonthPeriod();

  const handleStartDateChange = (date: Dayjs | null) => {
    if (!date) return;
    const [start, end] = periodBounds();
    applyPeriod(start.year(date.year()).month(date.month()).date(date.date()), end);
  };

  const handleStartTimeChange = (time: Dayjs | null) => {
    if (!time) return;
    const [start, end] = periodBounds();
    applyPeriod(start.hour(time.hour()).minute(time.minute()), end);
  };

  const handleEndDateChange = (date: Dayjs | null) => {
    if (!date) return;
    const [start, end] = periodBounds();
    applyPeriod(start, end.year(date.year()).month(date.month()).date(date.date()));
  };

  const handleEndTimeChange = (time: Dayjs | null) => {
    if (!time) return;
    const [start, end] = periodBounds();
    applyPeriod(start, end.hour(time.hour()).minute(time.minute()));
  };

  const resetFilters = () => {
    const [start, end] = currentMonthPeriod();
    setSelectedMonth(start);
    setSelectedPeriod([start, end]);
    clearSavedFilters(PERSISTED_KEYS);
    updateSearchParams(searchParams, setSearchParams, {
      startPaymentDate: start.format(periodFormat),
      endPaymentDate: end.format(periodFormat),
      hrWorkerId: undefined,
      posId: undefined,
      page: DEFAULT_PAGE,
      size: DEFAULT_PAGE_SIZE,
    });
  };

  useEffect(() => {
    const startParam = getParam(searchParams, 'startPaymentDate');
    const endParam = getParam(searchParams, 'endPaymentDate');

    if (period) {
      const start = dayjs(startParam);
      const end = dayjs(endParam);
      if (start.isValid() && end.isValid()) {
        setSelectedPeriod((current) => {
          if (
            current &&
            current[0].isSame(start, 'minute') &&
            current[1].isSame(end, 'minute')
          ) {
            return current;
          }
          return [start, end];
        });
        return;
      }
      const [defaultStart, defaultEnd] = currentMonthPeriod();
      setSelectedPeriod([defaultStart, defaultEnd]);
      updateSearchParams(searchParams, setSearchParams, {
        startPaymentDate: defaultStart.format(periodFormat),
        endPaymentDate: defaultEnd.format(periodFormat),
      });
      return;
    }

    if (startParam) {
      const parsed = dayjs(startParam);
      if (parsed.isValid() && !selectedMonth?.isSame(parsed, 'month')) {
        setSelectedMonth(parsed.startOf('month'));
      }
    } else if (selectedMonth !== null) {
      const defaultMonth = dayjs().startOf('month');
      setSelectedMonth(defaultMonth);
      const start = defaultMonth.startOf('month').startOf('day');
      const end = defaultMonth.endOf('month').endOf('day');
      updateSearchParams(searchParams, setSearchParams, {
        startPaymentDate: start.format(periodFormat),
        endPaymentDate: end.format(periodFormat),
      });
    }
  }, [searchParams, period]);

  return (
    <Collapse
      bordered={false}
      ghost
      style={{ marginBottom: 16 }}
      activeKey={activeFilterKey}
      onChange={(keys: string[]) => setActiveFilterKey(keys)}
      items={[
        {
          key: 'filter-1',
          label: (
            <span className="font-semibold text-base">
              {Array.isArray(activeFilterKey) &&
              activeFilterKey.includes('filter-1')
                ? t('routes.filter')
                : t('routes.expand')}
            </span>
          ),
          style: { background: '#fafafa', borderRadius: 8 },
          children: (
            <div
              ref={contentRef}
              className="overflow-hidden transition-all duration-500 ease-in-out"
            >
              <div className="mt-4 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 w-full">
                  {!period && (
                    <div className="flex flex-col w-full sm:w-80">
                      <Text>{t('hr.billing')}</Text>
                      <DatePicker
                        picker="month"
                        value={selectedMonth}
                        onChange={handleMonthChange}
                        placeholder={t('finance.selMon')}
                        className="w-full"
                        allowClear={false}
                      />
                    </div>
                  )}

                  <div className="flex flex-col w-full sm:w-80">
                    <Text>{t('routes.employees')}</Text>
                    <Select
                      className="w-full"
                      placeholder={t('warehouse.notSel')}
                      value={getParam(searchParams, 'hrWorkerId')}
                      onChange={(val: string) => {
                        updateSearchParams(searchParams, setSearchParams, {
                          hrWorkerId: val,
                          page: DEFAULT_PAGE,
                        });
                      }}
                      options={workers?.map(item => ({
                        label: item.name,
                        value: String(item.value),
                      }))}
                      showSearch={true}
                      filterOption={(input, option) =>
                        (option?.label ?? '')
                          .toString()
                          .toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      allowClear={true}
                    />
                  </div>

                  <PosFilter />
                </div>

                {period && (
                  <div className="flex flex-wrap gap-4">
                    <div className="flex flex-col gap-1">
                      <Text>с</Text>
                      <div className="flex flex-row gap-1">
                        <DatePicker
                          value={selectedPeriod?.[0]}
                          format="YYYY-MM-DD"
                          onChange={handleStartDateChange}
                          placeholder={t('filters.dateTime.startDate')}
                          allowClear={false}
                        />
                        <TimePicker
                          value={selectedPeriod?.[0]}
                          format="HH:mm"
                          onChange={handleStartTimeChange}
                          placeholder={t('filters.dateTime.startTime')}
                          allowClear={false}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Text>по</Text>
                      <div className="flex flex-row gap-1">
                        <DatePicker
                          value={selectedPeriod?.[1]}
                          format="YYYY-MM-DD"
                          onChange={handleEndDateChange}
                          placeholder={t('filters.dateTime.endDate')}
                          allowClear={false}
                        />
                        <TimePicker
                          value={selectedPeriod?.[1]}
                          format="HH:mm"
                          onChange={handleEndTimeChange}
                          placeholder={t('filters.dateTime.endTime')}
                          allowClear={false}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 mt-4">
                <Button
                  title={t('analysis.reset')}
                  type="outline"
                  handleClick={resetFilters}
                  classname="w-[168px]"
                />

                <p className="font-semibold">
                  {t('analysis.found')}: {count}
                </p>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
};

export default SalaryCalculationFilter;
