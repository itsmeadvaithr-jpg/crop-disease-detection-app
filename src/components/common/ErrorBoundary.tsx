import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in CropGuard:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-6 border-2 border-rose-300 text-center">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-600">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-600 mb-4">
              CropGuard encountered an unexpected issue. Your saved offline data is safe.
            </p>
            {this.state.error && (
              <pre className="text-xs text-rose-800 bg-rose-50 p-3 rounded-lg overflow-x-auto text-left mb-6 font-mono">
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleReload}
              className="w-full min-h-[48px] bg-agri-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-agri-800"
            >
              <RefreshCw className="w-5 h-5" />
              <span>Reload CropGuard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
