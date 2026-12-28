import React from 'react';
import { useTranslation } from 'react-i18next';
import type { NetworkCardItem } from '@/services/api/pos/overview';
import type { GoalStatusResult } from '../utils/goalStatus';
import StatusBadge from './StatusBadge';

type PlanStatusBadgeProps = {
  goal: GoalStatusResult | null;
  monthPlanPercent: NetworkCardItem['monthPlanFulfillmentPercent'];
};

const PlanStatusBadge: React.FC<PlanStatusBadgeProps> = ({
  goal,
  monthPlanPercent,
}) => {
  const { t } = useTranslation();

  if (goal) {
    return (
      <StatusBadge
        status={goal.status}
        color={goal.color}
        bgColor={goal.bgColor}
      />
    );
  }

  return monthPlanPercent === null ? (
    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-text02 whitespace-nowrap">
      {t('posOverview.planNotSet')}
    </span>
  ) : null;
};

export default PlanStatusBadge;
