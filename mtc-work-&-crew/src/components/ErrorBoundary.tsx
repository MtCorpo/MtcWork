import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Wystąpił nieoczekiwany błąd aplikacji.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-white border border-slate-200 rounded-2xl p-5 shadow-lg space-y-3 text-center">
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Wystąpił problem z połączeniem lub uprawnieniami
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Odśwież widok, aby kontynuować korzystanie z MTC WORK &amp; CREW.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full bg-[#1D63D8] hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Odśwież aplikację</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
