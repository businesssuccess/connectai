import React from 'react';
import VimeoPlayer from '../VimeoPlayer';

/**
 * OnboardingWelcome Component
 * First screen users see before starting onboarding sections
 * 
 * Props:
 * - config: Configuration object with welcome settings
 * - userFirstName: User's first name for personalization
 * - onStart: Callback when user clicks "Let's Get Started"
 * - logoUrl: Logo URL for branding
 */
export default function OnboardingWelcome({
  config,
  userFirstName,
  onStart,
  logoUrl
}) {
  const welcomeConfig = config?.welcome || {};
  
  const title = welcomeConfig.title || "Welcome to Connect AI! 👋";
  const subtitle = welcomeConfig.subtitle || `Hi ${userFirstName || 'there'}! Let's build your personalized AI workspace.`;
  const description = welcomeConfig.description || "We'll walk you through a few quick sections to understand your business, audience, and unique approach. This usually takes 10-15 minutes, and you can save your progress at any time.";
  const videoUrl = welcomeConfig.videoUrl || null;
  const bullets = welcomeConfig.bullets || [
    "Define your target audience and their needs",
    "Clarify your unique expertise and positioning", 
    "Set up your brand voice and messaging style",
    "Configure your content strategy and workflows"
  ];
  const buttonText = welcomeConfig.buttonText || "Let's Get Started";

  return (
    <div className="App">
      {logoUrl && (
        <img 
          src={logoUrl}
          alt="Connect AI Logo" 
          className="logo"
        />
      )}
      
      <div className="container welcome-container">
        {/* Title Section */}
        <div className="welcome-header">
          <h1>{title}</h1>
          <p className="welcome-subtitle">{subtitle}</p>
        </div>

        {/* Two-Column Layout: Video + What to Expect */}
        <div className={`welcome-content-grid ${!videoUrl ? 'no-video' : ''}`}>
          {/* Video Column (if provided) */}
          {videoUrl && (
            <div className="welcome-video-column">
              <VimeoPlayer
                videoUrl={videoUrl}
                size="large"
                title="Welcome to Connect AI"
                allowExpand={true}
              />
            </div>
          )}

          {/* What to Expect Column */}
          {bullets && bullets.length > 0 && (
            <div className="welcome-bullets-column">
              <div className="welcome-bullets">
                <h3>What to Expect:</h3>
                <ul>
                  {bullets.map((bullet, index) => (
                    <li key={index}>{bullet}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Description - MOVED BELOW grid */}
        <div className="welcome-description">
          <p>{description}</p>
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
          className="button-next welcome-start-button"
        >
          {buttonText}
        </button>

        {/* Progress Indicator */}
        <p className="welcome-time-estimate">
          ⏱️ Estimated time: 10-15 minutes
        </p>
      </div>

      <style jsx>{`
        .welcome-container {
          max-width: 1200px;
          text-align: center;
          position: relative;
          z-index: 100;
        }

        .welcome-header {
          margin-bottom: 20px;
        }

        .welcome-header h1 {
          font-size: 32px;
          margin-bottom: 8px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .welcome-subtitle {
          font-size: 18px;
          color: #4a4a5e;
          margin-bottom: 0;
          font-weight: 500;
        }

        .welcome-description {
          margin: 20px 0;
          padding: 16px 20px;
          background: #f8f9fd;
          border-radius: 12px;
          border: 1px solid #e5e7f5;
        }

        .welcome-description p {
          color: #4a4a5e;
          line-height: 1.6;
          margin: 0;
          font-size: 14px;
        }

        /* Two-Column Grid Layout - Auto-fit columns */
        .welcome-content-grid {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 30px;
          margin: 24px 0;
          align-items: start;
        }

        /* Single column when no video */
        .welcome-content-grid.no-video {
          grid-template-columns: 1fr;
          max-width: 700px;
          margin-left: auto;
          margin-right: auto;
        }

        .welcome-video-column {
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
        }

        .welcome-bullets-column {
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
        }

        .welcome-bullets {
          text-align: left;
          padding: 20px 24px;
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          height: 100%;
        }

        .welcome-bullets h3 {
          color: #2d2d44;
          font-size: 18px;
          margin-bottom: 16px;
          text-align: left;
        }

        .welcome-bullets ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .welcome-bullets li {
          position: relative;
          padding-left: 32px;
          margin-bottom: 12px;
          color: #4a4a5e;
          line-height: 1.5;
          font-size: 14px;
        }

        .welcome-bullets li:before {
          content: '✓';
          position: absolute;
          left: 0;
          top: 0;
          width: 22px;
          height: 22px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 12px;
        }

        .welcome-start-button {
          margin-top: 24px;
          padding: 16px 40px;
          font-size: 16px;
        }

        .welcome-time-estimate {
          margin-top: 12px;
          color: #6b6b7e;
          font-size: 13px;
          font-style: italic;
        }

        /* Tablet and below */
        @media (max-width: 1024px) {
          .welcome-content-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }

          .welcome-bullets {
            padding: 18px 20px;
          }
        }

        @media (max-width: 768px) {
          .welcome-container {
            max-width: 100%;
          }

          .welcome-header h1 {
            font-size: 26px;
          }

          .welcome-subtitle {
            font-size: 16px;
          }

          .welcome-description {
            padding: 14px 18px;
          }

          .welcome-bullets {
            padding: 16px 18px;
          }

          .welcome-bullets h3 {
            font-size: 16px;
            margin-bottom: 12px;
          }

          .welcome-bullets li {
            padding-left: 28px;
            margin-bottom: 10px;
            font-size: 13px;
          }

          .welcome-start-button {
            padding: 14px 32px;
            font-size: 15px;
          }
        }

        /* Small laptop screens (like MacBooks) */
        @media (max-height: 800px) {
          .welcome-container {
            max-width: 1100px;
          }

          .welcome-header {
            margin-bottom: 16px;
          }

          .welcome-header h1 {
            font-size: 28px;
            margin-bottom: 6px;
          }

          .welcome-subtitle {
            font-size: 16px;
          }

          .welcome-content-grid {
            margin: 20px 0;
            gap: 24px;
          }

          .welcome-bullets {
            padding: 16px 20px;
          }

          .welcome-bullets h3 {
            font-size: 16px;
            margin-bottom: 12px;
          }

          .welcome-bullets li {
            margin-bottom: 10px;
            font-size: 13px;
            line-height: 1.4;
          }

          .welcome-description {
            margin: 16px 0;
            padding: 14px 18px;
          }

          .welcome-description p {
            font-size: 13px;
            line-height: 1.5;
          }

          .welcome-start-button {
            margin-top: 20px;
            padding: 14px 36px;
            font-size: 15px;
          }

          .welcome-time-estimate {
            margin-top: 10px;
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
}