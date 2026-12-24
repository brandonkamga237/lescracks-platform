import { Component } from 'react';
import type { ReactNode } from 'react';

import { ErrorState } from '@/components/ui/states';

interface ErrorBoundaryProps {
  /** Another page starts afresh. */
  resetKey: string;
  /** An extra that breaks simply goes away: the page did not need it. */
  silent?: boolean;
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

/** A screen that breaks says so in its place, and leaves the menu around it working. */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.silent) return null;
    return <ErrorState title="Cette page n’a pas pu s’afficher." message="Le reste de l’administration fonctionne." onRetry={() => this.setState({ failed: false })} />;
  }
}
