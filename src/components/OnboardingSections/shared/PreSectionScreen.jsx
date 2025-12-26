import React from 'react';
import { getSectionMetadata } from '../../../utils/aiPrompts';

/**
 * PreSectionScreen Component
 * 
 * Shows before each onboarding section
 * Explains the goal and gives users choice: Manual or AI-assisted
 * 
 * Props:
 * - section: 'audience' | 'buyerProfile' | 'superPowers' | 'voice' | 'buckets'
 * - onChooseManual: Callback when user chooses to fill manually
 * - onChooseAI: Callback when user chooses AI assistance
 * - logoUrl: Logo URL for branding
 */
export default function PreSectionScreen({
  section,
  sectionTitle = null,  // e.g., "Part 2. Buyer Profile"
  onChooseManual,
  onChooseAI,
  logoUrl
}) {
  const metadata = getSectionMetadata(section);

  return (
    <div className="App">
      {logoUrl && (
        <img 
          src={logoUrl}
          alt="Connect AI Logo" 
          className="logo"
        />
      )}
      
      <div className="container pre-section-container">
        {/* Goal Header */}
        <div className="pre-section-header">
          <h1>{sectionTitle ? `🎯 ${sectionTitle}` : `🎯 ${metadata.goal}`}</h1>
          <p className="pre-section-subtitle">{metadata.explanation}</p>
        </div>

        {/* What We Need Section */}
        <div className="what-we-need-card">
          <h3>What We'll Cover:</h3>
          <ul className="needs-list">
            {metadata.whatWeNeed.map((item, index) => (
              <li key={index}>
                <span className="check-icon">✓</span>
                <span className="need-text">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Choice Section */}
        <div className="choice-section">
          <h3>How Would You Like to Complete This?</h3>
          
          {/* Option 1: AI Assisted (NOW FIRST!) */}
          <button
            className="choice-card ai-choice"
            onClick={onChooseAI}
          >
            <div className="choice-badge">Recommended</div>
            <div className="choice-icon">🤖</div>
            <div className="choice-content">
              <h4>Answer Questions with AI Help</h4>
              <p>Your AI already knows you! We'll create a smart prompt you can paste into ChatGPT, Claude, or Gemini to get personalized answers based on your conversation history.</p>
            </div>
            <div className="choice-arrow">→</div>
          </button>

          {/* Option 2: Manual (NOW SECOND) */}
          <button
            className="choice-card manual-choice"
            onClick={onChooseManual}
          >
            <div className="choice-icon">✏️</div>
            <div className="choice-content">
              <h4>I'll Fill This Out Myself</h4>
              <p>Answer the questions directly - straightforward and quick</p>
            </div>
            <div className="choice-arrow">→</div>
          </button>
        </div>

        {/* Why AI Section */}
        <div className="why-ai-box">
          <h4>💡 Why Start with AI?</h4>
          <p>
            Your AI assistant (ChatGPT, Claude, Gemini, etc.) has context from your past conversations. 
            Using prompts like <em>"based on what you know about me"</em> gives you better, more personalized answers 
            than starting from scratch. You can always edit the AI's response before saving!
          </p>
        </div>
      </div>

      <style jsx>{`
        .pre-section-container {
          max-width: 800px;
          text-align: center;
        }

        .pre-section-header {
          margin-bottom: 32px;
        }

        .pre-section-header h1 {
          font-size: 32px;
          margin-bottom: 12px;
          color: #1a1a2e;
        }

        .pre-section-subtitle {
          font-size: 18px;
          color: #4a4a5e;
          line-height: 1.6;
          margin: 0;
        }

        .what-we-need-card {
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 16px;
          padding: 28px;
          margin-bottom: 32px;
          text-align: left;
        }

        .what-we-need-card h3 {
          color: #2d2d44;
          font-size: 20px;
          margin-bottom: 16px;
        }

        .needs-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .needs-list li {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 12px;
          font-size: 16px;
          line-height: 1.6;
        }

        .check-icon {
          width: 24px;
          height: 24px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .need-text {
          color: #2d2d44;
          flex: 1;
        }

        .choice-section {
          margin-bottom: 24px;
        }

        .choice-section h3 {
          color: #2d2d44;
          font-size: 20px;
          margin-bottom: 20px;
        }

        .choice-card {
          width: 100%;
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 16px;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 20px;
          text-align: left;
          position: relative;
        }

        .choice-card:hover {
          border-color: #667eea;
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(102, 126, 234, 0.2);
        }

        .ai-choice {
          border-color: #667eea;
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
        }

        .ai-choice:hover {
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
        }

        .choice-badge {
          position: absolute;
          top: -10px;
          right: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
        }

        .choice-icon {
          font-size: 40px;
          flex-shrink: 0;
        }

        .choice-content {
          flex: 1;
        }

        .choice-content h4 {
          color: #1a1a2e;
          font-size: 18px;
          margin-bottom: 6px;
        }

        .choice-content p {
          color: #6b6b7e;
          font-size: 14px;
          line-height: 1.5;
          margin: 0;
        }

        .choice-arrow {
          font-size: 24px;
          color: #667eea;
          flex-shrink: 0;
        }

        .why-ai-box {
          background: #f8f9fd;
          border: 1px solid #e5e7f5;
          border-radius: 12px;
          padding: 20px;
          text-align: left;
        }

        .why-ai-box h4 {
          color: #2d2d44;
          font-size: 16px;
          margin-bottom: 10px;
        }

        .why-ai-box p {
          color: #4a4a5e;
          font-size: 14px;
          line-height: 1.6;
          margin: 0;
        }

        .why-ai-box em {
          color: #667eea;
          font-style: italic;
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .pre-section-container {
            max-width: 100%;
          }

          .pre-section-header h1 {
            font-size: 26px;
          }

          .what-we-need-card {
            padding: 20px;
          }

          .choice-card {
            flex-direction: column;
            text-align: center;
            padding: 20px;
          }

          .choice-content h4 {
            font-size: 16px;
          }

          .choice-arrow {
            transform: rotate(90deg);
          }
        }
      `}</style>
    </div>
  );
}