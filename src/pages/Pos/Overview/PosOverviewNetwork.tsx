import React, { useEffect, useMemo, useRef } from 'react';
import useSWR from 'swr';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Empty, Pagination, Segmented, Spin } from 'antd';
import { AppstoreOutlined, TableOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getCountries } from '@/services/api/countries';
import {
  getNetworkCards,
  getNetworkSummary,
  getNetworkWeather,
} from '@/services/api/pos/overview';
import { useUser } from '@/hooks/useUserStore';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { readSavedFilter, type PersistedFilterKey } from '@/utils/filterStorage';
import { useRestoreFilters } from '@/hooks/useRestoreFilters';
import { formatNumber } from '@/utils/tableUnits';
import { ALL_PAGE_SIZES, DEFAULT_PAGE } from '@/utils/constants';
import CountryFilter from '@/components/ui/Filter/CountryFilter';
import CityFilterMulti from '@/components/ui/Filter/CityFilterMulti';
import SearchInputFilter from '@/components/ui/Filter/SearchInputFilter';
import OverviewKpiCard from './components/OverviewKpiCard';
import StationCard from './components/StationCard';
import StationTable from './components/StationTable';
import PeriodToggle from './components/PeriodToggle';
import CurrencyConverterBar from './components/CurrencyConverterBar';
import {
  formatFullMoney,
  useOverviewNetworkFilters,
} from './hooks/useOverviewFilters';
import { useCurrencyConversion } from './hooks/useCurrencyConversion';
import { useStationsView, type StationsView } from './hooks/useStationsView';
import { formatPlanPercent } from './utils/planPercent';

const NETWORK_PERSISTED_KEYS: PersistedFilterKey[] = ['countryId', 'cityIds'];

const PosOverviewNetwork: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const { restored: filtersRestored } = useRestoreFilters(NETWORK_PERSISTED_KEYS);
  const filters = useOverviewNetworkFilters(user.organizationId);
  const conversion = useCurrencyConversion();
  const [view, setView] = useStationsView();
  const canFetch = filters.countryId != null;
  const hasInitializedDefaultCountry = useRef(false);

  const { data: countries } = useSWR(['get-countries'], () => getCountries(), {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  // Both defaults go in one update: separate updates would each start from the
  // same stale params and overwrite one another. For the same reason wait until
  // remembered filters are restored into the URL, or the dates would wipe them.
  useEffect(() => {
    if (!filtersRestored) return;
    const updates: Record<string, unknown> = {};

    if (!searchParams.get('dateStart') || !searchParams.get('dateEnd')) {
      const today = dayjs();
      updates.dateStart = today.startOf('day').format('YYYY-MM-DDTHH:mm');
      updates.dateEnd = today.endOf('day').format('YYYY-MM-DDTHH:mm');
      // Params were cleared, e.g. by the sidebar link: pick the country again.
      hasInitializedDefaultCountry.current = false;
    }

    if (!hasInitializedDefaultCountry.current && countries?.length) {
      hasInitializedDefaultCountry.current = true;
      if (!searchParams.get('countryId')) {
        // A remembered country wins, also after the sidebar link clears the URL.
        const savedCountryId = Number(readSavedFilter('countryId'));
        const defaultCountry =
          countries.find(c => c.id === savedCountryId) ??
          countries.find(c => c.id === 1) ??
          countries[0];
        updates.countryId = defaultCountry.id;
        updates.page = DEFAULT_PAGE;
      }
    }

    if (Object.keys(updates).length > 0) {
      updateSearchParams(
        searchParams,
        params => setSearchParams(params, { replace: true }),
        updates
      );
    }
  }, [countries, filtersRestored, searchParams, setSearchParams]);

  const summaryKey = useMemo(
    () =>
      canFetch
        ? [
            'pos-overview-network-summary',
            filters.dateStart,
            filters.dateEnd,
            filters.organizationId,
            filters.countryId,
            filters.placementIds?.join(','),
            filters.search,
          ]
        : null,
    [canFetch, filters]
  );

  const cardsKey = useMemo(
    () =>
      canFetch
        ? [
            'pos-overview-network-cards',
            filters.dateStart,
            filters.dateEnd,
            filters.organizationId,
            filters.countryId,
            filters.placementIds?.join(','),
            filters.search,
            filters.page,
            filters.size,
          ]
        : null,
    [canFetch, filters]
  );

  const { data: summary, isLoading: summaryLoading, error: summaryError } =
    useSWR(summaryKey, () => getNetworkSummary(filters), {
      shouldRetryOnError: false,
      keepPreviousData: true,
      revalidateOnFocus: false,
    });

  const { data: cards, isLoading: cardsLoading, error: cardsError } = useSWR(
    cardsKey,
    () => getNetworkCards(filters),
    {
      shouldRetryOnError: false,
      keepPreviousData: true,
      revalidateOnFocus: false,
    }
  );

  // Separate request, so slow or missing weather never holds up the cards.
  const cardIds = cards?.items?.map(item => item.id) ?? [];
  const { data: weather } = useSWR(
    cardIds.length ? ['pos-overview-network-weather', cardIds.join(',')] : null,
    () => getNetworkWeather(cardIds),
    {
      shouldRetryOnError: false,
      keepPreviousData: true,
      revalidateOnFocus: false,
    }
  );
  const weatherByPos = useMemo(
    () => new Map(weather?.items.map(item => [item.posId, item])),
    [weather]
  );

  const handleCardClick = (posId: number, name: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('posName', name);
    params.delete('tab');
    params.delete('page');
    params.delete('size');
    params.delete('search');
    navigate(`/station/enrollments/${posId}?${params.toString()}`);
  };

  const stations =
    cards?.items?.map(item => ({
      ...item,
      revenue: conversion.convert(item.revenue) ?? item.revenue,
    })) ?? [];

  const error = summaryError || cardsError;

  return (
    <>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PeriodToggle />
        <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
          <SearchInputFilter className="col-span-2 w-full sm:w-48" />
          <CityFilterMulti
            countryParamKey="countryId"
            className="w-full sm:w-44"
            label={t('posOverview.region')}
            placeholder={t('posOverview.allRegions')}
          />
          <CountryFilter className="w-full sm:w-44" />
        </div>
      </div>

      <div className="mb-5">
        <CurrencyConverterBar conversion={conversion} />
      </div>

      {!canFetch ? (
        <Alert
          type="info"
          showIcon
          message={t('posOverview.selectCountry')}
          className="mb-4"
        />
      ) : null}

      {error ? (
        <Alert
          type="error"
          showIcon
          message={t('posOverview.loadError')}
          className="mb-4"
        />
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <OverviewKpiCard
          label={t('posOverview.revenue')}
          value={formatFullMoney(
            conversion.convert(summary?.revenue),
            conversion.displayCurrencySymbol
          )}
          loading={summaryLoading}
          delta="—"
        />
        <OverviewKpiCard
          label={t('posOverview.carsWashed')}
          value={formatNumber(summary?.carsWashed)}
          loading={summaryLoading}
          delta="—"
        />
        <OverviewKpiCard
          label={t('posOverview.planFulfillment')}
          value={
            summary?.hasPlan === false
              ? t('posOverview.planNotSet')
              : formatPlanPercent(summary?.planFulfillmentPercent)
          }
          loading={summaryLoading}
          delta="—"
        />
        <OverviewKpiCard
          label={t('posOverview.downtimeMonth')}
          value="—"
          loading={summaryLoading}
          delta="—"
        />
      </div>

      <Spin spinning={cardsLoading}>
        {/* An error or a missing country already has its own message above. */}
        {!cardsLoading &&
        !cardsError &&
        canFetch &&
        (!cards?.items || cards.items.length === 0) ? (
          <Empty description={t('table.noData')} className="py-12" />
        ) : (
          <>
            <div className="mb-4 flex justify-end">
              <Segmented<StationsView>
                value={view}
                onChange={setView}
                options={[
                  {
                    value: 'cards',
                    label: t('posOverview.viewCards'),
                    icon: <AppstoreOutlined />,
                  },
                  {
                    value: 'table',
                    label: t('posOverview.viewTable'),
                    icon: <TableOutlined />,
                  },
                ]}
              />
            </div>
            {view === 'table' ? (
              <StationTable
                items={stations}
                weatherByPos={weatherByPos}
                dateStart={filters.dateStart}
                dateEnd={filters.dateEnd}
                currencySymbol={conversion.displayCurrencySymbol}
                onOpen={item => handleCardClick(item.id, item.name)}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {stations.map(item => (
                  <StationCard
                    key={item.id}
                    item={item}
                    weather={weatherByPos.get(item.id)}
                    dateStart={filters.dateStart}
                    dateEnd={filters.dateEnd}
                    currencySymbol={conversion.displayCurrencySymbol}
                    onClick={() => handleCardClick(item.id, item.name)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </Spin>

      {(cards?.totalCount ?? 0) > 0 ? (
        <div className="mt-6 flex justify-end">
          <Pagination
            current={filters.page}
            pageSize={filters.size}
            total={cards?.totalCount ?? 0}
            showSizeChanger
            pageSizeOptions={ALL_PAGE_SIZES}
            onChange={(page, size) => {
              updateSearchParams(searchParams, setSearchParams, {
                page,
                size,
              });
            }}
            onShowSizeChange={(_page, size) => {
              updateSearchParams(searchParams, setSearchParams, {
                page: DEFAULT_PAGE,
                size,
              });
            }}
          />
        </div>
      ) : null}
    </>
  );
};

export default PosOverviewNetwork;
