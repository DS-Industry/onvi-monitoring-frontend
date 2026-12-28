import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/config/i18n';
import type { NetworkCardItem } from '@/services/api/pos/overview';
import StationCard from './StationCard';

const renderCard = (
  plan: Pick<
    NetworkCardItem,
    'planFulfillmentPercent' | 'monthPlanFulfillmentPercent'
  >
) =>
  render(
    <StationCard
      item={{
        id: 1,
        name: 'Мойка',
        city: 'Воронеж',
        carsWashed: 5,
        revenue: 1000,
        ...plan,
      }}
      dateStart="2026-01-01"
      dateEnd="2026-01-31"
      onClick={() => undefined}
    />
  );

describe('StationCard plan', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
  });

  it('says the plan is not set instead of showing a percent', () => {
    const { container } = renderCard({
      planFulfillmentPercent: null,
      monthPlanFulfillmentPercent: null,
    });

    expect(screen.getByText('План не задан')).toBeInTheDocument();
    expect(screen.queryByText('В норме')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent('%');
  });

  it('shows the percents and the status when there is a plan', () => {
    const { container } = renderCard({
      planFulfillmentPercent: 100,
      monthPlanFulfillmentPercent: 97,
    });

    expect(screen.getByText('В норме')).toBeInTheDocument();
    expect(container).toHaveTextContent('97');
    expect(screen.queryByText('План не задан')).not.toBeInTheDocument();
  });

  it('does not claim a missing plan when only the period share is empty', () => {
    renderCard({
      planFulfillmentPercent: null,
      monthPlanFulfillmentPercent: 97,
    });

    expect(screen.queryByText('План не задан')).not.toBeInTheDocument();
  });
});
