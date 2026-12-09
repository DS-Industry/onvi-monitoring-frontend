import React from 'react';
import { Card } from 'antd';
import { useTranslation } from 'react-i18next';
import type { CampaignPosStat } from '@/services/api/marketing';
import { formatNumber, formatRub } from './analyticsFormat';

interface TopPosesCardProps {
  poses: CampaignPosStat[];
}

/** Car washes where the campaign is used most, with a bar per usage share. */
const TopPosesCard: React.FC<TopPosesCardProps> = ({ poses }) => {
  const { t } = useTranslation();
  const maxUsages = Math.max(1, ...poses.map(pos => pos.usages));

  return (
    <Card className="h-full shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingCampaigns.analytics.topPoses')}
      </h3>

      {poses.length === 0 ? (
        <p className="mt-4 text-sm text-text02">{t('marketingCampaigns.analytics.noUsages')}</p>
      ) : (
        <ul className="m-0 mt-4 list-none space-y-3 p-0">
          {poses.map(pos => (
            <li key={pos.posId}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-text01">{pos.posName}</span>
                <span className="shrink-0 text-text02">
                  {formatNumber(pos.usages)} · {formatRub(pos.revenue)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-borderFill">
                <div
                  className="h-full rounded-full bg-primary02"
                  style={{ width: `${(pos.usages / maxUsages) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

export default TopPosesCard;
