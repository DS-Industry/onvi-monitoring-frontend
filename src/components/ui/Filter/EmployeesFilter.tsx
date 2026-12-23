import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Select, Collapse, Typography, Input } from 'antd';
import Button from '@ui/Button/Button.tsx';
import { getParam, updateSearchParams } from '@/utils/searchParamsUtils';
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE } from '@/utils/constants.ts';
import useSWR from 'swr';
import { getPlacement } from '@/services/api/device';
import { useUser } from '@/hooks/useUserStore';
import { useRestoreFilters } from '@/hooks/useRestoreFilters';
import {
  clearSavedFilters,
  updateSearchParamsPersisted,
  type PersistedFilterKey,
} from '@/utils/filterStorage';

const Text = Typography.Text;

const PERSISTED_KEYS: PersistedFilterKey[] = ['city', 'organizationId'];

type Optional = {
  name: string;
  value: string | number;
};

type EmployeesFilterProps = {
  count: number;
  positions?: Optional[];
  organizations?: Optional[];
};

const EmployeesFilter: React.FC<EmployeesFilterProps> = ({
  count,
  positions,
  organizations,
}) => {
  const { t } = useTranslation();
  const { restoredAny } = useRestoreFilters(PERSISTED_KEYS);
  const [activeFilterKey, setActiveFilterKey] = useState<string[]>([]);

  useEffect(() => {
    if (!restoredAny) return;
    setActiveFilterKey(prev =>
      prev.includes('filter-1') ? prev : [...prev, 'filter-1']
    );
  }, [restoredAny]);
  const [searchParams, setSearchParams] = useSearchParams();
  const allCategoriesText = t('warehouse.all');
  const name = searchParams.get('name') || undefined;
  const user = useUser();

  const { data: cityData } = useSWR([`get-city`], () => getPlacement(), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    keepPreviousData: true,
    shouldRetryOnError: false,
  });

  const cities: { name: string; value: number | string }[] =
    cityData?.map(item => ({ name: item.region, value: item.id })) || [];

  const citiesAllObj = {
    name: allCategoriesText,
    value: '*',
  };

  cities.unshift(citiesAllObj);

  const resetFilters = () => {
    clearSavedFilters(PERSISTED_KEYS);
    updateSearchParams(searchParams, setSearchParams, {
      city: undefined,
      hrPositionId: undefined,
      organizationId: undefined,
      name: undefined,
      page: DEFAULT_PAGE,
      size: DEFAULT_PAGE_SIZE,
    });
  };

  return (
    <Collapse
      bordered={false}
      ghost
      style={{ marginBottom: 16 }}
      activeKey={activeFilterKey}
      onChange={keys => setActiveFilterKey(keys)}
      items={[
        {
          key: 'filter-1',
          label: (
            <span className="font-semibold text-base">
              {activeFilterKey.includes('filter-1')
                ? t('routes.filter')
                : t('routes.expand')}
            </span>
          ),
          style: { background: '#fafafa', borderRadius: 8 },
          children: (
            <div className="overflow-hidden transition-all duration-500 ease-in-out">
              <div className="mt-4">
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4">
                  <div className="flex flex-col w-full sm:w-80">
                    <Text>{t('filters.city.label')}</Text>
                    <Select
                      className="w-full"
                      value={getParam(searchParams, 'city', '*')}
                      onChange={(val: string) => {
                        updateSearchParamsPersisted(searchParams, setSearchParams, {
                          city: val,
                          page: DEFAULT_PAGE,
                        });
                      }}
                      options={cities?.map(item => ({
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
                    />
                  </div>

                  <div className="flex flex-col w-full sm:w-80">
                    <Text>{t('roles.job')}</Text>
                    <Select
                      className="w-full"
                      value={getParam(searchParams, 'hrPositionId', '*')}
                      onChange={(val: string) => {
                        updateSearchParams(searchParams, setSearchParams, {
                          hrPositionId: val,
                          page: DEFAULT_PAGE,
                        });
                      }}
                      options={positions?.map(item => ({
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
                    />
                  </div>

                  <div className="flex flex-col w-full sm:w-80">
                    <Text>{t('warehouse.organization')}</Text>
                    <Select
                      className="w-full"
                      allowClear
                      placeholder={t('warehouse.all')}
                      value={
                        searchParams.get('organizationId') === '*'
                          ? undefined
                          : getParam(
                              searchParams,
                              'organizationId',
                              String(user.organizationId)
                            )
                      }
                      onChange={(val: string | undefined) => {
                        updateSearchParamsPersisted(searchParams, setSearchParams, {
                          organizationId: val ?? '*',
                          page: DEFAULT_PAGE,
                        });
                      }}
                      options={organizations?.map(item => ({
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
                    />
                  </div>

                  <div className="flex flex-col w-full sm:w-80">
                    <Text>{t('hr.full')}</Text>
                    <Input
                      className="w-full"
                      placeholder={t('hr.enter')}
                      value={name}
                      onChange={e => {
                        updateSearchParams(searchParams, setSearchParams, {
                          name: e.target.value,
                        });
                      }}
                    />
                  </div>
                </div>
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

export default EmployeesFilter;
