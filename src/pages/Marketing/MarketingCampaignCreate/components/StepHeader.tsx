import React from 'react';

type StepHeaderProps = {
  icon: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Set when the icon is an illustration that brings its own background. */
  plainIcon?: boolean;
  /** Extra controls on the right (filters, toggles); wraps under the title on phones. */
  extra?: React.ReactNode;
};

/** The icon + title block every step of the campaign wizard opens with. */
const StepHeader: React.FC<StepHeaderProps> = ({
  icon,
  title,
  subtitle,
  plainIcon = false,
  extra,
}) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
      <div
        className={`flex h-10 w-10 flex-shrink-0 items-center justify-center sm:h-12 sm:w-12 ${
          plainIcon
            ? '[&>svg]:h-full [&>svg]:w-full'
            : 'rounded-full bg-primary02 text-lg text-white sm:text-2xl'
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-lg font-bold leading-tight text-text01 sm:text-2xl">
          {title}
        </div>
        {subtitle && (
          <div className="mt-0.5 text-sm text-base03">{subtitle}</div>
        )}
      </div>
    </div>
    {extra && <div className="sm:ml-auto">{extra}</div>}
  </div>
);

export default StepHeader;
