import React from 'react';
import ProfilePosTabOne from '@/assets/ProfilePosTabOne.webp';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PosBasicForm from '../PosBasicForm';

const BasicInformation: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const posId = Number(searchParams.get('posId')) || undefined;

  if (!posId) return null;

  return (
    <div className="flex flex-col overflow-hidden rounded-lg bg-background02 lg:flex-row">
      <div className="flex flex-1 flex-col">
        <PosBasicForm
          posId={posId}
          onDeleted={() => navigate('/administration/objectManagement')}
        />
      </div>
      <div className="hidden flex-1 items-center justify-center bg-white lg:flex">
        <img
          src={ProfilePosTabOne}
          alt="Factory illustration"
          loading="lazy"
          decoding="async"
          className="h-auto w-[500px] object-contain"
        />
      </div>
    </div>
  );
};

export default BasicInformation;
