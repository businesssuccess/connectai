import React from 'react';
import VimeoPlayer from '../VimeoPlayer';

/**
 * OnboardingComplete Component
 * Final screen users see after completing all onboarding sections
 * Shows before redirecting to dashboard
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
  
  const title = completionConfig.title || "🎉 Onboarding Complete!";
  const subtitle = completionConfig.subtitle || `Great work, ${userFirstName || 'there'}! Your Connect AI workspace is ready.`;
  const description = completionConfig.description || "We've created your personalized AI workspace based on your answers. You now have access to all your tools, templates, and automations.";
  const videoUrl = completionConfig.videoUrl || null;
  const nextSteps = completionConfig.nextSteps || [
    {
      title: "Explore Your Dashboard",
      description: "Check out your personalized home panel and quick-access tools"
    },
    {
      title: "Review Your Profile",
      description: "You can update your audience, voice, and positioning anytime"
    },
    {
      title: "Start Creating",
      description: "Use your Social Calendar, Buckets, and Reputation Builder to begin"
    }
  ];
  const buttonText = completionConfig.buttonText || "Go to Dashboard";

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

        {/* Two-Column Layout: Video + Next Steps */}
        <div className={`completion-content-grid ${!videoUrl ? 'no-video' : ''}`}>
          {/* Video Column (if provided) */}
          {videoUrl && (
            <div className="completion-video-column">
              <VimeoPlayer
                videoUrl={videoUrl}
                size="large"
                title="Next Steps - Welcome to Connect AI"
                allowExpand={true}
              />
            </div>
          )}

          {/* Next Steps Column */}
          {nextSteps && nextSteps.length > 0 && (
            <div className="completion-next-steps-column">
              <div className="completion-next-steps">
                <h3>Next Steps:</h3>
                <div className="next-steps-list">
                  {nextSteps.map((step, index) => (
                    <div key={index} className="next-step-card">
                      <div className="step-number">{index + 1}</div>
                      <h4>{step.title}</h4>
                      <p>{step.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Description - MOVED BELOW grid */}
        <div className="completion-description">
          <p>{description}</p>
        </div>

        {/* Continue Button */}
        <button
          onClick={onContinue}
          className="button-next completion-continue-button"
        >
          {buttonText}
        </button>

        {/* Countdown Timer (if provided) */}
        {redirectCountdown !== null && redirectCountdown > 0 && (
          <p className="completion-countdown">
            Automatically redirecting in {redirectCountdown} second{redirectCountdown !== 1 ? 's' : ''}...
          </p>
        )}
      </div>

      <style jsx>{`
        .completion-container {
          max-width: 1200px;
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
          margin-bottom: 20px;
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

        .completion-description {
          margin: 20px 0;
          padding: 16px 20px;
          background: #eefbf1;
          border-radius: 12px;
          border: 2px solid #b2e6c0;
        }

        .completion-description p {
          color: #2d5d3a;
          line-height: 1.6;
          margin: 0;
          font-size: 14px;
        }

        /* Two-Column Grid Layout - Auto-fit columns */
        .completion-content-grid {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 30px;
          margin: 24px 0;
          align-items: start;
        }

        /* Single column when no video */
        .completion-content-grid.no-video {
          grid-template-columns: 1fr;
          max-width: 700px;
          margin-left: auto;
          margin-right: auto;
        }

        .completion-video-column {
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
        }

        .completion-next-steps-column {
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
        }

        .completion-next-steps {
          text-align: left;
          height: 100%;
        }

        .completion-next-steps h3 {
          color: #2d2d44;
          font-size: 18px;
          margin-bottom: 16px;
          text-align: left;
        }

        .next-steps-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .next-step-card {
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          padding: 16px 20px;
          text-align: left;
          position: relative;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .next-step-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
          border-color: #667eea;
        }

        .step-number {
          position: absolute;
          top: -10px;
          left: 16px;
          width: 26px;
          height: 26px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .next-step-card h4 {
          color: #2d2d44;
          font-size: 15px;
          margin: 6px 0 6px 0;
        }

        .next-step-card p {
          color: #6b6b7e;
          font-size: 13px;
          line-height: 1.5;
          margin: 0;
        }

        .completion-continue-button {
          margin-top: 24px;
          padding: 16px 40px;
          font-size: 16px;
        }

        .completion-countdown {
          margin-top: 12px;
          color: #6b6b7e;
          font-size: 13px;
          font-style: italic;
        }

        /* Tablet and below */
        @media (max-width: 1024px) {
          .completion-content-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }
        }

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

          .completion-next-steps h3 {
            font-size: 16px;
          }

          .next-step-card {
            padding: 14px 18px;
          }

          .completion-continue-button {
            padding: 14px 32px;
            font-size: 15px;
          }
        }

        /* Small laptop screens (like MacBooks) */
        @media (max-height: 800px) {
          .completion-container {
            max-width: 1100px;
          }

          .completion-icon {
            margin-bottom: 12px;
          }

          .completion-header {
            margin-bottom: 16px;
          }

          .completion-header h1 {
            font-size: 28px;
            margin-bottom: 6px;
          }

          .completion-subtitle {
            font-size: 16px;
          }

          .completion-content-grid {
            margin: 20px 0;
            gap: 24px;
          }

          .completion-next-steps h3 {
            font-size: 16px;
            margin-bottom: 12px;
          }

          .next-steps-list {
            gap: 12px;
          }

          .next-step-card {
            padding: 14px 18px;
          }

          .next-step-card h4 {
            font-size: 14px;
            margin: 4px 0 4px 0;
          }

          .next-step-card p {
            font-size: 12px;
            line-height: 1.4;
          }

          .completion-description {
            margin: 16px 0;
            padding: 14px 18px;
          }

          .completion-description p {
            font-size: 13px;
            line-height: 1.5;
          }

          .completion-continue-button {
            margin-top: 20px;
            padding: 14px 36px;
            font-size: 15px;
          }

          .completion-countdown {
            margin-top: 10px;
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
}