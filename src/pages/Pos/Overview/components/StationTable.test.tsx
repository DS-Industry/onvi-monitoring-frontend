import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/config/i18n';
import type { NetworkCardItem } from '@/services/api/pos/overview';
import StationTable from './StationTable';

const items: NetworkCardItem[] = [
  {
    id: 1,
    name: 'Мойка с планом',
    city: 'Воронеж',
    carsWashed: 5,
    revenue: 1000,
    planFulfillmentPercent: 100,
    monthPlanFulfillmentPercent: 97,
  },
  {
    id: 2,
    name: 'Мойка без плана',
    city: '',
    carsWashed: 0,
    revenue: 0,
    planFulfillmentPercent: null,
    monthPlanFulfillmentPercent: null,
  },
];

describe('StationTable', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
  });

  it('shows the same statuses as the cards and opens a wash once', () => {
    const onOpen = vi.fn();
    render(
      <StationTable
        items={items}
        weatherByPos={new Map()}
        dateStart="2026-01-01"
        dateEnd="2026-01-31"
        onOpen={onOpen}
      />
    );

    expect(screen.getByText('В норме')).toBeInTheDocument();
    expect(screen.getByText('План не задан')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Мойка без плана'));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(items[1]);
  });
});
