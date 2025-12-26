import React from 'react';

/**
 * AIPromptPopup Component
 * 
 * Shows popup after "Answer with AI" is clicked:
 * 1. Prompt has been copied to clipboard
 * 2. Instructions for using AI
 * 3. OK button -> Opens AI window + Goes to paste screen
 * 4. Cancel button -> Closes popup
 * 
 * Reusable across all sections
 * 
 * Props:
 * - isOpen: boolean
 * - aiProvider: string ('chatgpt' | 'claude' | 'gemini' | 'other')
 * - isMultiField: boolean (true for Q2 - mentions 2 sections)
 * - onConfirm: function (copy prompt + open window + go to paste)
 * - onCancel: function (close popup)
 */
export default function AIPromptPopup({
  isOpen,
  aiProvider = 'chatgpt',
  isMultiField = false,
  onConfirm,
  onCancel
}) {
  if (!isOpen) return null;

  // Get AI provider display name
  const getProviderName = (provider) => {
    const names = {
      'chatgpt': 'ChatGPT',
      'claude': 'Claude',
      'gemini': 'Gemini',
      'other': 'your AI'
    };
    return names[provider] || 'your AI';
  };

  const providerName = getProviderName(aiProvider);

  // Instructions based on whether it's multi-field
  const getInstructions = () => {
    if (isMultiField) {
      return [
        `The prompt has been copied to your clipboard`,
        `Paste it into ${providerName} and press Enter`,
        `${providerName} will give you TWO sections (SIMILAR and DIFFERENT)`,
        `Come back here to paste both sections`,
      ];
    } else {
      return [
        `The prompt has been copied to your clipboard`,
        `Paste it into ${providerName} exactly and press Enter`,
        `Copy ${providerName}'s full response`,
        `Return to Connect AI to paste the response below`,
      ];
    }
  };

  const instructions = getInstructions();

  return (
    <>
      {/* Backdrop */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}
        onClick={onCancel}
      >
        {/* Modal Container */}
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '540px',
            width: '100%',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            position: 'relative'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Title */}
          <h3
            style={{
              fontSize: '22px',
              fontWeight: 700,
              color: '#1a1a2e',
              marginBottom: '20px',
              marginTop: 0
            }}
          >
            ✅ Ready to use {providerName}?
          </h3>

          {/* Instructions */}
          <div style={{ marginBottom: '24px' }}>
            <p style={{
              fontSize: '15px',
              color: '#2d2d44',
              marginBottom: '16px',
              fontWeight: 500
            }}>
              Here's what will happen:
            </p>

            <ol style={{
              fontSize: '15px',
              color: '#6b6b7e',
              lineHeight: '1.8',
              paddingLeft: '24px',
              margin: 0,
              marginBottom: '16px'
            }}>
              {instructions.map((instruction, index) => (
                <li key={index} style={{ marginBottom: '8px' }}>
                  {instruction}
                </li>
              ))}
            </ol>

            {isMultiField && (
              <div style={{
                background: '#fff9e6',
                padding: '12px 16px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px'
              }}>
                <span style={{ fontSize: '16px' }}>💡</span>
                <p style={{
                  fontSize: '13px',
                  color: '#856404',
                  margin: 0,
                  lineHeight: '1.5'
                }}>
                  <strong>Note:</strong> You'll paste TWO separate responses on the next screen - one for similarities and one for differences.
                </p>
              </div>
            )}
          </div>

          {/* Buttons */}
          <div
            style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end'
            }}
          >
            {/* Cancel Button */}
            <button
              onClick={onCancel}
              style={{
                padding: '12px 24px',
                background: 'white',
                color: '#6b6b7e',
                border: '2px solid #d0d0e0',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = '#667eea';
                e.currentTarget.style.color = '#667eea';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = '#d0d0e0';
                e.currentTarget.style.color = '#6b6b7e';
              }}
            >
              Cancel
            </button>

            {/* Confirm Button */}
            <button
              onClick={onConfirm}
              style={{
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
              }}
            >
              Let's Go!
            </button>
          </div>
        </div>
      </div>
    </>
  );
}