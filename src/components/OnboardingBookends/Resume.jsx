import React from 'react';

/**
 * OnboardingResume Component
 * Shows when user has partial onboarding progress
 * Allows them to continue where they left off or start over
 * 
 * Props:
 * - progress: Object with section completion status
 * - userFirstName: User's first name for personalization
 * - onContinue: Callback when user clicks "Continue"
 * - onStartOver: Callback when user clicks "Start Over"
 * - logoUrl: Logo URL for branding
 */
export default function OnboardingResume({
  progress = {},
  userFirstName,
  onContinue,
  onStartOver,
  logoUrl
}) {
  // Section order and labels
  const sections = [
    { id: 'audience', label: 'Your Audience', order: 1 },
    { id: 'buyerProfile', label: 'Buyer Profile', order: 2 },
    { id: 'superPowers', label: 'Super Powers', order: 3 },
    { id: 'voice', label: 'Your Voice', order: 4 },
    { id: 'buckets', label: 'Buckets & Problems', order: 5 }
  ];

  // Calculate completed sections
  const completedSections = sections.filter(s => progress[s.id] === true);
  const nextSection = sections.find(s => progress[s.id] !== true);
  const progressPercent = Math.round((completedSections.length / sections.length) * 100);

  return (
    <div className="App">
      {logoUrl && (
        <img 
          src={logoUrl}
          alt="Connect AI Logo" 
          className="logo"
        />
      )}
      
      <div className="container resume-container">
        {/* Welcome Back Header */}
        <div className="resume-header">
          <h1>Welcome Back{userFirstName ? `, ${userFirstName}` : ''}! 👋</h1>
          <p className="resume-subtitle">You're {progressPercent}% through your onboarding</p>
        </div>

        {/* Progress Visualization */}
        <div className="progress-card">
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>

          <div className="sections-list">
            {sections.map((section) => {
              const isComplete = progress[section.id] === true;
              const isNext = section.id === nextSection?.id;

              return (
                <div 
                  key={section.id} 
                  className={`section-item ${isComplete ? 'complete' : ''} ${isNext ? 'next' : ''}`}
                >
                  <div className="section-icon">
                    {isComplete ? (
                      <svg width="20" height="20" viewBox="0 0 20 20">
                        <circle cx="10" cy="10" r="9" fill="#10b981" />
                        <path
                          d="M6 10 L9 13 L14 7"
                          stroke="white"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      </svg>
                    ) : isNext ? (
                      <div className="next-indicator">{section.order}</div>
                    ) : (
                      <div className="pending-indicator">{section.order}</div>
                    )}
                  </div>
                  <div className="section-details">
                    <span className="section-label">{section.label}</span>
                    {isComplete && <span className="section-status complete">✓ Complete</span>}
                    {isNext && <span className="section-status next">← Next</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Message */}
        <div className="resume-message">
          {nextSection ? (
            <p>
              <strong>Ready to continue?</strong><br />
              Pick up where you left off with <em>{nextSection.label}</em>
            </p>
          ) : (
            <p>
              <strong>Almost there!</strong><br />
              Just a few more steps to complete your workspace setup.
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="resume-buttons">
          <button
            onClick={onContinue}
            className="button-continue"
          >
            Continue Where I Left Off
          </button>
          
          <button
            onClick={onStartOver}
            className="button-start-over"
          >
            Start Over
          </button>
        </div>

        {/* Helper Text */}
        <p className="resume-helper">
          Your progress is automatically saved. You can return anytime to continue.
        </p>
      </div>

      <style jsx>{`
        .resume-container {
          max-width: 700px;
          text-align: center;
        }

        .resume-header {
          margin-bottom: 32px;
        }

        .resume-header h1 {
          font-size: 32px;
          margin-bottom: 8px;
          color: #1a1a2e;
        }

        .resume-subtitle {
          font-size: 18px;
          color: #667eea;
          font-weight: 600;
          margin: 0;
        }

        .progress-card {
          background: white;
          border-radius: 16px;
          padding: 32px;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
          margin-bottom: 32px;
        }

        .progress-bar-container {
          width: 100%;
          height: 8px;
          background: #e5e7f5;
          border-radius: 4px;
          overflow: hidden;
          margin-bottom: 24px;
        }

        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
          border-radius: 4px;
          transition: width 0.5s ease;
        }

        .sections-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .section-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          border-radius: 12px;
          background: #f8f9fd;
          transition: all 0.2s;
        }

        .section-item.complete {
          background: #f0fdf4;
          border: 1px solid #d1fae5;
        }

        .section-item.next {
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%);
          border: 2px solid #667eea;
        }

        .section-icon {
          flex-shrink: 0;
        }

        .next-indicator,
        .pending-indicator {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 14px;
        }

        .next-indicator {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .pending-indicator {
          background: #e5e7f5;
          color: #6b6b7e;
        }

        .section-details {
          flex: 1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          text-align: left;
        }

        .section-label {
          font-weight: 600;
          color: #2d2d44;
          font-size: 15px;
        }

        .section-status {
          font-size: 13px;
          font-weight: 600;
        }

        .section-status.complete {
          color: #10b981;
        }

        .section-status.next {
          color: #667eea;
        }

        .resume-message {
          margin: 24px 0;
          padding: 20px;
          background: #f8f9fd;
          border-radius: 12px;
          border: 1px solid #e5e7f5;
        }

        .resume-message p {
          color: #4a4a5e;
          line-height: 1.6;
          margin: 0;
          font-size: 16px;
        }

        .resume-message strong {
          color: #2d2d44;
        }

        .resume-message em {
          color: #667eea;
          font-style: normal;
          font-weight: 600;
        }

        .resume-buttons {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 20px;
        }

        .button-continue {
          padding: 18px 48px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 18px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .button-continue:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .button-start-over {
          padding: 14px 32px;
          background: white;
          color: #6b6b7e;
          border: 1px solid #d0d0e0;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .button-start-over:hover {
          background: #f8f9fd;
          border-color: #667eea;
          color: #667eea;
        }

        .resume-helper {
          color: #6b6b7e;
          font-size: 14px;
          font-style: italic;
          margin: 0;
        }

        @media (max-width: 768px) {
          .resume-container {
            max-width: 100%;
          }

          .resume-header h1 {
            font-size: 26px;
          }

          .progress-card {
            padding: 24px;
          }

          .section-details {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }

          .button-continue {
            padding: 16px 32px;
            font-size: 16px;
          }
        }
      `}</style>
    </div>
  );
}