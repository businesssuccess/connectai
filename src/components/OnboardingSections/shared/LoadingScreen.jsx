import React from 'react';

/**
 * LoadingScreen Component
 * Displays loading states with customizable messages
 * 
 * Props:
 * - message: Loading message to display
 * - submessage: Optional secondary message
 * - type: 'loading' | 'processing' | 'saving'
 */
export default function LoadingScreen({ 
  message = "Loading...", 
  submessage = null,
  type = 'loading'
}) {
  // Different animations for different types
  const getAnimation = () => {
    switch(type) {
      case 'processing':
        return 'pulse';
      case 'saving':
        return 'slide';
      default:
        return 'pulse';
    }
  };

  return (
    <div className="loading-screen">
      <div className="loading-content">
        {/* Animated Icon */}
        <div className={`loading-icon ${getAnimation()}`}>
          <svg width="60" height="60" viewBox="0 0 60 60">
            <circle
              cx="30"
              cy="30"
              r="25"
              fill="none"
              stroke="url(#loadingGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              className="loading-circle"
            />
            <defs>
              <linearGradient id="loadingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#667eea" />
                <stop offset="100%" stopColor="#764ba2" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Messages */}
        <h2 className="loading-message">{message}</h2>
        {submessage && (
          <p className="loading-submessage">{submessage}</p>
        )}
      </div>

      <style jsx>{`
        .loading-screen {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          padding: 40px;
        }

        .loading-content {
          text-align: center;
          max-width: 400px;
        }

        .loading-icon {
          margin-bottom: 24px;
          display: flex;
          justify-content: center;
        }

        .loading-icon.pulse svg {
          animation: pulse 1.5s ease-in-out infinite;
        }

        .loading-circle {
          stroke-dasharray: 157;
          stroke-dashoffset: 0;
          animation: rotate 2s linear infinite;
          transform-origin: center;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(0.95);
          }
        }

        @keyframes rotate {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .loading-message {
          color: #2d2d44;
          font-size: 22px;
          margin-bottom: 8px;
          font-weight: 600;
        }

        .loading-submessage {
          color: #6b6b7e;
          font-size: 16px;
          line-height: 1.5;
          margin: 0;
        }
      `}</style>
    </div>
  );
}