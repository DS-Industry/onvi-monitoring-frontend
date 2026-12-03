import React from 'react';
import { Card } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ProgramTierCardCount } from '@/services/api/marketing';
import { formatNumber } from '@/pages/Marketing/MarketingCampaignStats/analyticsFormat';

interface TiersCardProps {
  tiers: ProgramTierCardCount[];
}

/** How the program's cards are spread across tiers right now. */
const TiersCard: React.FC<TiersCardProps> = ({ tiers }) => {
  const { t } = useTranslation();
  const total = tiers.reduce((sum, tier) => sum + tier.cards, 0);

  return (
    <Card className="h-full shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingLoyalty.insights.tiers')}
      </h3>
      <ul className="m-0 mt-4 list-none space-y-3 p-0">
        {tiers.map(tier => {
          const share = total > 0 ? (tier.cards / total) * 100 : 0;
          return (
            <li key={tier.tierId}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-text01">{tier.name}</span>
                <span className="shrink-0 text-text02">
                  {formatNumber(tier.cards)} · {Math.round(share)}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-borderFill">
                <div className="h-full rounded-full bg-primary02" style={{ width: `${share}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

export default TiersCard;
