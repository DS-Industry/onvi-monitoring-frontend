import React from 'react';
import type { WeatherItem } from '@/services/api/pos/overview';

type WeatherIconProps = {
  condition: WeatherItem['condition'];
  isNight: boolean;
  className?: string;
};

const SUN = '#FFB72B';
const MOON = '#7C8CF8';
const CLOUD = '#A9BCD3';
const DARK_CLOUD = '#7F93AD';
const RAIN = '#2F8CFF';
const SNOW = '#5CC3F5';
const BOLT = '#FFB72B';

const MOON_PATH = 'M20.5 14.6A8.6 8.6 0 1 1 11 3.5a7 7 0 0 0 9.5 11.1Z';

const Sun = () => (
  <g stroke={SUN} strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4.6" fill={SUN} stroke="none" />
    <path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
  </g>
);

const Moon = () => <path d={MOON_PATH} fill={MOON} />;

/** `y` lifts the cloud to leave room for what falls out of it. */
const Cloud = ({ color, y = 0 }: { color: string; y?: number }) => (
  <path
    transform={`translate(0 ${y})`}
    d="M7 20a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.02A4 4 0 0 1 17.5 20Z"
    fill={color}
  />
);

const renderShape = (condition: WeatherItem['condition'], isNight: boolean) => {
  switch (condition) {
    case 'Clear':
      return isNight ? <Moon /> : <Sun />;
    case 'Clouds':
      return (
        <>
          <g transform="translate(9.5 0.5) scale(0.58)">
            {isNight ? <Moon /> : <Sun />}
          </g>
          <Cloud color={CLOUD} />
        </>
      );
    case 'Rain':
      return (
        <>
          <Cloud color={DARK_CLOUD} y={-5} />
          <path
            d="M8 17.5 6.8 21M12.5 17.5 11.3 21M17 17.5 15.8 21"
            stroke={RAIN}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      );
    case 'Drizzle':
      return (
        <>
          <Cloud color={CLOUD} y={-5} />
          <g fill={RAIN}>
            <circle cx="8" cy="18" r="1.2" />
            <circle cx="12" cy="20.8" r="1.2" />
            <circle cx="16" cy="18" r="1.2" />
          </g>
        </>
      );
    case 'Thunderstorm':
      return (
        <>
          <Cloud color={DARK_CLOUD} y={-5} />
          <path d="M13.2 12.5 8.6 18.2h3l-1 4.3 4.8-6h-3.1Z" fill={BOLT} />
        </>
      );
    case 'Snow':
      return (
        <>
          <Cloud color={CLOUD} y={-5} />
          <path
            d="M8 17v4M6.3 18l3.4 2M9.7 18l-3.4 2M16 17v4M14.3 18l3.4 2M17.7 18l-3.4 2"
            stroke={SNOW}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </>
      );
    default:
      return (
        <path
          d="M5 7h11M8 11h12M4 15h12M8 19h10"
          stroke={CLOUD}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
  }
};

/** Decorative: the condition is always written next to it. */
const WeatherIcon: React.FC<WeatherIconProps> = ({
  condition,
  isNight,
  className,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
    data-weather={isNight ? `${condition}-night` : condition}
  >
    {renderShape(condition, isNight)}
  </svg>
);

export default WeatherIcon;
