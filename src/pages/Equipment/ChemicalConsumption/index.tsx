import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import {
  ConsumablesType,
  PosChemistryProduction,
  getChemicalReport,
} from '@/services/api/equipment';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { Table } from 'antd';
import { formatNumber } from '@/utils/tableUnits';
import { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import {
  parseTimeToSeconds,
  formatSecondsToTime,
  formatTimeDisplay
} from '@/utils/timeFormatter';

import ChemistryCharts from '../charts/ChemistryCharts';
import MiniChart from './MiniChart';
import ChartModal from './ChartModal';
import MiniChartLevel from './MiniChartLevel';
import ChartModalLevel from './ChartModalLevel';

interface TableRow {
  period: string;
  [key: string]: string;
}

type LevelChartPoint = {
  date: string;
  value: number;
  missedReport?: boolean;
};

interface ExpandedData {
  category: string;
  fact: number | null;
  time: string | number;
  recalculated: number | null;
  chartDataFact?: { period: string; value: number }[];
  chartDataRecalculated?: { period: string; value: number }[];
  levelChartData?: LevelChartPoint[];
  addChartData?: { date: string; value: number }[];
  drainChartData?: { date: string; value: number }[];
}

const chemicalNameMap: Record<ConsumablesType, string> = {
  [ConsumablesType.SOAP]: 'Вода + шампунь',
  [ConsumablesType.PRESOAK]: 'Активная химия',
  [ConsumablesType.TIRE]: 'Мойка дисков',
  [ConsumablesType.BRUSH]: 'Щетка + пена',
  [ConsumablesType.WAX]: 'Воск + защита',
  [ConsumablesType.TPOWER]: 'T-POWER',
  [ConsumablesType.SPARE_EQUIPMENT]: 'Запчасти',
  [ConsumablesType.SALT]: 'Соль',
};

const suffixMap = {
  fact: 'факт',
  time: 'время',
  recalc: 'пересчет',
};

const usedChemicalTypes: ConsumablesType[] = [
  ConsumablesType.SOAP,
  ConsumablesType.PRESOAK,
  ConsumablesType.TIRE,
  ConsumablesType.BRUSH,
  ConsumablesType.WAX,
  ConsumablesType.TPOWER,
];

const transformDataToTableRows = (data: PosChemistryProduction[]): TableRow[] => {
  return data.map(task => {
    const row: TableRow = { period: task.period };
    task.techRateInfos.forEach(info => {
      const code = info.code as ConsumablesType;
      const name = chemicalNameMap[code];
      if (name) {
        row[`${name}, ${suffixMap.fact}`] = info.spent;
        row[`${name}, ${suffixMap.time}`] = info.time;
        row[`${name}, ${suffixMap.recalc}`] = info.recalculation;
      }
    });

    return row;
  });
};

const parseValueToNumber = (value: string | number | undefined): number => {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const num = parseFloat(value.replace(',', '.'));
    return isNaN(num) ? 0 : num;
  }
  return 0;
};

const parseMetricValue = (
  value: string | number | undefined
): number | null => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const num = parseFloat(value.replace(',', '.'));
  return Number.isFinite(num) ? num : null;
};

const formatMetricValue = (
  value: number | null,
  noData: string,
  type: 'number' | 'double' = 'number'
): string => (value === null ? noData : formatNumber(value, type));

const ChemicalConsumption: React.FC = () => {
  const today = dayjs().toDate();
  const formattedDate = today.toISOString().slice(0, 10);
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const posId = searchParams.get('posId') || '*';
  const dateStart = searchParams.get('dateStart') || `${formattedDate}T00:00`;
  const dateEnd = searchParams.get('dateEnd') || `${formattedDate}T23:59`;

  const cityParam = Number(searchParams.get('city')) || '*';

  const filterParams = {
    dateStart,
    dateEnd,
    posId: posId || '*',
    placementId: cityParam,
  };

  const swrKey =
    posId !== '*'
      ? `chemical-report-${filterParams.dateStart}-${filterParams.dateEnd}-${filterParams.posId}-${filterParams.placementId}`
      : null;

  const { data: reportData, isLoading: chemicalLoading } = useSWR(
    swrKey,
    () => getChemicalReport(filterParams),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    }
  );

  const productions = reportData?.posChemistryProductions ?? [];
  const chemistryAddLevels = reportData?.chemistryAddLevels ?? [];
  const tableRows = transformDataToTableRows(productions);

  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedChartData, setSelectedChartData] = useState<{
    category: string;
    dataFact: { period: string; value: number }[];
    dataRecalculated: { period: string; value: number }[];
  } | null>(null);

  const [levelModalVisible, setLevelModalVisible] = useState(false);
  const [selectedLevelData, setSelectedLevelData] = useState<{
    category: string;
    data: {
    date: string;
    value: number;
    missedReport?: boolean;
  }[];
    dataAdd: { date: string; value: number }[];
    dataDrain: { date: string; value: number }[];
  } | null>(null);

  useEffect(() => {
    setExpandedRowKeys([]);
  }, [productions]);

  const getChartDataForCategory = (categoryKey: string, type: 'fact' | 'recalculated') => {
    if (!tableRows || tableRows.length === 0) return [];
    const dataKey = type === 'fact' ? suffixMap.fact : suffixMap.recalc;
    return tableRows
      .filter(row => row.period)
      .map(row => ({
        period: row.period,
        value: parseValueToNumber(row[`${categoryKey}, ${dataKey}`]),
      }))
      .filter(item => !isNaN(item.value) && item.value !== null);
  };

  const getLevelChartData = (
    code: ConsumablesType
  ): {
    levelData: LevelChartPoint[];
    addData: { date: string; value: number }[];
    drainData: { date: string; value: number }[];
  } => {
    const datesForCode = chemistryAddLevels
      .filter(item => item.code === code)
      .sort(
        (a, b) =>
          dayjs(a.techTaskDate).valueOf() -
          dayjs(b.techTaskDate).valueOf()
      );

    if (!datesForCode.length) {
      return {
        levelData: [],
        addData: [],
        drainData: [],
      };
    }

    const startDate = dayjs(datesForCode[0].techTaskDate).startOf('day');
    const endDate = dayjs(
      datesForCode[datesForCode.length - 1].techTaskDate
    ).startOf('day');

    const allDates: string[] = [];

    let current = startDate;

    while (
      current.isBefore(endDate) ||
      current.isSame(endDate)
    ) {
      allDates.push(current.format('YYYY-MM-DD'));
      current = current.add(1, 'day');
    }

    const codeData = chemistryAddLevels
      .filter(
        item =>
          item.code === code &&
          item.level !== null
      )
      .sort(
        (a, b) =>
          dayjs(a.techTaskDate).valueOf() -
          dayjs(b.techTaskDate).valueOf()
      );

    const dataMap = new Map(
      codeData.map(item => [
        dayjs(item.techTaskDate).format('YYYY-MM-DD'),
        item,
      ])
    );

    const levelData: LevelChartPoint[] = [];

    const addData: { date: string; value: number }[] = [];
    const drainData: { date: string; value: number }[] = [];

    let lastKnownLevel: number | null = null;

    allDates.forEach(dateKey => {
      const item = dataMap.get(dateKey);

      if (item) {
        lastKnownLevel = item.level;

        levelData.push({
          date: dayjs(item.techTaskDate).format(
            'DD.MM.YYYY HH:mm'
          ),
          value: item.level!,
        });

        addData.push({
          date: dayjs(item.techTaskDate).format(
            'DD.MM.YYYY HH:mm'
          ),
          value: item.add ?? 0,
        });

        drainData.push({
          date: dayjs(item.techTaskDate).format(
            'DD.MM.YYYY HH:mm'
          ),
          value: item.drain ?? 0,
        });

        return;
      }

      if (lastKnownLevel !== null) {
        const date = dayjs(dateKey);

        levelData.push({
          date: date.format('DD.MM.YYYY HH:mm'),
          value: lastKnownLevel,
          missedReport: true,
        });

        addData.push({
          date: date.format('DD.MM.YYYY HH:mm'),
          value: 0,
        });

        drainData.push({
          date: date.format('DD.MM.YYYY HH:mm'),
          value: 0,
        });
      }
    });

    return {
      levelData,
      addData,
      drainData,
    };
  };

  const getExpandedDataForRow = (row: TableRow): ExpandedData[] => {
    return usedChemicalTypes.map(code => {
      const name = chemicalNameMap[code];
      return {
        category: t(`chemicalNames.${code}`, name),
        fact: parseMetricValue(row[`${name}, ${suffixMap.fact}`]),
        time: row[`${name}, ${suffixMap.time}`] || '—',
        recalculated: parseMetricValue(row[`${name}, ${suffixMap.recalc}`]),
      };
    });
  };

  const calculateTotals = () => {
    const totals: {
      [key in ConsumablesType]?: {
        fact: number | null;
        recalculated: number | null;
        timeSeconds: number;
      };
    } = {};
    usedChemicalTypes.forEach(code => {
      totals[code] = { fact: null, recalculated: null, timeSeconds: 0 };
    });
    tableRows.forEach(row => {
      usedChemicalTypes.forEach(code => {
        const name = chemicalNameMap[code];
        const fact = parseMetricValue(row[`${name}, ${suffixMap.fact}`]);
        const recalculated = parseMetricValue(row[`${name}, ${suffixMap.recalc}`]);
        if (fact !== null) {
          totals[code]!.fact = (totals[code]!.fact ?? 0) + fact;
        }
        if (recalculated !== null) {
          totals[code]!.recalculated =
            (totals[code]!.recalculated ?? 0) + recalculated;
        }
        const timeValue = row[`${name}, ${suffixMap.time}`];
        if (timeValue && timeValue !== '-' && timeValue !== '—' && timeValue !== '') {
          totals[code]!.timeSeconds += parseTimeToSeconds(timeValue);
        }
      });
    });
    return totals;
  };

  const totals = calculateTotals();

  const getTotalExpandedData = (): ExpandedData[] => {
    return usedChemicalTypes.map(code => {
      const name = chemicalNameMap[code];
      const chartDataFact = getChartDataForCategory(name, 'fact');
      const chartDataRecalculated = getChartDataForCategory(name, 'recalculated');
      const { levelData, addData, drainData } = getLevelChartData(code);
      return {
        category: t(`chemicalNames.${code}`, name),
        fact: totals[code]!.fact,
        time:
          formatSecondsToTime(totals[code]!.timeSeconds) === '-'
            ? '—'
            : formatSecondsToTime(totals[code]!.timeSeconds),
        recalculated: totals[code]!.recalculated,
        chartDataFact: chartDataFact.length > 0 ? chartDataFact : undefined,
        chartDataRecalculated: chartDataRecalculated.length > 0 ? chartDataRecalculated : undefined,
        levelChartData: levelData.length > 0 ? levelData : undefined,
        addChartData: addData.length > 0 ? addData : undefined,
        drainChartData: drainData.length > 0 ? drainData : undefined,
      };
    });
  };

  const mainColumns: ColumnsType<TableRow> = [
    {
      title: t('chemicalConsumption.period'),
      dataIndex: 'period',
      key: 'period',
      render: (text: string, record: any) => {
        if (record.key === 'total') {
          return <strong style={{ color: 'black', fontWeight: 'bold' }}>{t('finance.total')}</strong>;
        }
        return text || '—';
      },
    },
  ];

  const expandedColumnsPeriod: ColumnsType<ExpandedData> = [
    {
      title: t('chemicalConsumption.type'),
      dataIndex: 'category',
      key: 'category',
      width: 150,
      render: (value: string) => value || '—',
    },
    {
      title: t('chemicalConsumption.fact'),
      dataIndex: 'fact',
      key: 'fact',
      render: (value: number | null) =>
        formatMetricValue(value, t('chemicalConsumption.noData')),
      align: 'right',
      width: 120,
    },
    {
      title: t('chemicalConsumption.recalculation'),
      dataIndex: 'recalculated',
      key: 'recalculated',
      render: (value: number | null) =>
        formatMetricValue(
          value,
          t('chemicalConsumption.noData'),
          value !== null && value % 1 !== 0 ? 'double' : 'number'
        ),
      align: 'right',
      width: 120,
    },
    {
      title: t('chemicalConsumption.time'),
      dataIndex: 'time',
      key: 'time',
      render: (value: string | number) => {
        const formatted = formatTimeDisplay(value);
        return !formatted || formatted === '-' ? '—' : formatted;
      },
      align: 'right',
      width: 100,
    },
  ];

  const expandedColumnsTotal: ColumnsType<ExpandedData> = [
    {
      title: t('chemicalConsumption.type'),
      dataIndex: 'category',
      key: 'category',
      width: 150,
      render: (value: string) => value || '—',
    },
    {
      title: t('chemicalConsumption.fact'),
      dataIndex: 'fact',
      key: 'fact',
      render: (value: number | null) =>
        formatMetricValue(value, t('chemicalConsumption.noData')),
      align: 'right',
      width: 120,
    },
    {
      title: t('chemicalConsumption.recalculation'),
      dataIndex: 'recalculated',
      key: 'recalculated',
      render: (value: number | null) =>
        formatMetricValue(
          value,
          t('chemicalConsumption.noData'),
          value !== null && value % 1 !== 0 ? 'double' : 'number'
        ),
      align: 'right',
      width: 120,
    },
    {
      title: t('chemicalConsumption.time'),
      dataIndex: 'time',
      key: 'time',
      render: (value: string | number) => {
        const formatted = formatTimeDisplay(value);
        return !formatted || formatted === '-' ? '—' : formatted;
      },
      align: 'right',
      width: 100,
    },
    {
      title: t('chemicalConsumption.trend'),
      key: 'chart',
      align: 'center',
      width: 130,
      render: (_, record) => {
        if (record.chartDataFact && record.chartDataRecalculated) {
          return (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: '4px'
              }}
              onClick={() => {
                setSelectedChartData({
                  category: record.category,
                  dataFact: record.chartDataFact!,
                  dataRecalculated: record.chartDataRecalculated!
                });
                setModalVisible(true);
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f5f5f5';
                e.currentTarget.style.borderRadius = '4px';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <MiniChart
                dataFact={record.chartDataFact}
                dataRecalculated={record.chartDataRecalculated}
                width={110}
                height={32}
                isLarge={false}
              />
            </div>
          );
        }
        return (
          <div style={{ color: '#999', fontSize: '12px', textAlign: 'center' }}>
            {t('chemicalConsumption.noData')}
          </div>
        );
      },
    },
    {
      title: t('chemicalConsumption.chartLevelTitle'),
      key: 'levelChart',
      align: 'center',
      width: 130,
      render: (_, record) => {
        if (record.levelChartData && record.levelChartData.length > 0) {
          return (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: '4px',
              }}
              onClick={() => {
                setSelectedLevelData({
                  category: record.category,
                  data: record.levelChartData!,
                  dataAdd: record.addChartData || [],
                  dataDrain: record.drainChartData || [],
                });
                setLevelModalVisible(true);
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f5f5f5';
                e.currentTarget.style.borderRadius = '4px';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <MiniChartLevel
                data={record.levelChartData}
                dataAdd={record.addChartData}
                dataDrain={record.drainChartData}
                width={110}
                height={32}
                isLarge={false}
              />
            </div>
          );
        }
        return (
          <div style={{ color: '#999', fontSize: '12px', textAlign: 'center' }}>
            {t('chemicalConsumption.noData')}
          </div>
        );
      },
    },
  ];

  const expandedRowRender = (row: TableRow) => {
    const expandedData = getExpandedDataForRow(row);

    return (
      <div style={{ margin: 0, padding: '16px 40px' }}>
        <Table
          columns={expandedColumnsPeriod}
          dataSource={expandedData}
          rowKey="category"
          pagination={false}
          size="small"
          bordered
        />
      </div>
    );
  };

  const totalExpandedRowRender = () => {
    const totalExpandedData = getTotalExpandedData();

    return (
      <div style={{ margin: 0, padding: '16px 40px' }}>
        <Table
          columns={expandedColumnsTotal}
          dataSource={totalExpandedData}
          rowKey="category"
          pagination={false}
          size="small"
          bordered
        />
      </div>
    );
  };

  const allData = tableRows.length > 0
    ? [
        ...tableRows.map((row, index) => ({ ...row, key: `${row.period}-${index}` })),
        { period: t('finance.total'), key: 'total' }
      ]
    : tableRows.map((row, index) => ({ ...row, key: `${row.period}-${index}` }));

  const handleRowClick = (record: any) => {
    const key = record.key;
    if (expandedRowKeys.includes(key)) {
      setExpandedRowKeys(expandedRowKeys.filter(k => k !== key));
    } else {
      setExpandedRowKeys([...expandedRowKeys, key]);
    }
  };

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.chemical')}
          </span>
        </div>
      </div>
      <GeneralFilters
        count={tableRows.length}
        display={['city', 'pos', 'dateTime', 'reset', 'count']}
      />
      {productions.length > 0 ? (
        <div className="mt-8">
          <ChemistryCharts
            productions={productions}
            types={usedChemicalTypes.map(code => ({
              code,
              name: t(`chemicalNames.${code}`, chemicalNameMap[code]),
            }))}
          />
        </div>
      ) : null}
      <div className="mt-8">
        <Table
          dataSource={allData}
          columns={mainColumns}
          rowKey="key"
          pagination={false}
          loading={chemicalLoading}
          expandable={{
            expandedRowRender: (record) => {
              if (record.key === 'total') {
                return totalExpandedRowRender();
              }
              return expandedRowRender(record);
            },
            expandedRowKeys,
            onExpand: (expanded, record) => {
              const key = record.key as string;
              if (expanded) {
                setExpandedRowKeys([...expandedRowKeys, key]);
              } else {
                setExpandedRowKeys(expandedRowKeys.filter(k => k !== key));
              }
            },
            rowExpandable: () => true,
          }}
          onRow={(record) => ({
            onClick: () => handleRowClick(record),
            style: { cursor: 'pointer' },
          })}
        />
      </div>

      {selectedChartData && (
        <ChartModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          category={selectedChartData.category}
          dataFact={selectedChartData.dataFact}
          dataRecalculated={selectedChartData.dataRecalculated}
        />
      )}

      {selectedLevelData && (
        <ChartModalLevel
          visible={levelModalVisible}
          onClose={() => setLevelModalVisible(false)}
          category={selectedLevelData.category}
          data={selectedLevelData.data}
          dataAdd={selectedLevelData.dataAdd}
          dataDrain={selectedLevelData.dataDrain}
        />
      )}
    </>
  );
};

export default ChemicalConsumption;