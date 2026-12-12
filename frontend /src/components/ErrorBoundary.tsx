import React, { Component } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public declare props: Readonly<ErrorBoundaryProps>;
  public declare setState: (
    state: ErrorBoundaryState | ((prev: Readonly<ErrorBoundaryState>) => ErrorBoundaryState)
  ) => void;
  public state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      console.error('CINESTHETIC UI error boundary caught:', error, info.componentStack);
    }
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0B] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-card bg-[#141416] border border-white/10 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-button bg-[#FF4D00]/15 border border-[#FF4D00]/30 text-[#FF4D00] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display font-semibold text-xl tracking-[-0.02em] text-white">
                Something went wrong
              </h1>
              <p className="text-sm text-zinc-400 leading-relaxed">
                An unexpected display error occurred while rendering this view. Your saved bookings and preferences remain intact.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-button bg-[#FF4D00] hover:bg-[#ff621f] text-black type-button text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-button bg-white/10 hover:bg-white/15 border border-white/15 text-white type-button text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
