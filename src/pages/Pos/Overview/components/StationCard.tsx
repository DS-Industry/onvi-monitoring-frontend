import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/utils/tableUnits';
import type { NetworkCardItem, WeatherItem } from '@/services/api/pos/overview';
import { getGoalStatus } from '../utils/goalStatus';
import { formatPlanPercent } from '../utils/planPercent';
import PlanStatusBadge from './PlanStatusBadge';
import GoalConversionBar from './GoalConversionBar';
import StationWeather from './StationWeather';

type StationCardProps = {
  item: NetworkCardItem;
  weather?: WeatherItem;
  dateStart: string;
  dateEnd: string;
  currencySymbol?: string;
  onClick: () => void;
};

const StationCard: React.FC<StationCardProps> = ({
  item,
  weather,
  dateStart,
  dateEnd,
  currencySymbol = '₽',
  onClick,
}) => {
  const { t } = useTranslation();

  const goal = useMemo(
    () =>
      item.planFulfillmentPercent === null
        ? null
        : getGoalStatus(item.planFulfillmentPercent, dateStart, dateEnd),
    [item.planFulfillmentPercent, dateStart, dateEnd]
  );

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full h-full text-left rounded-xl bg-white shadow-sm border border-borderFill/60 p-5 hover:shadow-card transition-shadow cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="text-base font-semibold text-text01 truncate">
            {item.name}
          </div>
          <div className="text-sm text-text02 mt-0.5">{item.city || '—'}</div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <PlanStatusBadge
            goal={goal}
            monthPlanPercent={item.monthPlanFulfillmentPercent}
          />
          <StationWeather weather={weather} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-4">
        <div>
          <div className="text-xs text-text02 mb-1">
            {t('posOverview.carsWashed')}
          </div>
          <div className="text-lg font-semibold text-text01">
            {formatNumber(item.carsWashed)}
          </div>
        </div>
        <div>
          <div className="text-xs text-text02 mb-1">
            {t('posOverview.revenueMtd')}
          </div>
          <div className="text-lg font-semibold text-text01">
            {formatNumber(item.revenue)} {currencySymbol}
          </div>
        </div>
        <div>
          <div className="text-xs text-text02 mb-1">
            {t('posOverview.planCompleted')}
          </div>
          <div className="text-lg font-semibold text-text01">
            {formatPlanPercent(item.planFulfillmentPercent)}
          </div>
        </div>
        <div>
          <div className="text-xs text-text02 mb-1">
            {t('posOverview.planCompletedMonth')}
          </div>
          <div className="text-lg font-semibold text-text01">
            {formatPlanPercent(item.monthPlanFulfillmentPercent)}
          </div>
        </div>
        <div>
          <div className="text-xs text-text02 mb-1">
            {t('posOverview.downtime')}
          </div>
          <div className="text-lg font-semibold text-text01">—</div>
        </div>
      </div>

      <GoalConversionBar goal={goal} compact />
    </button>
  );
};

export default StationCard;
