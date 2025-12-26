import React from 'react';

/**
 * AIProcessingScreen Component
 * 
 * Shows animated spinner with helpful message during AI processing
 * Used when Connect AI is analyzing/processing user data
 * 
 * Props:
 * - sectionName: Name of section being processed (e.g., "Buyer Profile")
 * - estimatedTime: Time estimate (e.g., "1-2 minutes")
 */
export default function AIProcessingScreen({ 
  sectionName = "your data",
  estimatedTime = "1-2 minutes"
}) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '400px',
      padding: '40px 20px'
    }}>
      {/* Animated Spinner */}
      <div className="ai-spinner"></div>
      
      {/* Main Message */}
      <h3 style={{
        fontSize: '22px',
        fontWeight: 600,
        color: '#2d2d44',
        marginTop: '32px',
        marginBottom: '12px',
        textAlign: 'center'
      }}>
        Connect AI is building your {sectionName}
      </h3>
      
      {/* Details */}
      <div style={{
        maxWidth: '480px',
        textAlign: 'center'
      }}>
        <p style={{
          fontSize: '15px',
          color: '#6b6b7e',
          lineHeight: '1.6',
          marginBottom: '16px'
        }}>
          Our AI is analyzing your answers and creating personalized insights.
        </p>
        
        <p style={{
          fontSize: '14px',
          color: '#9ca3af',
          marginBottom: '8px'
        }}>
          ⏱️ This usually takes {estimatedTime}
        </p>
        
        <p style={{
          fontSize: '14px',
          color: '#ef4444',
          fontWeight: 600
        }}>
          ⚠️ Please don't close this window
        </p>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.05);
          }
        }

        .ai-spinner {
          width: 64px;
          height: 64px;
          border: 4px solid #e5e7f5;
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .ai-spinner::after {
          content: '';
          position: absolute;
          width: 48px;
          height: 48px;
          margin: 4px;
          border: 4px solid transparent;
          border-top-color: #764ba2;
          border-radius: 50%;
          animation: spin 0.6s linear infinite reverse;
        }
      `}</style>
    </div>
  );
}