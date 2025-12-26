import React from 'react';

/**
 * SectionLayout Component
 * Shared layout wrapper for all onboarding sections
 * Provides consistent structure and styling
 * 
 * Props:
 * - title: Section title
 * - description: Section description text
 * - progress: Optional progress indicator (e.g., "1 of 5")
 * - children: Section content
 * - logoUrl: Logo URL for branding
 */
export default function SectionLayout({ 
  title, 
  description, 
  progress = null,
  children,
  logoUrl,
  maxWidth = '1600px'
}) {
  return (
    <div className="App">
      {logoUrl && (
        <img 
          src={logoUrl}
          alt="Connect AI Logo" 
          className="logo"
        />
      )}
      
      <div className="container section-container">
        {/* Progress Indicator */}
        {progress && (
          <div className="section-progress">
            <span>{progress}</span>
          </div>
        )}

        {/* Section Header */}
        <div className="section-header">
          <h1>{title}</h1>
          {description && <p className="section-description">{description}</p>}
        </div>

        {/* Section Content */}
        <div className="section-content">
          {children}
        </div>
      </div>

      <style jsx>{`
        .section-container {
          max-width: ${maxWidth};
          margin: 0 auto;
        }

        .section-progress {
          text-align: center;
          margin-bottom: 24px;
        }

        .section-progress span {
          display: inline-block;
          padding: 8px 16px;
          background: rgba(102, 126, 234, 0.1);
          color: #667eea;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
        }

        .section-header {
          text-align: center;
          margin-bottom: 40px;
        }

        .section-header h1 {
          font-size: 32px;
          margin-bottom: 12px;
          color: #1a1a2e;
        }

        .section-description {
          font-size: 18px;
          color: #4a4a5e;
          line-height: 1.6;
          margin: 0;
        }

        .section-content {
          background: white;
          border-radius: 16px;
          padding: 40px;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
        }

        @media (max-width: 768px) {
          .section-container {
            max-width: 100%;
          }

          .section-header h1 {
            font-size: 26px;
          }

          .section-description {
            font-size: 16px;
          }

          .section-content {
            padding: 24px;
          }
        }
      `}</style>
    </div>
  );
}