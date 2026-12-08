import React from 'react';
import { RefreshCw, Sprout } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while loading FarmFore.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[FarmFore] Uncaught UI error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen me-canvas flex items-center justify-center p-4 sm:p-6">
          <div className="max-w-md w-full me-card rounded-2xl me-card-pad text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0E3B2E] border border-[#5EBE97]/30 flex items-center justify-center">
              <Sprout className="w-7 h-7 text-[#5EBE97]" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display me-title-h2 font-bold text-[#D6F7E8]">
              FarmFore paused unexpectedly
            </h1>
            <p className="mt-2 text-sm text-[#A6D2C1] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 me-btn-md inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E7D5B] text-[#F2FDF8] font-semibold hover:bg-[#5EBE97] hover:text-[#071D16] transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Reload FarmFore</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
