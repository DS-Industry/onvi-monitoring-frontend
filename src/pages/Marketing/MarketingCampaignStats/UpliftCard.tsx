import React from 'react';
import { Card } from 'antd';
import { useTranslation } from 'react-i18next';
import type { CampaignUplift } from '@/services/api/marketing';
import { formatNumber, formatRub } from './analyticsFormat';

interface UpliftCardProps {
  uplift: CampaignUplift;
}

const ChangeCell: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null) return <span className="text-text02">—</span>;
  const tone = value > 0 ? 'text-green-600' : value < 0 ? 'text-red-500' : 'text-text02';
  return <span className={`font-medium ${tone}`}>{`${value > 0 ? '+' : ''}${value}%`}</span>;
};

/** The same clients before and during the period. */
const UpliftCard: React.FC<UpliftCardProps> = ({ uplift }) => {
  const { t } = useTranslation();

  const rows = [
    {
      label: t('marketingCampaigns.averageCheck'),
      before: formatRub(uplift.before.averageOrderSum),
      during: formatRub(uplift.during.averageOrderSum),
      change: uplift.averageOrderSumChangePercent,
    },
    {
      label: t('marketingCampaigns.analytics.ordersPerClient'),
      before: formatNumber(uplift.before.ordersPerParticipant),
      during: formatNumber(uplift.during.ordersPerParticipant),
      change: uplift.ordersPerParticipantChangePercent,
    },
  ];

  return (
    <Card className="h-full shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingCampaigns.analytics.uplift')}
      </h3>
      <p className="mb-0 mt-1 text-xs text-text02">
        {t('marketingCampaigns.analytics.upliftHint')}
      </p>

      {uplift.participants === 0 ? (
        <p className="mt-4 text-sm text-text02">{t('marketingCampaigns.analytics.noUsages')}</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[320px] text-sm">
            <thead>
              <tr className="text-left text-xs text-text02">
                <th className="pb-2 font-normal" />
                <th className="pb-2 font-normal">{t('marketingCampaigns.analytics.before')}</th>
                <th className="pb-2 font-normal">{t('marketingCampaigns.analytics.during')}</th>
                <th className="pb-2 font-normal">{t('marketingCampaigns.analytics.change')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.label} className="border-t border-borderFill">
                  <td className="py-3 pr-3 text-text01">{row.label}</td>
                  <td className="py-3 pr-3 text-text02">{row.before}</td>
                  <td className="py-3 pr-3 font-semibold text-text01">{row.during}</td>
                  <td className="py-3">
                    <ChangeCell value={row.change} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

export default UpliftCard;
