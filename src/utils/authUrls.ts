const getApplicationBasePath = () => {
  const configuredPath = import.meta.env.VITE_APP_BASE_PATH || '/calculators/';
  const basePath = configuredPath.startsWith('/') ? configuredPath : `/${configuredPath}`;

  if (basePath === '/') {
    return basePath;
  }

  return basePath.endsWith('/') ? basePath : `${basePath}/`;
};

export const getCalculatorBaseUrl = () =>
  `${window.location.origin}${getApplicationBasePath()}`;

export const getRecoveryRedirectUrl = () =>
  `${getCalculatorBaseUrl()}reset-password`;

export const isRecoveryPath = (pathname: string) =>
  pathname === `${getApplicationBasePath()}reset-password` ||
  pathname === '/reset-password';

