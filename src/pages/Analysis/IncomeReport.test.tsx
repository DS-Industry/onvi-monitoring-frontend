import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { SWRConfig } from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@/config/axiosConfig';
import i18n from '@/config/i18n';
import useUserStore, { User } from '@/config/store/userSlice';
import IncomeReport from './IncomeReport';

vi.mock('@/config/axiosConfig', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('@/components/context/useContext', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const date = [
  { name: 'startDate', type: 'date', description: 'Период с' },
  { name: 'endDate', type: 'date', description: 'по' },
];
const yearMonth = {
  name: 'yearMonth',
  type: 'dateYearMonth',
  required: 'True',
  description: 'Расчетный месяц',
};
const region = {
  name: 'placementId',
  type: 'selectListPlacement',
  required: 'False',
  description: 'Город',
};
const organization = {
  name: 'organizationId',
  type: 'selectListOrg',
  description: 'Организация',
};
const pos = {
  name: 'posId',
  type: 'selectListPos',
  required: 'False',
  description: 'Автомойка',
};

// parameters of the production report templates
const REGION_REPORTS = [
  { id: 2, name: 'Инкассация за период', params: [yearMonth, region, pos] },
  {
    id: 4,
    name: 'Расчет заработной платы по АМС',
    params: [...date, region, pos],
  },
  { id: 5, name: 'Расчет с партнерами', params: [yearMonth, region, pos] },
  { id: 8, name: 'Зачисления', params: [...date, region, pos] },
  {
    id: 9,
    name: 'Расчет заработной платы по работникам',
    params: [yearMonth, region, pos],
  },
  {
    id: 10,
    name: 'Зачисления, Детализация',
    params: [...date, region, { ...pos, required: undefined }],
  },
  { id: 12, name: 'Доля лояльности', params: [...date, region, pos] },
  { id: 13, name: 'Расчет План/Факта', params: [...date, region, pos] },
  { id: 14, name: 'Маркетинговые показатели', params: [...date, region, pos] },
  {
    id: 15,
    name: 'Простой устройств',
    params: [
      ...date,
      region,
      pos,
      {
        name: 'downtimeType',
        type: 'selectListDeviceDowntimeType',
        required: 'False',
        description: 'Тип простоя',
      },
      {
        name: 'minDowntimeHours',
        type: 'number',
        required: 'False',
        description: 'Мин. простой, ч (по умолчанию 12)',
      },
    ],
  },
  { id: 16, name: 'Зачисления по дням', params: [...date, region, pos] },
];

const ORGANIZATION_REPORTS = [
  {
    id: 3,
    name: 'Касса менеджера (период / недостача)',
    params: [
      { name: 'dateYearMonth', type: 'dateYearMonth', description: 'Месяц' },
      organization,
      {
        name: 'managerId',
        type: 'selectListManager',
        required: 'False',
        description: 'Менеджер',
      },
    ],
  },
  { id: 6, name: 'Операции по Юр лицам', params: [...date, organization] },
  {
    id: 11,
    name: 'Касса АМС (период / недостача)',
    params: [...date, organization, pos],
  },
];

type Report = { id: number; name: string; params: object[] };

const renderReport = async (report: Report) => {
  vi.mocked(api.get).mockImplementation(async (url: string) => {
    if (url === `user/report/${report.id}`) {
      return { data: { ...report, params: { params: report.params } } };
    }
    if (url.includes('organization/filter')) {
      return {
        data: [
          { id: 7, name: 'ООО Чистый Кузов' },
          { id: 8, name: 'ИП Петров' },
        ],
      };
    }
    if (url.includes('placement')) {
      return {
        data: [
          { id: 1, region: 'Воронежская область' },
          { id: 2, region: 'Краснодарский край' },
        ],
      };
    }
    return { data: [] };
  });

  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MemoryRouter initialEntries={[`/analysis/report?id=${report.id}`]}>
        <IncomeReport />
      </MemoryRouter>
    </SWRConfig>
  );
  await screen.findByText(report.name);
};

const getField = (label: string) =>
  screen.getByText(label, { selector: '.text-text02' }).parentElement!;

const getOptions = () =>
  [...document.querySelectorAll('.ant-select-item-option-content')].map(
    el => el.textContent
  );

const expectSearch = async (label: string, input: string, option: string) => {
  const user = userEvent.setup();
  const combobox = within(getField(label)).getByRole('combobox');
  await user.click(combobox);
  await waitFor(() => expect(getOptions()).toHaveLength(2));
  await user.type(combobox, input);
  await waitFor(() => expect(getOptions()).toEqual([option]));
  await user.click(
    document.querySelector('.ant-select-item-option-content') as Element
  );
  await waitFor(() =>
    expect(
      getField(label).querySelector('.ant-select-selection-item')?.textContent
    ).toBe(option)
  );
};

const month = `${new Date().getFullYear()}-04`;

const pickMonth = async (label: string) => {
  await userEvent.click(within(getField(label)).getByRole('textbox'));
  await userEvent.click(await screen.findByTitle(month));
};

describe('IncomeReport filters', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset().mockResolvedValue({ data: {} });
    useUserStore.setState({ user: { organizationId: 7 } as User });
  });

  it.each(REGION_REPORTS)(
    'should label the region filter and find a region by part of its name in any case: $name',
    async report => {
      await renderReport(report);
      expect(screen.queryByText('Город')).toBeNull();
      await expectSearch('Регион', 'ДАРСК', 'Краснодарский край');
    }
  );

  it.each(ORGANIZATION_REPORTS)(
    'should find an organization by part of its name in any case: $name',
    async report => {
      await renderReport(report);
      await expectSearch('Организация', 'чистый', 'ООО Чистый Кузов');
    }
  );

  it('should submit the id of the region found by search', async () => {
    await renderReport(REGION_REPORTS[0]);
    await pickMonth('Расчетный месяц');
    await expectSearch('Регион', 'красно', 'Краснодарский край');
    await userEvent.click(
      screen.getByRole('button', { name: 'Сгенерировать' })
    );
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith('user/report/apply/2', {
        yearMonth: month,
        placementId: 2,
        posId: null,
      })
    );
  });

  it('should submit the id of the organization found by search', async () => {
    await renderReport(ORGANIZATION_REPORTS[0]);
    await pickMonth('Месяц');
    await expectSearch('Организация', 'КУЗОВ', 'ООО Чистый Кузов');
    await userEvent.click(
      screen.getByRole('button', { name: 'Сгенерировать' })
    );
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith('user/report/apply/3', {
        dateYearMonth: month,
        organizationId: 7,
        managerId: null,
      })
    );
  });
});
