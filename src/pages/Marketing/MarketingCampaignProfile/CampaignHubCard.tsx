import React from 'react';

interface CampaignHubCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick?: () => void;
}

const CampaignHubCard: React.FC<CampaignHubCardProps> = ({
  icon,
  title,
  subtitle,
  onClick,
}) => {
  const isClickable = Boolean(onClick);

  return (
    <div
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        isClickable
          ? e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onClick?.();
            }
          }
          : undefined
      }
      className={`flex items-center gap-3 rounded-2xl border bg-white p-4 transition-colors sm:gap-4 lg:p-5 ${isClickable
        ? 'cursor-pointer border-borderFill hover:border-primary02/60 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary02'
        : 'cursor-default border-primary02/40 bg-[#F5FBFF]'
        }`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary02 text-lg text-white lg:h-12 lg:w-12 lg:text-xl">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-base font-medium text-text01 lg:text-xl">{title}</div>
        <div className="text-sm leading-snug text-[#ACAEB3]">{subtitle}</div>
      </div>
    </div>
  );
};

export default CampaignHubCard;



