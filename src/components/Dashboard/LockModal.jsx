import React from 'react';
import './LockModal.css';

/**
 * LockModal Component
 * 
 * Displays when users click on locked panels.
 * Shows upgrade message with CTA button based on the panel group.
 * 
 * @param {object} lockMessage - Message object from accessControl.js
 * @param {function} onClose - Callback to close the modal
 */
export default function LockModal({ lockMessage, onClose }) {
  // Close on Escape key
  React.useEffect(() => {
    if (!lockMessage) return; // Don't setup listener if no message
    
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose, lockMessage]);

  // Prevent body scroll when modal is open
  React.useEffect(() => {
    if (!lockMessage) return; // Don't affect scroll if no message
    
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [lockMessage]);

  // Early return AFTER all hooks
  if (!lockMessage) return null;

  // Close modal when clicking outside
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="lock-modal-overlay" onClick={handleOverlayClick}>
      <div className="lock-modal">
        {/* Close button */}
        <button 
          className="lock-modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          ✕
        </button>

        {/* Lock icon */}
        <div className="lock-modal-icon">
          🔒
        </div>

        {/* Content */}
        <h2 className="lock-modal-title">{lockMessage.title}</h2>
        <p className="lock-modal-message">{lockMessage.message}</p>

        {/* Actions */}
        <div className="lock-modal-actions">
          <a 
            href={lockMessage.ctaLink}
            className="lock-modal-cta"
            target="_blank"
            rel="noopener noreferrer"
          >
            {lockMessage.ctaText}
          </a>
          <button 
            onClick={onClose}
            className="lock-modal-cancel"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}