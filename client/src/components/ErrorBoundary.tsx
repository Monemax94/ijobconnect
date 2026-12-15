import React from 'react';
import { Alert, Button } from './ui/Primitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full space-y-4">
            <Alert tone="error" title="Something went wrong">
              {this.state.message}
            </Alert>
            <Button onClick={() => window.location.reload()} className="w-full">
              Reload iJobConnect
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
