const normalizeBasePath = (configuredPath: string) => {
  const basePath = configuredPath.startsWith('/') ? configuredPath : `/${configuredPath}`;

  if (basePath === '/') {
    return basePath;
  }

  return basePath.endsWith('/') ? basePath : `${basePath}/`;
};

const configuredBasePath = normalizeBasePath(import.meta.env.VITE_APP_BASE_PATH || '/calculators/');
const supportedBasePaths = [configuredBasePath, '/calculators/', '/roiCalculator/', '/roicalculator/']
  .map(normalizeBasePath)
  .filter((path, index, paths) => paths.indexOf(path) === index);

export const getApplicationBasePath = (pathname = window.location.pathname) => {
  const matchingPath = supportedBasePaths
    .filter((path) => pathname === path.slice(0, -1) || pathname.startsWith(path))
    .sort((a, b) => b.length - a.length)[0];

  return matchingPath || configuredBasePath;
};

export const getCalculatorBaseUrl = () =>
  `${window.location.origin}${getApplicationBasePath()}`;

export const getRecoveryRedirectUrl = () =>
  `${getCalculatorBaseUrl()}reset-password`;

export const isRecoveryPath = (pathname: string) =>
  supportedBasePaths.some((basePath) => pathname === `${basePath}reset-password`) ||
  pathname === '/reset-password';

