const getBasePath = () => {
  const basePath = import.meta.env.BASE_URL || '/';
  return basePath.endsWith('/') ? basePath : `${basePath}/`;
};

export const getCalculatorBaseUrl = () =>
  `${window.location.origin}${getBasePath()}`;

export const getRecoveryRedirectUrl = () =>
  `${getCalculatorBaseUrl()}reset-password`;

