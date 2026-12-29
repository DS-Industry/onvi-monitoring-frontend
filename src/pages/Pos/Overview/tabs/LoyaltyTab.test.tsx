import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { SWRConfig } from 'swr';
import i18n from '@/config/i18n';
import {
  getLoyaltyTable,
  getStationLoyaltyCampaigns,
  getStationLoyaltyComposition,
  getStationLoyaltySummary,
  LoyaltyCompositionItem,
  LoyaltyCompositionResponse,
} from '@/services/api/pos/overview';
import { OverviewCurrencyProvider } from '../hooks/OverviewCurrencyContext';
import LoyaltyTab from './LoyaltyTab';

const { usePermissions } = vi.hoisted(() => ({ usePermissions: vi.fn() }));

vi.mock('@/hooks/useAuthStore', () => ({ usePermissions }));

vi.mock('../components/PeriodToggle', () => ({
  default: () => <div>period</div>,
}));

vi.mock('@/pages/Equipment/charts/ChartPanel', () => ({
  default: ({ labels, series }: { labels: string[]; series: unknown }) => (
    <div data-testid="chart">{JSON.stringify({ labels, series })}</div>
  ),
}));

vi.mock('@/hooks/useUserStore', () => ({
  useUser: () => ({ organizationId: 1 }),
}));

vi.mock('@/services/api/pos/overview', () => ({
  getLoyaltyTable: vi.fn(),
  getStationLoyaltyCampaigns: vi.fn(),
  getStationLoyaltyComposition: vi.fn(),
  getStationLoyaltySummary: vi.fn(),
}));

const renderTab = (
  items: LoyaltyCompositionItem[],
  points: LoyaltyCompositionResponse['points'] = []
) => {
  vi.mocked(getStationLoyaltyCampaigns).mockResolvedValue({
    items: [{ id: 1, name: 'Скидка', launchDate: '2026-12-01', endDate: null }],
  });
  vi.mocked(getStationLoyaltyComposition).mockResolvedValue({ items, points });
  vi.mocked(getStationLoyaltySummary).mockResolvedValue({
    totalSum: items.reduce((total, item) => total + item.sum, 0),
    operationsCount: 1,
    averageCheck: 1,
    sharePercent: 12.5,
    onviBonusPurchasedSum: 70,
  });
  vi.mocked(getLoyaltyTable).mockResolvedValue({
    items: [
      {
        posId: 294,
        name: 'Мойка 1',
        city: 'Москва',
        onviBonusPurchasedSum: 70,
      },
    ],
    totalCount: 1,
  });

  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MemoryRouter>
        <OverviewCurrencyProvider
          value={{
            isConversionActive: false,
            conversionRate: undefined,
            sourceCurrencyCode: 'RUB',
            displayCurrencyCode: 'RUB',
            displayCurrencySymbol: 'RUB',
            targetCurrencyOptions: [],
            targetCurrencyId: undefined,
            convert: value => value,
          }}
        >
          <LoyaltyTab posId={294} dateStart="2026-01-01" dateEnd="2026-12-24" />
        </OverviewCurrencyProvider>
      </MemoryRouter>
    </SWRConfig>
  );
};

describe('LoyaltyTab composition', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
    vi.mocked(getStationLoyaltyCampaigns).mockClear();
    usePermissions.mockReturnValue([{ action: 'read', subject: 'LTYProgram' }]);
  });

  it('shows only the types that had deposits', async () => {
    renderTab([
      { type: 'LOCAL_LOYALTY', sum: 3658 },
      { type: 'ONVI', sum: 118 },
    ]);

    expect(await screen.findByText('Карты лояльности')).toBeInTheDocument();
    expect(screen.getByText('ONVI')).toBeInTheDocument();
    expect(screen.queryByText('Яндекс')).not.toBeInTheDocument();
    expect(screen.queryByText('Сумма по юр. лицам')).not.toBeInTheDocument();
  });

  it('shows a new type without frontend changes', async () => {
    const { container } = renderTab([
      { type: 'ONVI', sum: 600 },
      { type: 'OPTI', name: 'Мобильное приложение Opti', sum: 200 },
      { type: 'NEWAPP', name: 'Новое приложение', sum: 150 },
      { type: 'NO_NAME', sum: 50 },
    ]);

    expect(await screen.findByText('Новое приложение')).toBeInTheDocument();
    expect(screen.getByText('OPTI')).toBeInTheDocument();
    expect(screen.getByText('NO_NAME')).toBeInTheDocument();

    const bars = [...container.querySelectorAll<HTMLElement>('[title]')];
    expect(bars.map(bar => bar.style.width)).toEqual([
      '60%',
      '20%',
      '15%',
      '5%',
    ]);
    expect(new Set(bars.map(bar => bar.style.backgroundColor)).size).toBe(4);
  });

  it('shows the share, daily revenue by type and active campaigns', async () => {
    renderTab(
      [
        { type: 'ONVI', sum: 300 },
        { type: 'YANDEX', sum: 50 },
      ],
      [
        {
          date: '2026-07-01T00:00:00.000Z',
          items: [{ type: 'ONVI', sum: 100 }],
        },
        {
          date: '2026-07-02T00:00:00.000Z',
          items: [
            { type: 'ONVI', sum: 200 },
            { type: 'YANDEX', sum: 50 },
          ],
        },
      ]
    );

    expect(await screen.findByText('12,50%')).toBeInTheDocument();
    expect(await screen.findByText('Скидка')).toBeInTheDocument();
    const chart = JSON.parse(screen.getByTestId('chart').textContent!);
    expect(chart.labels).toEqual(['01.07.2026', '02.07.2026']);
    expect(chart.series.map((item: { data: number[] }) => item.data)).toEqual([
      [100, 200],
      [0, 50],
    ]);
  });

  it('links a campaign to its page only when the user may open it', async () => {
    usePermissions.mockReturnValue([
      { action: 'read', subject: 'LTYProgram' },
      { action: 'update', subject: 'LTYProgram' },
    ]);
    const { unmount } = renderTab([]);
    expect(await screen.findByRole('link', { name: 'Скидка' })).toHaveAttribute(
      'href',
      '/marketing/campaign/1'
    );
    unmount();

    usePermissions.mockReturnValue([{ action: 'read', subject: 'LTYProgram' }]);
    renderTab([]);
    expect(await screen.findByText('Скидка')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Скидка' })
    ).not.toBeInTheDocument();
  });

  it('hides campaigns without the loyalty permission', async () => {
    usePermissions.mockReturnValue([{ action: 'read', subject: 'Pos' }]);
    renderTab([{ type: 'ONVI', sum: 300 }]);

    expect(await screen.findByText('12,50%')).toBeInTheDocument();
    expect(
      screen.queryByText(i18n.t('posOverview.activeCampaigns'))
    ).not.toBeInTheDocument();
    expect(getStationLoyaltyCampaigns).not.toHaveBeenCalled();
  });

  it('shows the empty state when there were no deposits', async () => {
    renderTab([]);

    expect(await screen.findByText(i18n.t('table.noData'))).toBeInTheDocument();
  });

  it('shows purchased ONVI points for this wash', async () => {
    renderTab([{ type: 'ONVI', sum: 300 }]);

    expect(
      await screen.findByText(i18n.t('posOverview.onviPurchasedPoints'))
    ).toBeInTheDocument();
    expect(screen.getByText('70')).toBeInTheDocument();
  });
});
