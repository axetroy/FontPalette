import React from 'react';
import { useI18n } from '../i18n';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? '' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('FontPalette error boundary:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback message={this.state.message} />;
    }
    return this.props.children;
  }
}

function ErrorFallback({ message }: { message: string }) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      style={{
        margin: '40px auto',
        maxWidth: 560,
        padding: 24,
        borderRadius: 12,
        background: '#fff',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{t('error.title')}</h1>
      <p style={{ color: '#5d4037', marginBottom: 16 }}>{t('error.body')}</p>
      {message && (
        <pre style={{ fontSize: 12, color: '#8a6a6a', whiteSpace: 'pre-wrap' }}>{message}</pre>
      )}
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{
          marginTop: 16,
          padding: '8px 16px',
          borderRadius: 8,
          border: 'none',
          background: '#d9578a',
          color: '#fff',
          cursor: 'pointer',
        }}
      >
        {t('error.reload')}
      </button>
    </div>
  );
}
