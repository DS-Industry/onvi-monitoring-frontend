import React from 'react';
import { Card, Tooltip } from 'antd';
import { InfoCircleOutlined, FieldTimeOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { ProgramPointsLiability } from '@/services/api/marketing';
import { formatNumber } from '@/pages/Marketing/MarketingCampaignStats/analyticsFormat';

interface LiabilityCardProps {
  liability: ProgramPointsLiability;
}

const SEGMENTS: {
  key: keyof Pick<ProgramPointsLiability, 'purchased' | 'earned' | 'gifted' | 'legacy' | 'untracked'>;
  color: string;
}[] = [
  { key: 'purchased', color: '#0B68E1' },
  { key: 'earned', color: '#BFFA00' },
  { key: 'gifted', color: '#F5A524' },
  { key: 'legacy', color: '#9AA3B2' },
  { key: 'untracked', color: '#D9DDE3' },
];

/** Points clients hold now, where they came from and what expires soon. */
const LiabilityCard: React.FC<LiabilityCardProps> = ({ liability }) => {
  const { t } = useTranslation();
  const total = SEGMENTS.reduce((sum, segment) => sum + liability[segment.key], 0);
  const segments = SEGMENTS.filter(segment => liability[segment.key] > 0);

  return (
    <Card className="shadow-md" styles={{ body: { padding: 20 } }}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-1 text-sm font-medium text-gray-500">
            {t('marketingLoyalty.insights.balance')}
            <Tooltip title={t('marketingLoyalty.insights.balanceHint')}>
              <InfoCircleOutlined className="text-xs text-base03" />
            </Tooltip>
          </div>
          <div className="mt-1 text-3xl font-bold text-text01">
            {formatNumber(liability.balance)}
          </div>
        </div>

        {liability.expiringSoon > 0 && (
          <div className="flex items-start gap-2 rounded-lg bg-[#FFF7E6] px-3 py-2 text-sm">
            <FieldTimeOutlined className="mt-0.5 text-[#D46B08]" />
            <div>
              <div className="font-semibold text-text01">
                {formatNumber(liability.expiringSoon)}
              </div>
              <div className="text-xs text-text02">
                {t('marketingLoyalty.insights.expiringSoon', {
                  days: liability.expiryWindowDays,
                })}{' '}
                {t('marketingLoyalty.insights.expiringCards', {
                  count: liability.expiringSoonCards,
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {total > 0 && (
        <>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-borderFill">
            {segments.map(segment => (
              <div
                key={segment.key}
                className="h-full"
                style={{
                  width: `${(liability[segment.key] / total) * 100}%`,
                  backgroundColor: segment.color,
                }}
              />
            ))}
          </div>
          <dl className="m-0 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {segments.map(segment => (
              <div key={segment.key}>
                <dt className="flex items-center gap-1.5 text-xs text-text02">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: segment.color }}
                  />
                  {t(`marketingLoyalty.insights.${segment.key}`)}
                </dt>
                <dd className="m-0 mt-1 font-semibold text-text01">
                  {formatNumber(liability[segment.key])}
                  <span className="ms-1.5 text-xs font-normal text-text02">
                    {Math.round((liability[segment.key] / total) * 100)}%
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Card>
  );
};

export default LiabilityCard;
