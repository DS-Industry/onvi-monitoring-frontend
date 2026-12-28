import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export type ChartSeries = { label: string; data: number[]; color: string };

type ChartPanelProps = {
  title: string;
  labels: string[];
  /** Full text for the tooltip when the axis label is shortened. */
  tooltipTitles?: string[];
  series: ChartSeries[];
  emptyText: string;
  headerRight?: React.ReactNode;
  horizontal?: boolean;
  stacked?: boolean;
  /** The values are counts, so the axis has no fractions. */
  integer?: boolean;
};

const ChartPanel: React.FC<ChartPanelProps> = ({
  title,
  labels,
  tooltipTitles,
  series,
  emptyText,
  headerRight,
  horizontal = false,
  stacked = false,
  integer = false,
}) => {
  const valueAxis = {
    beginAtZero: true,
    stacked,
    ticks: integer ? { precision: 0 } : {},
  };
  const categoryAxis = { stacked, grid: { display: false } };

  const options: ChartOptions<'bar'> = {
    indexAxis: horizontal ? 'y' : 'x',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', display: series.length > 1 },
      // Registered globally by other pages.
      datalabels: { display: false },
      tooltip: {
        callbacks: {
          title: items => {
            const index = items[0]?.dataIndex;
            return index === undefined
              ? ''
              : (tooltipTitles?.[index] ?? labels[index]);
          },
        },
      },
    },
    scales: horizontal
      ? { x: valueAxis, y: categoryAxis }
      : { x: categoryAxis, y: valueAxis },
  };

  return (
    <div className="min-w-0 bg-white rounded-xl shadow-sm p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-base font-semibold text-text01">{title}</div>
        {headerRight}
      </div>
      {labels.length === 0 ? (
        <div className="py-4 text-text02">{emptyText}</div>
      ) : (
        <div
          className="relative"
          style={{
            height: horizontal ? Math.max(280, labels.length * 34 + 60) : 280,
          }}
        >
          <Bar
            options={options}
            data={{
              labels,
              datasets: series.map(item => ({
                label: item.label,
                data: item.data,
                backgroundColor: item.color,
                borderRadius: 4,
                maxBarThickness: 36,
              })),
            }}
          />
        </div>
      )}
    </div>
  );
};

export default ChartPanel;
