import { StrictMode } from 'react';
import { createRoot, Root } from 'react-dom/client';
import App from './App';
import './index.css';

const MOUNT_SELECTOR = '[data-absstem-roi-calculator]';
const MOUNTED_ATTRIBUTE = 'data-absstem-roi-mounted';

let mountedRoot: Root | null = null;
let mountedElement: HTMLElement | null = null;

const resolveMountElement = () =>
  document.querySelector<HTMLElement>(MOUNT_SELECTOR) ??
  document.getElementById('root');

export const unmountCalculator = () => {
  mountedRoot?.unmount();
  mountedRoot = null;

  if (mountedElement) {
    mountedElement.removeAttribute(MOUNTED_ATTRIBUTE);
  }

  mountedElement = null;
};

export const mountCalculator = (element: HTMLElement | null = resolveMountElement()) => {
  if (!element) {
    console.error(
      'ABSSTEM ROI Calculator: no mount element found. Add [data-absstem-roi-calculator] to the WordPress shortcode output.'
    );
    return unmountCalculator;
  }

  if (mountedRoot) {
    return unmountCalculator;
  }

  if (element.hasAttribute(MOUNTED_ATTRIBUTE)) {
    console.warn('ABSSTEM ROI Calculator: duplicate mount prevented.');
    return unmountCalculator;
  }

  mountedElement = element;
  element.setAttribute(MOUNTED_ATTRIBUTE, 'true');
  mountedRoot = createRoot(element);
  mountedRoot.render(
    <StrictMode>
      <div className="roi-calculator">
        <App />
      </div>
    </StrictMode>
  );

  return unmountCalculator;
};

mountCalculator();
