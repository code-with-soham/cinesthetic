import { Component } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

/**
 * Top-level React error boundary preserving booking state and offering recovery actions.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.handleReset = this.handleReset.bind(this);
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      console.error('CINESTHETIC UI error boundary caught:', error, info.componentStack);
    }
  }

  handleReset() {
    this.setState({ hasError: false });
  }

  handleReload() {
    window.location.reload();
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="cine-error-screen">
          <div className="cine-error-card">
            <div className="cine-error-icon">
              <AlertTriangle size={24} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h1 className="type-section-title" style={{ color: '#ffffff' }}>
                Something went wrong
              </h1>
              <p className="type-body" style={{ fontSize: '0.875rem', color: '#a1a1aa' }}>
                An unexpected display error occurred while rendering this view. Your saved bookings and preferences remain intact.
              </p>
            </div>
            <div className="cine-error-actions">
              <button
                type="button"
                onClick={this.handleReset}
                className="cine-btn cine-btn-primary"
                style={{ minHeight: '44px' }}
              >
                <Home size={16} />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="cine-btn cine-btn-glass"
                style={{ minHeight: '44px' }}
              >
                <RefreshCw size={16} />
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
