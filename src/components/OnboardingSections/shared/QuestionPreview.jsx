import React from 'react';

/**
 * QuestionPreview Component
 * 
 * Shows question with option to:
 * 1. Answer with AI (button)
 * 2. Fill manually (subtle link)
 * 
 * Reusable across all multi-step sections (BuyerProfile, SuperPowers, Voice, Buckets)
 * 
 * Props:
 * - questionNumber: number (e.g., 1, 2, 3, 4)
 * - totalQuestions: number (e.g., 4)
 * - question: string
 * - example: string
 * - aiProvider: string ('chatgpt' | 'claude' | 'gemini' | 'other')
 * - onAnswerWithAI: function
 * - onFillManually: function
 * - specialInstructions: string (optional, for Q2 multi-field)
 */
export default function QuestionPreview({
  questionNumber,
  totalQuestions,
  question,
  example,
  aiProvider = 'chatgpt',
  onAnswerWithAI,
  onFillManually,
  specialInstructions = null
}) {
  // Get AI provider display name
  const getProviderName = (provider) => {
    const names = {
      'chatgpt': 'ChatGPT',
      'claude': 'Claude',
      'gemini': 'Gemini',
      'other': 'your AI'
    };
    return names[provider] || 'AI';
  };

  const providerName = getProviderName(aiProvider);

  return (
    <div style={{
      maxWidth: '1600px',
      margin: '0 auto',
      padding: '40px 20px'
    }}>
      {/* Question Number Badge */}
      <div style={{
        display: 'inline-block',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '8px 16px',
        borderRadius: '20px',
        fontSize: '14px',
        fontWeight: 600,
        marginBottom: '20px'
      }}>
        Question {questionNumber} of {totalQuestions}
      </div>

      {/* Question Text */}
      <h2 style={{
        fontSize: '28px',
        fontWeight: 700,
        color: '#1a1a2e',
        marginBottom: '16px',
        lineHeight: '1.3'
      }}>
        {question}
      </h2>

      {/* Example */}
      {example && (
        <div style={{
          background: '#f8f9fd',
          borderLeft: '4px solid #667eea',
          padding: '20px 24px',
          borderRadius: '8px',
          marginBottom: '32px'
        }}>
          <p style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#667eea',
            marginBottom: '8px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Example:
          </p>
          <p style={{
            fontSize: '15px',
            color: '#2d2d44',
            lineHeight: '1.6',
            margin: 0
          }}>
            {example}
          </p>
        </div>
      )}

      {/* Special Instructions (for Q2 multi-field) */}
      {specialInstructions && (
        <div style={{
          background: '#fff9e6',
          padding: '16px 20px',
          borderRadius: '8px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px'
        }}>
          <span style={{ fontSize: '20px' }}>💡</span>
          <p style={{
            fontSize: '14px',
            color: '#856404',
            margin: 0,
            lineHeight: '1.5'
          }}>
            {specialInstructions}
          </p>
        </div>
      )}

      {/* Answer with AI Button */}
      <button
        onClick={onAnswerWithAI}
        style={{
          display: 'block',
          width: '100%',
          maxWidth: '500px',
          margin: '0 auto',
          padding: '18px 32px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          border: 'none',
          borderRadius: '12px',
          fontSize: '17px',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'all 0.2s',
          boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
          marginBottom: '16px'
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
        }}
      >
        🤖 Answer with {providerName}
      </button>

      {/* Manual Fill Link */}
      <div style={{ textAlign: 'center' }}>
        <button
          onClick={onFillManually}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#667eea',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            textDecoration: 'underline',
            padding: '8px'
          }}
        >
          No thanks, I'll fill this out manually
        </button>
      </div>
    </div>
  );
}