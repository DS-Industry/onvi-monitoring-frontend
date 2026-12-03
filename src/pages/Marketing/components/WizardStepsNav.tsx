import React from 'react';
import { Grid, Steps } from 'antd';
import { useTranslation } from 'react-i18next';

export type WizardStepNavItem = {
  title: string;
  icon?: React.ReactNode;
};

type WizardStepsNavProps = {
  steps: WizardStepNavItem[];
  current: number;
  /** Steps can be jumped to only while editing an existing record. */
  clickable: boolean;
  onChange: (stepIndex: number) => void;
};

/**
 * Step navigation for the marketing wizards (campaign, loyalty program).
 *
 * - lg and up: horizontal steps with one-line labels.
 * - md: compact steps with the label under the dot, never wrapped.
 * - phones: "Step N of M" with the step name and a segmented progress bar,
 *   instead of a vertical list that pushes the form below the fold.
 */
const WizardStepsNav: React.FC<WizardStepsNavProps> = ({
  steps,
  current,
  clickable,
  onChange,
}) => {
  const { t } = useTranslation();
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);

  return (
    <>
      <div className="hidden md:block rounded-2xl border border-borderFill bg-white px-4 py-4 lg:px-6">
        <Steps
          current={current}
          size="small"
          labelPlacement={isDesktop ? 'horizontal' : 'vertical'}
          onChange={clickable ? onChange : undefined}
          className={
            isDesktop
              ? '[&_.ant-steps-item-title]:!whitespace-nowrap [&_.ant-steps-item-title]:!text-sm [&_.ant-steps-item-title]:!leading-6'
              : '[&_.ant-steps-item-title]:!text-xs [&_.ant-steps-item-title]:!leading-4 [&_.ant-steps-item-content]:!mt-2'
          }
          items={steps.map(step => ({
            title: step.title,
            icon: clickable ? step.icon : undefined,
          }))}
        />
      </div>

      <div className="md:hidden rounded-2xl border border-borderFill bg-white p-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-wide text-text02">
            {t('marketingCampaigns.stepProgress', {
              current: current + 1,
              total: steps.length,
            })}
          </span>
        </div>
        <div className="mt-1 text-base font-semibold text-text01">
          {steps[current]?.title}
        </div>
        <div className="mt-3 flex gap-1.5" role="list">
          {steps.map((step, index) => {
            const isDone = index < current;
            const isActive = index === current;
            const segment = (
              <span
                className={`block h-1.5 w-full rounded-full transition-colors ${
                  isActive
                    ? 'bg-primary02'
                    : isDone
                      ? 'bg-primary02/50'
                      : 'bg-borderFill'
                }`}
              />
            );

            return clickable ? (
              <button
                key={step.title}
                type="button"
                role="listitem"
                aria-label={step.title}
                aria-current={isActive ? 'step' : undefined}
                className="flex-1 py-1"
                onClick={() => onChange(index)}
              >
                {segment}
              </button>
            ) : (
              <span
                key={step.title}
                role="listitem"
                aria-label={step.title}
                aria-current={isActive ? 'step' : undefined}
                className="flex-1 py-1"
              >
                {segment}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default WizardStepsNav;
