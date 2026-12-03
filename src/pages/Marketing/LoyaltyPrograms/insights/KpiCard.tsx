import React from 'react';
import { Card, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import TrendBadge from '@/pages/Marketing/MarketingCampaignStats/TrendBadge';

export interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  note?: string;
  /** Change against the previous period; omitted when not compared. */
  changePercent?: number | null;
  /** Growth is bad for this metric (costs, burned points). */
  invertTrend?: boolean;
}

/** One number with its label, an optional hint, note and trend. */
const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  hint,
  note,
  changePercent,
  invertTrend,
}) => {
  const { t } = useTranslation();

  return (
    <Card className="h-full shadow-md" styles={{ body: { padding: 16 } }}>
      <div className="flex items-center gap-1 text-xs font-medium text-gray-500 sm:text-sm">
        <span>{label}</span>
        {hint && (
          <Tooltip title={hint}>
            <InfoCircleOutlined className="text-xs text-base03" />
          </Tooltip>
        )}
      </div>
      <div className="mt-1 break-words text-xl font-bold text-text01 sm:text-2xl">{value}</div>
      {note && <div className="mt-1 text-xs text-text02">{note}</div>}
      {changePercent !== undefined && (
        <TrendBadge
          changePercent={changePercent}
          invert={invertTrend}
          vsPreviousPeriodLabel={t('marketingCampaigns.vsPreviousPeriod')}
        />
      )}
    </Card>
  );
};

export default KpiCard;
