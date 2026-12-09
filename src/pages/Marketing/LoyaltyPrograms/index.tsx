import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftOutlined,
  SettingOutlined,
  CarOutlined,
  FireOutlined,
  SyncOutlined,
  LineChartOutlined
} from '@ant-design/icons';
import { Skeleton } from 'antd';
import WizardStepsNav from '../components/WizardStepsNav';
import BasicData from './BasicData';
import BasicDataUpdate from './update/BasicDataUpdate';
import LevelsBonuses from './LevelsBonuses';
import Publications from './Publications';
import Stats from './Stats';
import useSWR from 'swr';
import { getLoyaltyProgramById, getTiers } from '@/services/api/marketing';
import { useUser } from '@/hooks/useUserStore';

import Participants from './Participants';


const LoyaltyPrograms: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentStep = (Number(searchParams.get('step')) || 1) - 1;

  const loyaltyProgramId = Number(searchParams.get('loyaltyProgramId'));

  const isUpdate = Boolean(searchParams.get('mode') === 'edit');
  const hasExistingProgram = isUpdate || Boolean(searchParams.get('loyaltyProgramId'));

  const { data: program, isValidating, isLoading, mutate } = useSWR(
    loyaltyProgramId ? [`get-loyalty-program-by-id`, loyaltyProgramId] : null,
    () => getLoyaltyProgramById(loyaltyProgramId),
    {
      revalidateOnFocus: false,
    }
  );

  const { data: tiersData, isLoading: tiersLoading } = useSWR(loyaltyProgramId ?
    [`get-tiers`, loyaltyProgramId] : null,
    () => getTiers({ programId: loyaltyProgramId || '*' }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
    }
  );

  const tiers = tiersData || [];


  const user = useUser()

  const isOwner = program?.ownerOrganizationId === user?.organizationId;

  const handleStepClick = (stepIndex: number) => {
    if (!isUpdate) return
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set('step', (stepIndex + 1).toString());
    setSearchParams(newSearchParams);
  };

  const steps = [
    {
      title: t('marketingLoyalty.basicData'),
      content: hasExistingProgram ? <BasicDataUpdate program={program} isLoading={isValidating || isLoading || tiersLoading} mutate={mutate} isEditable={isOwner} minLevels={tiers.length > 0 ? tiers.length : 1} /> : <BasicData isEditable={true} />,
      icon: <SettingOutlined />,
    },
    {
      title: t('marketingLoyalty.participants'),
      content: <Participants isEditable={isOwner} />,
      icon: <CarOutlined />,
    },
    {
      title: t('marketingLoyalty.levelsAndBonuses'),
      content: <LevelsBonuses program={program} isEditable={isOwner} />,
      icon: <FireOutlined />,
    },
    ...(isOwner || !isUpdate ? [{
      title: t('marketingLoyalty.publication'),
      content: <Publications program={program} loadingProgram={isValidating || isLoading} />,
      icon: <SyncOutlined />,
    }] : []),
    ...(isUpdate
      ? [{
        title: t('marketingLoyalty.stats'),
        content: program ? <Stats isEditable={isOwner} /> : null,
        icon: <LineChartOutlined />,
      }]
      : []),
  ];

  const shownStep =
    currentStep < steps.length || isLoading ? currentStep : steps.length - 1;

  return (
    <div className="pb-10">
      <div className="ml-12 md:ml-0 mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-8">
        <button
          type="button"
          className="flex w-fit items-center text-primary02 hover:text-primary02_Hover"
          onClick={() => navigate('/marketing/loyalty')}
        >
          <ArrowLeftOutlined />
          <span className="ms-2">{t('login.back')}</span>
        </button>
        <h1 className="m-0 min-w-0 truncate text-xl font-normal text-text01 sm:text-3xl">
          {isUpdate ? t('routes.viewLoyalty') : t('routes.createLoyalty')}
        </h1>
      </div>

      <div className="mx-auto max-w-6xl">
        {(isLoading || tiersLoading) && isUpdate ? (
          <div className="rounded-2xl border border-borderFill bg-white p-4">
            <Skeleton active paragraph={{ rows: 2 }} />
          </div>
        ) : (
          <WizardStepsNav
            steps={steps}
            current={shownStep}
            clickable={isUpdate}
            onChange={handleStepClick}
          />
        )}
        <div className="mt-4 rounded-2xl border border-borderFill bg-white p-4 sm:mt-6 sm:p-6 lg:p-8">
          {steps[shownStep]?.content ?? <Skeleton active paragraph={{ rows: 6 }} />}
        </div>
      </div>
    </div>
  );
};

export default LoyaltyPrograms;
