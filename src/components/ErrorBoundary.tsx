import React from 'react';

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
      message: error?.message || 'Kuch technical samasya aa gayi hai.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('VyapaarNiti UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Data load karte waqt ek unexpected error aaya. Page reload karke dobara koshish karein.';
      if (this.state.message.includes('PERMISSION_DENIED') || this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Aapke account ko is action ki permission nahi mili. Kripya Shopkeeper Google account se dobara login karein.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Database ki daily free quota limit poori ho gayi hai. Kal reset hogi ya Firebase console se upgrade karein.';
      }

      return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <h2 className="text-xl font-semibold text-neutral-900">Arre! Kuch Gadbad Ho Gayi</h2>
            <p className="mt-3 text-sm text-neutral-600 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] rounded-lg hover:bg-[#0D655E] transition-colors cursor-pointer"
            >
              Dobara Load Karein
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
