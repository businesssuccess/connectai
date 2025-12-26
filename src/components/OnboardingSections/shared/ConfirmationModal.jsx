import React from 'react';

/**
 * ConfirmationModal Component
 * 
 * Reusable modal for confirming destructive actions
 * Used across all onboarding sections when updating saved data
 * 
 * Props:
 * - isOpen: boolean - controls modal visibility
 * - title: string - modal header text
 * - message: string - main message text
 * - confirmText: string - text for confirm button (default: "Continue")
 * - cancelText: string - text for cancel button (default: "Discard Changes")
 * - onConfirm: function - called when user confirms
 * - onCancel: function - called when user cancels
 */
export default function ConfirmationModal({
  isOpen,
  title = 'Confirm Update',
  message = 'This action cannot be undone.',
  confirmText = 'Continue',
  cancelText = 'Discard Changes',
  onConfirm,
  onCancel
}) {
  if (!isOpen) return null;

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
            maxWidth: '480px',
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
              marginBottom: '12px',
              marginTop: 0
            }}
          >
            {title}
          </h3>

          {/* Message */}
          <p
            style={{
              fontSize: '16px',
              color: '#6b6b7e',
              lineHeight: '1.6',
              marginBottom: '28px'
            }}
          >
            {message}
          </p>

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
              {cancelText}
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
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}