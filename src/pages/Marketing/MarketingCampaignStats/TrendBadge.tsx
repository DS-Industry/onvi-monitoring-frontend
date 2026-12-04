import React from 'react';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';

interface TrendBadgeProps {
  changePercent: number | null;
  vsPreviousPeriodLabel: string;
  /** For costs: growth is drawn red, a drop green. */
  invert?: boolean;
}

/** Change against the previous period of the same length. Hidden when unknown. */
const TrendBadge: React.FC<TrendBadgeProps> = ({
  changePercent,
  vsPreviousPeriodLabel,
  invert = false,
}) => {
  if (changePercent === null || changePercent === 0) {
    return null;
  }

  const isUp = changePercent > 0;
  const isGood = invert ? !isUp : isUp;
  const Icon = isUp ? ArrowUpOutlined : ArrowDownOutlined;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span
        className={`flex items-center gap-1 text-sm font-medium ${
          isGood ? 'text-green-600' : 'text-red-500'
        }`}
      >
        <Icon />
        {`${isUp ? '+' : ''}${changePercent}%`}
      </span>
      <span className="text-xs text-text02">{vsPreviousPeriodLabel}</span>
    </div>
  );
};

export default TrendBadge;
