import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/config/i18n';
import StationWeather from './StationWeather';

describe('StationWeather', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
  });

  it('shows temperature and condition', () => {
    const { container } = render(
      <StationWeather
        weather={{
          posId: 1,
          temperature: 4,
          condition: 'Rain',
          isNight: false,
        }}
      />
    );
    expect(container).toHaveTextContent('+4°Дождь');
  });

  it('shows a moon on a clear night', () => {
    const { container } = render(
      <StationWeather
        weather={{
          posId: 1,
          temperature: -3,
          condition: 'Clear',
          isNight: true,
        }}
      />
    );
    expect(container).toHaveTextContent('-3°Ясно');
    expect(
      container.querySelector('[data-weather="Clear-night"]')
    ).toBeInTheDocument();
  });

  it('shows a dash when weather is unknown', () => {
    const { container } = render(<StationWeather />);
    expect(container).toHaveTextContent('—');
  });
});
