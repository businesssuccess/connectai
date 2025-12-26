import React from 'react';

/**
 * GenerateMicroProblemsModal - Confirmation before generating micro problems
 * 
 * Props:
 * - isOpen: Boolean to show/hide modal
 * - onCancel: Callback to close modal
 * - onUpdateBuckets: Callback to navigate to buckets edit
 * - onContinue: Callback to proceed with generation
 */
export default function GenerateMicroProblemsModal({ 
  isOpen, 
  onCancel, 
  onUpdateBuckets, 
  onContinue 
}) {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '32px',
        maxWidth: '600px',
        width: '100%',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
      }}>
        {/* Icon */}
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px',
          fontSize: '32px'
        }}>
          🎯
        </div>

        {/* Title */}
        <h2 style={{
          fontSize: '24px',
          fontWeight: 600,
          color: '#1a1a2e',
          textAlign: 'center',
          marginBottom: '16px'
        }}>
          Generate Your Micro Problems
        </h2>

        {/* Message */}
        <div style={{
          fontSize: '16px',
          color: '#4a4a5e',
          lineHeight: '1.6',
          marginBottom: '24px',
          textAlign: 'center'
        }}>
          <p style={{ marginBottom: '16px' }}>
            Connect AI will now generate <strong>25 specific micro-problems</strong> for each of your 6 content buckets based on your complete profile information.
          </p>
          <p style={{ 
            padding: '12px 16px',
            background: '#f0f2ff',
            borderRadius: '8px',
            fontSize: '14px',
            color: '#667eea'
          }}>
            💡 Make sure your buckets are finalized before generating. This process takes 2-3 minutes.
          </p>
        </div>

        {/* Buttons */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          {/* Continue Button */}
          <button
            onClick={onContinue}
            style={{
              padding: '14px 32px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.4)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Continue & Generate
          </button>

          {/* Update Buckets Button */}
          <button
            onClick={onUpdateBuckets}
            style={{
              padding: '14px 32px',
              background: 'white',
              color: '#667eea',
              border: '2px solid #667eea',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#f0f2ff';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'white';
            }}
          >
            Update Buckets First
          </button>

          {/* Cancel Button */}
          <button
            onClick={onCancel}
            style={{
              padding: '14px 32px',
              background: 'transparent',
              color: '#6b6b7e',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#f8f9fb';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}