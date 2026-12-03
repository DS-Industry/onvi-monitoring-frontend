import React from 'react';
import { Card, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import type { ProgramRetentionCohort } from '@/services/api/marketing';
import { formatNumber, formatPercent } from '@/pages/Marketing/MarketingCampaignStats/analyticsFormat';

interface RetentionTableProps {
  cohorts: ProgramRetentionCohort[];
}

const cellColor = (value: number): string =>
  `rgba(11, 104, 225, ${(0.08 + 0.72 * Math.min(value, 100) / 100).toFixed(2)})`;

/** Monthly cohorts by first order and the share that came back later. */
const RetentionTable: React.FC<RetentionTableProps> = ({ cohorts }) => {
  const { t } = useTranslation();
  const months = cohorts[0]?.retainedPercent.length ?? 3;

  return (
    <Card className="shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingLoyalty.insights.retention')}
      </h3>
      <p className="mb-0 mt-1 text-xs text-text02">
        {t('marketingLoyalty.insights.retentionHint')}
      </p>

      {cohorts.length === 0 ? (
        <p className="mt-4 text-sm text-text02">{t('marketingLoyalty.insights.noData')}</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] border-separate border-spacing-1 text-sm">
            <thead>
              <tr className="text-left text-xs text-text02">
                <th className="font-normal">{t('marketingLoyalty.insights.cohort')}</th>
                <th className="text-right font-normal">{t('marketingLoyalty.insights.cohortSize')}</th>
                {Array.from({ length: months }, (_, i) => (
                  <th key={i} className="text-center font-normal">
                    {t('marketingLoyalty.insights.monthN', { n: i + 1 })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cohorts.map(cohort => (
                <tr key={cohort.cohort}>
                  <td className="whitespace-nowrap py-1 capitalize text-text01">
                    {dayjs(`${cohort.cohort}-01`).format('MMMM YYYY')}
                  </td>
                  <td className="py-1 text-right text-text02">{formatNumber(cohort.size)}</td>
                  {cohort.retainedPercent.map((value, i) =>
                    value === null ? (
                      <td key={i} className="rounded py-1 text-center text-base03">
                        <Tooltip title={t('marketingLoyalty.insights.notYet')}>…</Tooltip>
                      </td>
                    ) : (
                      <td
                        key={i}
                        className={`rounded py-1 text-center font-medium ${
                          value >= 45 ? 'text-white' : 'text-text01'
                        }`}
                        style={{ backgroundColor: cellColor(value) }}
                      >
                        {formatPercent(value)}
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

export default RetentionTable;
