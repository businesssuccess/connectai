import React from 'react';
import VimeoPlayer from '../VimeoPlayer';

/**
 * OnboardingComplete Component
 * Final screen users see after completing all onboarding sections
 * Shows options to refine profile or start generating content
 * 
 * Props:
 * - config: Configuration object with completion settings
 * - userFirstName: User's first name for personalization
 * - onContinue: Callback when user clicks "Go to Dashboard"
 * - logoUrl: Logo URL for branding
 * - redirectCountdown: Optional countdown timer (seconds)
 */
export default function OnboardingComplete({
  config,
  userFirstName,
  onContinue,
  logoUrl,
  redirectCountdown = null
}) {
  const completionConfig = config?.completion || {};
  
  const title = "✅ Profile Complete!"; // Force this title, ignore config
  const subtitle = completionConfig.subtitle || `Great work, ${userFirstName || 'there'}! Your Connect AI profile is ready.`;
  const videoUrl = completionConfig.videoUrl || null;

  const handleRefineProfile = () => {
    // Mark onboarding as complete before navigating
    if (onContinue) {
      onContinue();
    }
    window.location.href = '/profile';
  };

  const handleGenerateMicroProblems = () => {
    // Mark onboarding as complete before navigating
    if (onContinue) {
      onContinue();
    }
    window.location.href = '/micro-problems?source=generate';
  };

  return (
    <div className="App">
      {logoUrl && (
        <img 
          src={logoUrl}
          alt="Connect AI Logo" 
          className="logo"
        />
      )}
      
      <div className="container completion-container">
        {/* Success Animation */}
        <div className="completion-icon">
          <svg width="60" height="60" viewBox="0 0 60 60">
            <circle
              cx="30"
              cy="30"
              r="27"
              fill="none"
              stroke="url(#successGradient)"
              strokeWidth="3"
              className="completion-circle"
            />
            <path
              d="M18 30 L26 38 L42 22"
              fill="none"
              stroke="url(#successGradient)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="completion-check"
            />
            <defs>
              <linearGradient id="successGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#667eea" />
                <stop offset="100%" stopColor="#764ba2" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Title Section */}
        <div className="completion-header">
          <h1>{title}</h1>
          <p className="completion-subtitle">{subtitle}</p>
        </div>

        {/* Video (if provided) - Removed green description box */}
        {videoUrl && (
          <div className="completion-video-section">
            <VimeoPlayer
              videoUrl={videoUrl}
              size="large"
              title="What's Next - Connect AI Profile Setup"
              allowExpand={true}
            />
          </div>
        )}

        {/* Two Action Buttons */}
        <div className="completion-actions">
          <h3>What would you like to do next?</h3>
          
          <div className="action-buttons-grid">
            {/* Refine Profile Button */}
            <div className="action-card">
              <div className="action-icon">✏️</div>
              <h4>Refine Your Profile</h4>
              <p>Review and update your audience, voice, positioning, and marketing buckets in the Profile Editor</p>
              <button
                onClick={handleRefineProfile}
                className="button-action button-secondary"
              >
                Go to Profile Editor
              </button>
            </div>

            {/* Generate Micro Problems Button */}
            <div className="action-card action-card-primary">
              <div className="action-icon">🚀</div>
              <h4>Generate Micro Problems</h4>
              <p>Jump straight into creating your first batch of AI-powered micro problems for your audience</p>
              <button
                onClick={handleGenerateMicroProblems}
                className="button-action button-primary"
              >
                Generate Micro Problems →
              </button>
            </div>
          </div>
        </div>

        {/* Countdown Timer (if provided) */}
        {redirectCountdown !== null && redirectCountdown > 0 && (
          <p className="completion-countdown">
            Automatically redirecting in {redirectCountdown} second{redirectCountdown !== 1 ? 's' : ''}...
          </p>
        )}
      </div>

      <style jsx>{`
        .completion-container {
          max-width: 1100px;
          text-align: center;
          position: relative;
          z-index: 100;
        }

        .completion-icon {
          margin-bottom: 16px;
        }

        .completion-circle {
          stroke-dasharray: 170;
          stroke-dashoffset: 170;
          animation: drawCircle 1s ease-out forwards;
        }

        .completion-check {
          stroke-dasharray: 40;
          stroke-dashoffset: 40;
          animation: drawCheck 0.5s ease-out 0.8s forwards;
        }

        @keyframes drawCircle {
          to {
            stroke-dashoffset: 0;
          }
        }

        @keyframes drawCheck {
          to {
            stroke-dashoffset: 0;
          }
        }

        .completion-header {
          margin-bottom: 16px;
        }

        .completion-header h1 {
          font-size: 32px;
          margin-bottom: 8px;
          color: #1a1a2e;
        }

        .completion-subtitle {
          font-size: 18px;
          color: #4a4a5e;
          margin-bottom: 0;
          font-weight: 500;
        }

        .completion-video-section {
          margin: 24px auto;
          max-width: 700px;
        }

        .completion-actions {
          margin: 32px 0 24px;
        }

        .completion-actions h3 {
          font-size: 20px;
          color: #2d2d44;
          margin-bottom: 24px;
          font-weight: 600;
        }

        .action-buttons-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          max-width: 900px;
          margin: 0 auto;
        }

        .action-card {
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 16px;
          padding: 28px 24px;
          text-align: center;
          transition: all 0.3s ease;
        }

        .action-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
          border-color: #667eea;
        }

        .action-card-primary {
          border-color: #667eea;
          background: linear-gradient(135deg, #f8f9ff 0%, #ffffff 100%);
        }

        .action-card-primary:hover {
          border-color: #764ba2;
          box-shadow: 0 12px 32px rgba(102, 126, 234, 0.2);
        }

        .action-icon {
          font-size: 48px;
          margin-bottom: 12px;
          line-height: 1;
        }

        .action-card h4 {
          font-size: 18px;
          color: #1a1a2e;
          margin: 0 0 12px 0;
          font-weight: 600;
        }

        .action-card p {
          font-size: 14px;
          color: #6b6b7e;
          line-height: 1.6;
          margin: 0 0 20px 0;
          min-height: 48px;
        }

        .button-action {
          width: 100%;
          padding: 14px 24px;
          font-size: 15px;
          font-weight: 600;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          transition: all 0.2s;
        }

        .button-secondary {
          background: white;
          color: #667eea;
          border: 2px solid #667eea;
        }

        .button-secondary:hover {
          background: #667eea;
          color: white;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .button-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .button-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
        }

        .completion-countdown {
          margin-top: 16px;
          color: #6b6b7e;
          font-size: 13px;
          font-style: italic;
        }

        /* Tablet */
        @media (max-width: 768px) {
          .completion-container {
            max-width: 100%;
          }

          .completion-header h1 {
            font-size: 26px;
          }

          .completion-subtitle {
            font-size: 16px;
          }

          .action-buttons-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }

          .action-card {
            padding: 24px 20px;
          }

          .action-card p {
            min-height: auto;
          }

          .completion-actions h3 {
            font-size: 18px;
          }
        }

        /* Small laptop screens */
        @media (max-height: 800px) {
          .completion-icon {
            margin-bottom: 12px;
          }

          .completion-header {
            margin-bottom: 12px;
          }

          .completion-header h1 {
            font-size: 28px;
            margin-bottom: 6px;
          }

          .completion-subtitle {
            font-size: 16px;
          }

          .completion-video-section {
            margin: 20px auto;
          }

          .completion-actions {
            margin: 24px 0 20px;
          }

          .completion-actions h3 {
            font-size: 18px;
            margin-bottom: 20px;
          }

          .action-buttons-grid {
            gap: 20px;
          }

          .action-card {
            padding: 24px 20px;
          }

          .action-icon {
            font-size: 40px;
            margin-bottom: 10px;
          }

          .action-card h4 {
            font-size: 16px;
            margin: 0 0 10px 0;
          }

          .action-card p {
            font-size: 13px;
            margin: 0 0 16px 0;
            min-height: 40px;
          }

          .button-action {
            padding: 12px 20px;
            font-size: 14px;
          }

          .completion-countdown {
            margin-top: 12px;
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
}