import React, { useEffect, useRef } from 'react';
import { Card, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import type { CampaignUsageHeatmap } from '@/services/api/marketing';

interface UsageHeatmapProps {
  heatmap: CampaignUsageHeatmap;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const HOUR_LABEL_STEP = 3;

/** Uses by weekday and hour, in the car wash local time. Darker is busier. */
const UsageHeatmap: React.FC<UsageHeatmapProps> = ({ heatmap }) => {
  const { t } = useTranslation();
  const weekdays = t('marketingCampaigns.analytics.weekdays', {
    returnObjects: true,
  }) as string[];

  const scrollRef = useRef<HTMLDivElement>(null);
  const peakHour = heatmap.cells.reduce(
    (peak, cell) => (cell.count > peak.count ? cell : peak),
    { hour: 0, count: -1 }
  ).hour;

  // On narrow screens the grid scrolls: bring the busiest hour into view.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || container.scrollWidth <= container.clientWidth) return;
    const hourWidth = container.scrollWidth / 25;
    container.scrollLeft = (peakHour + 1.5) * hourWidth - container.clientWidth / 2;
  }, [peakHour, heatmap.max]);

  const countAt = new Map(
    heatmap.cells.map(cell => [`${cell.weekday}:${cell.hour}`, cell.count])
  );

  const cellColor = (count: number): string => {
    if (count === 0 || heatmap.max === 0) return '#F1F2F4';
    const strength = 0.15 + 0.85 * (count / heatmap.max);
    return `rgba(11, 104, 225, ${strength.toFixed(2)})`;
  };

  return (
    <Card className="shadow-md" styles={{ body: { padding: 20 } }}>
      <h3 className="m-0 text-lg font-semibold text-text01">
        {t('marketingCampaigns.analytics.heatmap')}
      </h3>
      <p className="mb-0 mt-1 text-xs text-text02">
        {t('marketingCampaigns.analytics.heatmapHint')}
      </p>

      {heatmap.max === 0 ? (
        <p className="mt-4 text-sm text-text02">{t('marketingCampaigns.analytics.noUsages')}</p>
      ) : (
        <div ref={scrollRef} className="mt-4 overflow-x-auto pb-1">
          <div
            className="grid min-w-[560px] gap-[3px]"
            style={{ gridTemplateColumns: '32px repeat(24, minmax(0, 1fr))' }}
          >
            <div className="sticky left-0 z-10 bg-white" />
            {HOURS.map(hour => (
              <div key={`h-${hour}`} className="text-center text-[10px] text-text02">
                {hour % HOUR_LABEL_STEP === 0 ? hour : ''}
              </div>
            ))}

            {weekdays.map((day, index) => {
              const weekday = index + 1;
              return (
                <React.Fragment key={day}>
                  <div className="sticky left-0 z-10 flex items-center bg-white text-xs text-text02">
                    {day}
                  </div>
                  {HOURS.map(hour => {
                    const count = countAt.get(`${weekday}:${hour}`) ?? 0;
                    return (
                      <Tooltip
                        key={`${weekday}-${hour}`}
                        title={t('marketingCampaigns.analytics.heatmapCell', {
                          day,
                          hour,
                          count,
                        })}
                      >
                        <div
                          className="aspect-square rounded-[3px]"
                          style={{ backgroundColor: cellColor(count) }}
                          aria-label={`${day} ${hour}:00 — ${count}`}
                        />
                      </Tooltip>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
};

export default UsageHeatmap;
