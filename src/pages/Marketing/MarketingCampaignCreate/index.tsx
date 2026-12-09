import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftOutlined,
  SettingOutlined,
  CreditCardOutlined,
  CarOutlined,
  FireOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import BasicInformation from './steps/BasicInformationCreate';
import Terms from './steps/Terms';
import ExecutionType from './steps/ExecutionType';
import Promotion from './steps/Promotion';
import Geography from './steps/Geography';
import WizardStepsNav from '../components/WizardStepsNav';
import BasicInformationUpdate from './steps/BasicInformationUpdate';
import { getMarketingCampaignById, getLoyaltyProgramById } from '@/services/api/marketing';
import useSWR from 'swr';
import { useUser } from '@/hooks/useUserStore';

const MarketingCampaignCreate: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentStep = (Number(searchParams.get('step')) || 1) - 1;

  const user = useUser();

  const marketingCampaignId = Number(searchParams.get('marketingCampaignId'));

  const editMode = Boolean(searchParams.get('mode') === 'edit');
  const hasExistingCampaign = editMode || Boolean(searchParams.get('marketingCampaignId'));

  const {
    data: marketingCampaign,
    isValidating,
    isLoading,
    mutate,
  } = useSWR(
    marketingCampaignId
      ? [`get-marketing-campaign-by-id`, marketingCampaignId]
      : null,
    () => getMarketingCampaignById(marketingCampaignId),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const isHubPlus = marketingCampaign?.ltyProgramHubPlus ?? false;

  const ltyProgramId = marketingCampaign?.ltyProgramId;
  const { data: loyaltyProgram } = useSWR(
    ltyProgramId ? [`get-loyalty-program-by-id`, ltyProgramId] : null,
    () => getLoyaltyProgramById(ltyProgramId!),
    { revalidateOnFocus: false }
  );

  const isLoyaltyProgramOwner = Boolean(
    loyaltyProgram && user?.organizationId && loyaltyProgram.ownerOrganizationId === user.organizationId
  );

  const steps = useMemo(() => [
    {
      title: t('warehouse.basic'),
      content: hasExistingCampaign ? (
        <BasicInformationUpdate
          campaign={marketingCampaign}
          isLoading={isLoading || isValidating}
          mutate={mutate}
        />
      ) : (
        <BasicInformation />
      ),
      icon: <SettingOutlined />,
    },
    {
      title: t('marketingCampaigns.executionType'),
      content: <ExecutionType />,
      icon: <ThunderboltOutlined />,
    },
    {
      title: t('marketingCampaigns.terms'),
      content: <Terms />,
      icon: <CreditCardOutlined />,
    },
    // {
    //   title: t('marketingCampaigns.rewardValidityPeriod'),
    //   content: <RewardValidityPeriod />,
    //   icon: <CalendarOutlined />,
    // },
    ...(marketingCampaign?.ltyProgramId === Number(import.meta.env.VITE_ONVI_PROGRAM_ID) && isLoyaltyProgramOwner
      ? [
        {
          title: t('marketingCampaigns.promotion'),
          content: <Promotion campaign={marketingCampaign} />,
          icon: <CarOutlined />,
        },
      ]
      : []),
    {
      title: t('marketingCampaigns.geography'),
      content: <Geography />,
      icon: <FireOutlined />,
      fullBleed: true,
    }
  ], [t, editMode, hasExistingCampaign, marketingCampaign, isLoading, isValidating, mutate, isHubPlus]);

  const safeCurrentStep = useMemo(() => {
    const maxStep = steps.length - 1;
    return Math.max(0, Math.min(currentStep, maxStep));
  }, [currentStep, steps.length]);

  const handleStepClick = (stepIndex: number) => {
    if (!editMode) return;
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set('step', (stepIndex + 1).toString());
    setSearchParams(newSearchParams);
  };

  const currentStepConfig = steps[safeCurrentStep] as
    | ((typeof steps)[number] & { fullBleed?: boolean })
    | undefined;

  const backTarget =
    editMode && marketingCampaignId
      ? `/marketing/campaign/${marketingCampaignId}`
      : '/marketing/campaigns';

  return (
    <div className="pb-10">
      <div className="ml-12 md:ml-0 mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-8">
        <button
          type="button"
          className="flex w-fit items-center text-primary02 hover:text-primary02_Hover"
          onClick={() => navigate(backTarget)}
        >
          <ArrowLeftOutlined />
          <span className="ms-2">{t('login.back')}</span>
        </button>
        <h1 className="m-0 min-w-0 truncate text-xl font-normal text-text01 sm:text-3xl">
          {editMode ? marketingCampaign?.name : t('routes.creatingCampaign')}
        </h1>
      </div>

      <div className="mx-auto max-w-6xl">
        <WizardStepsNav
          steps={steps}
          current={safeCurrentStep}
          clickable={editMode}
          onChange={handleStepClick}
        />
        <div
          className={`mt-4 rounded-2xl border border-borderFill bg-white sm:mt-6 ${
            currentStepConfig?.fullBleed ? 'overflow-hidden' : 'p-4 sm:p-6 lg:p-8'
          }`}
        >
          {currentStepConfig?.content}
        </div>
      </div>
    </div>
  );
};

export default MarketingCampaignCreate;
