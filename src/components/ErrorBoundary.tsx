import React, { ErrorInfo, ReactNode } from 'react';

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    console.error('ABSSTEM ROI Calculator: unexpected application error.');
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center text-rose-800" role="alert">
        <h1 className="text-lg font-semibold">The ROI calculator could not be displayed.</h1>
        <p className="mt-2 text-sm">Please reload the page and try again.</p>
        <button
          type="button"
          onClick={this.handleReload}
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Reload calculator
        </button>
      </div>
    );
  }
}
