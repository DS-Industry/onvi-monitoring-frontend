import React from 'react';
import { Card, Table, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import type { ProgramOrganizationStat } from '@/services/api/marketing';
import { formatNumber, formatRub } from '@/pages/Marketing/MarketingCampaignStats/analyticsFormat';

interface OrganizationsTableProps {
  rows: ProgramOrganizationStat[];
  isFullView: boolean;
}

/** Who sells to the program's clients, and who grants vs serves points. */
const OrganizationsTable: React.FC<OrganizationsTableProps> = ({ rows, isFullView }) => {
  const { t } = useTranslation();

  const columns: ColumnsType<ProgramOrganizationStat> = [
    {
      title: t('marketingLoyalty.insights.organization'),
      key: 'name',
      fixed: 'left',
      render: (_, row) =>
        row.isOthers ? (
          <span className="italic text-text02">{t('marketingLoyalty.insights.others')}</span>
        ) : (
          row.name
        ),
    },
    {
      title: t('marketingLoyalty.insights.orders'),
      dataIndex: 'orders',
      align: 'right',
      render: formatNumber,
    },
    {
      title: t('marketingLoyalty.insights.revenue'),
      dataIndex: 'revenue',
      align: 'right',
      render: formatRub,
    },
    {
      title: t('marketingLoyalty.insights.granted'),
      dataIndex: 'cashback',
      align: 'right',
      render: formatNumber,
    },
    {
      title: t('marketingLoyalty.insights.served'),
      dataIndex: 'paidWithPoints',
      align: 'right',
      render: formatNumber,
    },
    {
      title: (
        <span className="inline-flex items-center gap-1">
          {t('marketingLoyalty.insights.pointsBalance')}
          <Tooltip title={t('marketingLoyalty.insights.pointsBalanceHint')}>
            <InfoCircleOutlined className="text-xs text-base03" />
          </Tooltip>
        </span>
      ),
      dataIndex: 'pointsBalance',
      align: 'right',
      render: (value: number) => (
        <span
          className={
            value > 0 ? 'font-medium text-green-600' : value < 0 ? 'font-medium text-red-500' : ''
          }
        >
          {`${value > 0 ? '+' : ''}${formatNumber(value)}`}
        </span>
      ),
    },
  ];

  return (
    <Card className="shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingLoyalty.insights.organizations')}
      </h3>
      {!isFullView && (
        <p className="mb-0 mt-1 text-xs text-text02">{t('marketingLoyalty.insights.othersHint')}</p>
      )}
      <div className="mt-4">
        <Table
          rowKey={row => row.organizationId ?? 'others'}
          dataSource={rows}
          columns={columns}
          pagination={false}
          size="small"
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: t('marketingLoyalty.insights.noData') }}
        />
      </div>
    </Card>
  );
};

export default OrganizationsTable;
