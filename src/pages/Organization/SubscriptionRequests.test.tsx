import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { SWRConfig } from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@/config/axiosConfig';
import i18n from '@/config/i18n';
import useUserStore, { User } from '@/config/store/userSlice';
import SubscriptionRequests from './SubscriptionRequests';

vi.mock('@/config/axiosConfig', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

const getOptions = () =>
  [...document.querySelectorAll('.ant-select-item-option-content')].map(
    el => el.textContent
  );

describe('SubscriptionRequests organization ID filter', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
    useUserStore.setState({ user: { organizationId: 7 } as User });
    vi.mocked(api.get)
      .mockReset()
      .mockImplementation(async (_url, config) => {
        const { page, size } = config?.params ?? {};
        // 45 is only on the second page
        const ids = page === 1 ? [123, 8, 123] : [45];
        return {
          data: {
            data: ids.map((organizationId, index) => ({
              id: page * 10 + index,
              organizationId,
              status: 'PENDING',
              requestedAt: '2026-12-01T00:00:00Z',
            })),
            total: 4,
            page,
            size,
            totalPages: 2,
            hasNext: page === 1,
            hasPrevious: page > 1,
          },
        };
      });
  });

  it('should find an organization by part of its ID and request its rows', async () => {
    const user = userEvent.setup();
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <MemoryRouter>
          <SubscriptionRequests />
        </MemoryRouter>
      </SWRConfig>
    );

    // the filter panel is collapsed by default
    await user.click(await screen.findByText(i18n.t('routes.expand')));
    const field = (
      await screen.findByText('ID организации', { selector: '.mb-1' })
    ).parentElement!;
    const combobox = within(field).getByRole('combobox');
    await user.click(combobox);
    await waitFor(() => expect(getOptions()).toEqual(['8', '45', '123']));

    await user.type(combobox, '23');
    await waitFor(() => expect(getOptions()).toEqual(['123']));
    await user.click(
      document.querySelector('.ant-select-item-option-content') as Element
    );

    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(expect.any(String), {
        params: expect.objectContaining({ organizationId: 123, page: 1 }),
      })
    );
  });
});
