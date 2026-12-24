import React, { useEffect } from 'react';
import { Routes, Route, Navigate, BrowserRouter } from 'react-router-dom';
import routes from '@/routes';
import { Can } from '@/permissions/Can';
import TariffGuard from '@/permissions/TariffGuard';
import 'react-loading-skeleton/dist/skeleton.css';
// import { usePermissions } from "./hooks/useAuthStore";
import useAuthStore from './config/store/authSlice';
import useUserStore from './config/store/userSlice';
import useSubscriptionStore from './config/store/subscriptionSlice';
import { ErrorBoundary } from '@datadog/browser-rum-react';
import { datadogLogs } from '@datadog/browser-logs';
import { useFirebaseMessaging } from './hooks/useFirebaseMessaging';
import { requestFirebaseNotificationPermission } from './utils/requestPermission';
import ChunkErrorBoundary from './components/ChunkErrorBoundary';
const PublicLayout = React.lazy(() => import('./layout/PublicLayout'));
const PublicRoute = React.lazy(() => import('@/routes/PublicRoute'));
const PrivateRoute = React.lazy(() => import('@/routes/PrivateRoute'));
import useSWRMutation from 'swr/mutation';
import { updateUserProfile } from './services/api/platform';
import { getActiveSubscription } from './services/api/subscription';
const DashboardLayout = React.lazy(() => import('@/layout/DashboardLayout'));
import { ConfigProvider } from 'antd';
import ruRU from 'antd/es/locale/ru_RU';
import enUS from 'antd/es/locale/en_US';
import { useTranslation } from 'react-i18next';
import { syncDayjsLocale } from '@/config/dayjs';
import type { TariffRequirements } from '@/subscription/tariffAccess';

type ErrorFallbackProps = {
  error: Error;
  resetError: () => void;
};

function ErrorFallback({ resetError, error }: ErrorFallbackProps) {
  return (
    <p>
      Oops, something went wrong! <strong>{error.message}</strong>{' '}
      <button onClick={resetError}>Retry</button>
    </p>
  );
}

const App: React.FC = () => {
  const { i18n } = useTranslation();

  const antdLocale = i18n.language.startsWith('ru') ? ruRU : enUS;

  useEffect(() => {
    syncDayjsLocale(i18n.language);
  }, [i18n.language]);

  const userPermissions = useAuthStore(state => state.permissions);

  useFirebaseMessaging();

  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useUserStore(state => state.user);
  const setActiveSubscription = useSubscriptionStore(
    state => state.setActiveSubscription
  );
  const setSubscriptionStatus = useSubscriptionStore(state => state.setStatus);
  const subscriptionReloadKey = useSubscriptionStore(state => state.reloadKey);

  const { trigger: updateUser } = useSWRMutation(
    isAuthenticated ? 'user' : null,
    async () =>
      updateUserProfile(
        {
          fcmToken: localStorage.getItem('fcmToken') || '',
        },
        null
      )
  );

  useEffect(() => {
    const getTokenAndUpdate = async () => {
      if (!isAuthenticated) return; // Skip if not authenticated

      const result = await requestFirebaseNotificationPermission();
      if (result) {
        localStorage.setItem('fcmToken', result);
        datadogLogs.logger.info('FCM Token received', {
          fcmToken: result,
        });
        updateUser(); // Trigger only after token + permission
      }
    };

    getTokenAndUpdate();
  }, [updateUser, isAuthenticated]);

  useEffect(() => {
    const organizationId = user?.organizationId;

    if (!isAuthenticated || !organizationId || organizationId < 1) {
      setActiveSubscription(null);
      setSubscriptionStatus('idle');
      return;
    }

    let cancelled = false;

    const fetchActiveSubscription = async () => {
      if (!cancelled) {
        setSubscriptionStatus('loading');
      }
      try {
        const subscription = await getActiveSubscription(organizationId);
        if (!cancelled) {
          setActiveSubscription(subscription);
          setSubscriptionStatus('ready');
        }
      } catch {
        if (!cancelled) {
          setActiveSubscription(null);
          setSubscriptionStatus('error');
        }
      }
    };

    fetchActiveSubscription();

    return () => {
      cancelled = true;
    };
  }, [
    isAuthenticated,
    user?.organizationId,
    setActiveSubscription,
    setSubscriptionStatus,
    subscriptionReloadKey,
  ]);

  const resolveRouteTariffRequirements = (
    parent?: TariffRequirements,
    current?: TariffRequirements
  ): TariffRequirements | undefined => {
    if (!parent && !current) return undefined;
    return {
      requiredTariffFeatures:
        current?.requiredTariffFeatures ?? parent?.requiredTariffFeatures,
      requiredTariffFeaturesMode:
        current?.requiredTariffFeaturesMode ??
        parent?.requiredTariffFeaturesMode,
      requiredPlanCodes: current?.requiredPlanCodes ?? parent?.requiredPlanCodes,
      tariffFallback: current?.tariffFallback ?? parent?.tariffFallback,
    };
  };

  return (
    <ChunkErrorBoundary>
      <ErrorBoundary fallback={ErrorFallback}>
        <ConfigProvider locale={antdLocale}>
          <BrowserRouter basename={'/'}>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicRoute element={<PublicLayout />} />}>
                {routes.map(
                  route =>
                    route.isPublicRoute && (
                      <Route
                        key={route.path}
                        path={route.path}
                        element={<route.component />}
                      />
                    )
                )}
              </Route>
              {/* Private Routes */}
              <Route element={<PrivateRoute element={<DashboardLayout />} />}>
                {routes.map(route => {
                  const routeTariffRequirements = resolveRouteTariffRequirements(
                    undefined,
                    {
                      requiredTariffFeatures: route.requiredTariffFeatures,
                      requiredTariffFeaturesMode:
                        route.requiredTariffFeaturesMode,
                      requiredPlanCodes: route.requiredPlanCodes,
                      tariffFallback: route.tariffFallback,
                    }
                  );
                  return (
                    <Route
                      key={route.path}
                      path={route.path}
                      element={
                        <Can
                          requiredPermissions={route.permissions || []}
                          userPermissions={userPermissions}
                        >
                          {allowed => {
                            if (!allowed) {
                              datadogLogs.logger.warn('Permission denied', {
                                route: route.path,
                                userPermissions,
                                required: route.permissions,
                              });
                            }
                            return allowed ? (
                              <TariffGuard
                                routeName={route.name}
                                requirements={routeTariffRequirements}
                                permissions={route.permissions || []}
                                fallback={route.tariffFallback}
                              >
                                <route.component />
                              </TariffGuard>
                            ) : (
                              <Navigate to="/" replace />
                            );
                          }}
                        </Can>
                      }
                    />
                  );
                })}

                {/* Sub Navigation Routes */}
                {routes.map(
                  route =>
                    route.subNav &&
                    route.subNav.map(subRoute => (
                      (() => {
                        const subRouteTariffRequirements =
                          resolveRouteTariffRequirements(
                            {
                              requiredTariffFeatures:
                                route.requiredTariffFeatures,
                              requiredTariffFeaturesMode:
                                route.requiredTariffFeaturesMode,
                              requiredPlanCodes: route.requiredPlanCodes,
                              tariffFallback: route.tariffFallback,
                            },
                            {
                              requiredTariffFeatures:
                                subRoute.requiredTariffFeatures,
                              requiredTariffFeaturesMode:
                                subRoute.requiredTariffFeaturesMode,
                              requiredPlanCodes: subRoute.requiredPlanCodes,
                              tariffFallback: subRoute.tariffFallback,
                            }
                          );
                        return (
                      <Route
                        key={subRoute.path}
                        path={subRoute.path}
                        element={
                          <Can
                            requiredPermissions={subRoute.permissions || []}
                            userPermissions={userPermissions}
                          >
                            {allowed => {
                              if (!allowed) {
                                datadogLogs.logger.warn('Permission denied', {
                                  route: subRoute.path,
                                  userPermissions,
                                  required: subRoute.permissions,
                                });
                              }
                              return allowed ? (
                                <TariffGuard
                                  routeName={subRoute.name}
                                  requirements={subRouteTariffRequirements}
                                  permissions={subRoute.permissions || []}
                                  fallback={subRoute.tariffFallback}
                                >
                                  <subRoute.component />
                                </TariffGuard>
                              ) : (
                                <Navigate to="/" replace />
                              );
                            }}
                          </Can>
                        }
                      />
                        );
                      })()
                    ))
                )}
                {routes.map(
                  route =>
                    route.subNav &&
                    route.subNav.map(
                      subRoute =>
                        subRoute.subNav &&
                        subRoute.subNav.map(subSubRoute => {
                          const subSubRouteTariffRequirements =
                            resolveRouteTariffRequirements(
                              resolveRouteTariffRequirements(
                                {
                                  requiredTariffFeatures:
                                    route.requiredTariffFeatures,
                                  requiredTariffFeaturesMode:
                                    route.requiredTariffFeaturesMode,
                                  requiredPlanCodes: route.requiredPlanCodes,
                                  tariffFallback: route.tariffFallback,
                                },
                                {
                                  requiredTariffFeatures:
                                    subRoute.requiredTariffFeatures,
                                  requiredTariffFeaturesMode:
                                    subRoute.requiredTariffFeaturesMode,
                                  requiredPlanCodes:
                                    subRoute.requiredPlanCodes,
                                  tariffFallback: subRoute.tariffFallback,
                                }
                              ),
                              {
                                requiredTariffFeatures:
                                  subSubRoute.requiredTariffFeatures,
                                requiredTariffFeaturesMode:
                                  subSubRoute.requiredTariffFeaturesMode,
                                requiredPlanCodes:
                                  subSubRoute.requiredPlanCodes,
                                tariffFallback: subSubRoute.tariffFallback,
                              }
                            );
                          return (
                            <Route
                              key={subSubRoute.path}
                              path={subSubRoute.path}
                              element={
                                <Can
                                  requiredPermissions={
                                    subSubRoute.permissions || []
                                  }
                                  userPermissions={userPermissions}
                                >
                                  {allowed => {
                                    if (!allowed) {
                                      datadogLogs.logger.warn(
                                        'Permission denied',
                                        {
                                          route: subSubRoute.path,
                                          userPermissions,
                                          required: subSubRoute.permissions,
                                        }
                                      );
                                    }
                                    return allowed ? (
                                      <TariffGuard
                                        routeName={subSubRoute.name}
                                        requirements={subSubRouteTariffRequirements}
                                        permissions={
                                          subSubRoute.permissions || []
                                        }
                                        fallback={subSubRoute.tariffFallback}
                                      >
                                        <subSubRoute.component />
                                      </TariffGuard>
                                    ) : (
                                      <Navigate to="/" replace />
                                    );
                                  }}
                                </Can>
                              }
                            />
                          );
                        })
                    )
                )}
              </Route>

              {/* Fallback route */}
              <Route
                path="*"
                element={
                  <>
                    {datadogLogs.logger.warn('Invalid route accessed', {
                      pathname: window.location.hash,
                    })}
                    <Navigate to="/login" replace />
                  </>
                }
              />
            </Routes>
          </BrowserRouter>
        </ConfigProvider>
      </ErrorBoundary>
    </ChunkErrorBoundary>
  );
};

export default App;
