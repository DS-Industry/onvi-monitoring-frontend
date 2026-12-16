import React from 'react';

export interface ErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

interface ErrorBoundaryProps {
  fallback: React.ComponentType<ErrorFallbackProps>;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  resetError = () => this.setState({ error: null });

  render() {
    const { fallback: Fallback, children } = this.props;
    const { error } = this.state;

    return error ? (
      <Fallback error={error} resetError={this.resetError} />
    ) : (
      children
    );
  }
}

export default ErrorBoundary;
