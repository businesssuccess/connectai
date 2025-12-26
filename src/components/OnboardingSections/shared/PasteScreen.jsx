import React, { useState } from 'react';
import { getPrompt } from '../../../utils/aiPrompts';

/**
 * PasteScreen Component
 * 
 * Shows paste interface with:
 * 1. Re-copy button (top right)
 * 2. Question reminder
 * 3. 1 or 2 textareas
 * 4. Submit button
 * 
 * Reusable across all multi-step sections
 * 
 * Props:
 * - questionNumber: number
 * - totalQuestions: number
 * - question: string
 * - section: string (for getPrompt - e.g., 'buyerProfile.q1_topDog')
 * - variables: object (for prompt replacement)
 * - aiProvider: string
 * - isMultiField: boolean
 * - field1Label: string (e.g., "SIMILAR")
 * - field1Placeholder: string
 * - field2Label: string (e.g., "DIFFERENT")
 * - field2Placeholder: string
 * - value1: string
 * - value2: string (if multi-field)
 * - onChange1: function
 * - onChange2: function (if multi-field)
 * - onSubmit: function
 */
export default function PasteScreen({
  questionNumber,
  totalQuestions,
  question,
  section,
  variables = {},
  aiProvider = 'chatgpt',
  isMultiField = false,
  field1Label = "Your Answer",
  field1Placeholder = "Paste your AI's response here...",
  field2Label = "Second Answer",
  field2Placeholder = "Paste the second part here...",
  value1 = '',
  value2 = '',
  onChange1,
  onChange2,
  onSubmit
}) {
  const [promptCopied, setPromptCopied] = useState(false);

  // Handle re-copy button
  const handleRecopy = async () => {
    const prompt = getPrompt(section, variables, aiProvider);
    await navigator.clipboard.writeText(prompt);
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), 2000);
  };

  // Check if can submit
  const canSubmit = isMultiField 
    ? (value1?.trim() && value2?.trim())
    : value1?.trim();

  return (
    <div style={{
      maxWidth: '1600px',
      margin: '0 auto',
      padding: '40px 20px'
    }}>
      {/* Header with Re-copy Button */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '24px'
      }}>
        {/* Question Number Badge */}
        <div style={{
          display: 'inline-block',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '8px 16px',
          borderRadius: '20px',
          fontSize: '14px',
          fontWeight: 600
        }}>
          Question {questionNumber} of {totalQuestions}
        </div>

        {/* Re-copy Button */}
        <button
          onClick={handleRecopy}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            background: promptCopied ? '#10b981' : 'white',
            color: promptCopied ? 'white' : '#667eea',
            border: promptCopied ? 'none' : '2px solid #667eea',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          {promptCopied ? (
            <>
              <span>✓</span>
              <span>Copied!</span>
            </>
          ) : (
            <>
              <span>📋</span>
              <span>Re-copy Prompt</span>
            </>
          )}
        </button>
      </div>

      {/* Question Text */}
      <h2 style={{
        fontSize: '24px',
        fontWeight: 700,
        color: '#1a1a2e',
        marginBottom: '28px',
        lineHeight: '1.3'
      }}>
        {question}
      </h2>

      {/* Multi-field Layout */}
      {isMultiField ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          marginBottom: '24px'
        }}>
          {/* Field 1 */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '15px',
              fontWeight: 600,
              color: '#2d2d44',
              marginBottom: '8px'
            }}>
              {field1Label}
            </label>
            <textarea
              value={value1}
              onChange={(e) => onChange1(e.target.value)}
              placeholder={field1Placeholder}
              rows={12}
              style={{
                width: '100%',
                padding: '16px',
                border: '2px solid #e5e7f5',
                borderRadius: '8px',
                fontSize: '15px',
                fontFamily: 'inherit',
                lineHeight: '1.6',
                resize: 'vertical',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
              onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7f5'}
            />
          </div>

          {/* Field 2 */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '15px',
              fontWeight: 600,
              color: '#2d2d44',
              marginBottom: '8px'
            }}>
              {field2Label}
            </label>
            <textarea
              value={value2}
              onChange={(e) => onChange2(e.target.value)}
              placeholder={field2Placeholder}
              rows={12}
              style={{
                width: '100%',
                padding: '16px',
                border: '2px solid #e5e7f5',
                borderRadius: '8px',
                fontSize: '15px',
                fontFamily: 'inherit',
                lineHeight: '1.6',
                resize: 'vertical',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
              onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7f5'}
            />
          </div>
        </div>
      ) : (
        /* Single Field Layout */
        <div style={{ marginBottom: '24px' }}>
          <label style={{
            display: 'block',
            fontSize: '15px',
            fontWeight: 600,
            color: '#2d2d44',
            marginBottom: '8px'
          }}>
            {field1Label}
          </label>
          <textarea
            value={value1}
            onChange={(e) => onChange1(e.target.value)}
            placeholder={field1Placeholder}
            rows={12}
            style={{
              width: '100%',
              padding: '16px',
              border: '2px solid #e5e7f5',
              borderRadius: '8px',
              fontSize: '15px',
              fontFamily: 'inherit',
              lineHeight: '1.6',
              resize: 'vertical',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
            onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7f5'}
          />
        </div>
      )}

      {/* Submit Button */}
      <button
        onClick={onSubmit}
        disabled={!canSubmit}
        style={{
          display: 'block',
          width: '100%',
          maxWidth: '400px',
          margin: '0 auto',
          padding: '16px 32px',
          background: canSubmit 
            ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            : '#d0d0e0',
          color: 'white',
          border: 'none',
          borderRadius: '12px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: canSubmit ? 'pointer' : 'not-allowed',
          transition: 'all 0.2s',
          boxShadow: canSubmit ? '0 4px 12px rgba(102, 126, 234, 0.3)' : 'none',
          opacity: canSubmit ? 1 : 0.6
        }}
        onMouseOver={(e) => {
          if (canSubmit) {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
          }
        }}
        onMouseOut={(e) => {
          if (canSubmit) {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
          }
        }}
      >
        {questionNumber === totalQuestions ? 'Submit & Continue →' : 'Next Question →'}
      </button>
    </div>
  );
}