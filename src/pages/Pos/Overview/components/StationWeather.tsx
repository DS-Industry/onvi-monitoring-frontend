import React from 'react';
import { useTranslation } from 'react-i18next';
import { CloudOutlined } from '@ant-design/icons';
import type { WeatherItem } from '@/services/api/pos/overview';
import WeatherIcon from './WeatherIcon';

type StationWeatherProps = {
  weather?: WeatherItem;
};

const formatTemperature = (value: number) => (value > 0 ? `+${value}` : value);

const StationWeather: React.FC<StationWeatherProps> = ({ weather }) => {
  const { t } = useTranslation();

  if (!weather) {
    return (
      <div className="flex h-7 items-center gap-1.5 text-xs text-text02">
        <CloudOutlined className="text-base" />
        <span>—</span>
      </div>
    );
  }

  return (
    <div className="flex h-7 items-center gap-1.5">
      <WeatherIcon
        condition={weather.condition}
        isNight={weather.isNight}
        className="h-7 w-7 shrink-0"
      />
      <span className="text-base font-semibold text-text01">
        {formatTemperature(weather.temperature)}°
      </span>
      <span className="text-xs text-text02">
        {t(`posOverview.weather.${weather.condition}`)}
      </span>
    </div>
  );
};

export default StationWeather;
