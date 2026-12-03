import React from 'react';
import { Card, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { CampaignAudience } from '@/services/api/marketing';
import { formatNumber, formatPercent } from './analyticsFormat';

interface AudienceCardProps {
  audience: CampaignAudience;
}

/** New vs returning clients among the period's participants, and repeat use. */
const AudienceCard: React.FC<AudienceCardProps> = ({ audience }) => {
  const { t } = useTranslation();
  const total = audience.participants;
  const newWidth = total > 0 ? (audience.newParticipants / total) * 100 : 0;

  return (
    <Card className="h-full shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingCampaigns.analytics.audience')}
      </h3>

      {total === 0 ? (
        <p className="mt-4 text-sm text-text02">{t('marketingCampaigns.analytics.noUsages')}</p>
      ) : (
        <>
          <div
            className="mt-4 flex h-3 overflow-hidden rounded-full bg-borderFill"
            role="img"
            aria-label={`${t('marketingCampaigns.analytics.newClients')}: ${formatPercent(audience.newSharePercent)}`}
          >
            <div className="h-full bg-primary02" style={{ width: `${newWidth}%` }} />
            <div className="h-full flex-1 bg-[#BFFA00]" />
          </div>

          <dl className="m-0 mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-text02">
                <span className="inline-block h-2 w-2 rounded-full bg-primary02" />
                {t('marketingCampaigns.analytics.newClients')}
                <Tooltip title={t('marketingCampaigns.analytics.newClientsHint')}>
                  <InfoCircleOutlined className="text-base03" />
                </Tooltip>
              </dt>
              <dd className="m-0 mt-1 text-xl font-semibold text-text01">
                {formatNumber(audience.newParticipants)}
                <span className="ms-2 text-sm font-normal text-text02">
                  {formatPercent(audience.newSharePercent)}
                </span>
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-text02">
                <span className="inline-block h-2 w-2 rounded-full bg-[#BFFA00]" />
                {t('marketingCampaigns.analytics.returningClients')}
              </dt>
              <dd className="m-0 mt-1 text-xl font-semibold text-text01">
                {formatNumber(audience.returningParticipants)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-borderFill pt-4">
            <div className="text-xs text-text02">
              {t('marketingCampaigns.analytics.repeatRate')}
            </div>
            <div className="mt-1 text-xl font-semibold text-text01">
              {formatPercent(audience.repeatRatePercent)}
              <span className="ms-2 text-sm font-normal text-text02">
                {formatNumber(audience.repeatParticipants)} / {formatNumber(total)}
              </span>
            </div>
          </div>
        </>
      )}
    </Card>
  );
};

export default AudienceCard;
