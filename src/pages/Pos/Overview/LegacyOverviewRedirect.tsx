import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/** Keeps old /station/enrollments links working, filters included. */
const LegacyOverviewRedirect: React.FC = () => {
  const { search } = useLocation();
  return <Navigate to={{ pathname: '/', search }} replace />;
};

export default LegacyOverviewRedirect;
