import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Amber Pulse UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F6F2] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DFE3D9] rounded-2xl p-8 space-y-5">
            <div className="flex items-center gap-3 text-[#B91C1C]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-semibold text-[#13201B]">Something went wrong</h1>
            </div>
            <p className="text-sm text-[#52615A] leading-relaxed">
              Amber Pulse encountered a runtime issue while loading your island session.
            </p>
            <div className="bg-[#F5F6F2] border border-[#DFE3D9] rounded-xl p-3 font-mono text-xs text-[#52615A] break-all max-h-40 overflow-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#173F33] text-white text-sm font-semibold hover:bg-[#0E261F] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
