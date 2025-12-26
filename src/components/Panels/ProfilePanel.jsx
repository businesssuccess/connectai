import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PANEL_CONTENT, PANEL_CARDS } from '../../config/panelsConfig';
import { readUserCookie, writeUserCookie } from '../../utils/auth';

/**
 * ProfilePanel - User profile management with review sections
 */
export default function ProfilePanel({ userProfile, config, userEmail }) {
  const navigate = useNavigate();
  const content = PANEL_CONTENT.profile;
  const cards = PANEL_CARDS.profile;

  // Get initial toggle state from userProfile
  const [dailyEmailEnabled, setDailyEmailEnabled] = useState(
    userProfile?.dailyEmailEnabled === true || userProfile?.dailyEmailEnabled === 'true'
  );
  const [isTogglingEmail, setIsTogglingEmail] = useState(false);

  const handleEditSection = (sectionId) => {
    // Special case: Micro Problems goes to the panel, not an edit route
    if (sectionId === 'microProblems') {
      navigate('/micro-problems');
      return;
    }
    // Navigate to edit route for other sections
    navigate(`/edit/${sectionId}`);
  };

  /**
   * Handle toggle change for daily email
   */
  const handleToggleChange = async () => {
    const newValue = !dailyEmailEnabled;
    setIsTogglingEmail(true);

    try {
      // Fire webhook to update setting
      const params = new URLSearchParams({
        email: userEmail,
        dailyEmailEnabled: newValue.toString()
      });

      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-daily-email-toggle-update?${params.toString()}`,
        { method: 'GET' }
      );

      if (response.ok) {
        // Update local state
        setDailyEmailEnabled(newValue);
        
        // Update cookie
        const cookie = readUserCookie();
        writeUserCookie({
          ...cookie,
          profile: {
            ...cookie.profile,
            dailyEmailEnabled: newValue
          }
        });

        console.log('Daily email setting updated:', newValue);
      } else {
        console.error('Failed to update daily email setting:', response.status);
        alert('Failed to update setting. Please try again.');
      }
    } catch (error) {
      console.error('Error updating daily email setting:', error);
      alert('Error updating setting. Please try again.');
    } finally {
      setIsTogglingEmail(false);
    }
  };

  const hasAudience = userProfile?.audience && userProfile.audience.trim() !== '';

  return (
    <>
      <div className="profile-header">
        <h2>Your Profile</h2>
        <p>Manage the foundational details Connect AI uses to personalize every workflow. Keep your contact details, brand assets, and positioning statements up to date so your automations stay on-message.</p>
        
        {hasAudience && (
          <div className="profile-audience">
            <strong>Your Audience</strong>
            <p>{userProfile.audience}</p>
          </div>
        )}
      </div>

      <div className="dashboard-card-grid">
        {cards.map((card, index) => (
          <div 
            key={index}
            className={`dashboard-card ${card.onClick ? 'review-card' : ''} ${card.hasToggle ? 'toggle-card' : ''}`}
            onClick={card.onClick ? () => handleEditSection(card.id) : undefined}
            style={card.onClick ? { cursor: 'pointer' } : {}}
          >
            <div className="dashboard-card-body">
              <h3>
                {card.icon && <span className="profile-card-icon">{card.icon}</span>}
                {card.title}
              </h3>
              <p>{card.description}</p>

              {/* Toggle for Social Calendar */}
              {card.hasToggle && (
                <div className="toggle-container">
                  <label className="toggle-label">
                    <span className="toggle-text">{card.toggleLabel}</span>
                    <div 
                      className={`toggle-switch ${dailyEmailEnabled ? 'enabled' : ''} ${isTogglingEmail ? 'loading' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isTogglingEmail) {
                          handleToggleChange();
                        }
                      }}
                    >
                      <div className="toggle-slider"></div>
                    </div>
                    <span className={`toggle-status ${dailyEmailEnabled ? 'on' : 'off'}`}>
                      {dailyEmailEnabled ? 'ON' : 'OFF'}
                    </span>
                  </label>
                </div>
              )}
            </div>

            {card.badge && (
              <span className="dashboard-card-badge">{card.badge}</span>
            )}
            {card.onClick && (
              <button 
                className="review-card-button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEditSection(card.id);
                }}
              >
                View / Update
              </button>
            )}
          </div>
        ))}
      </div>

      <style jsx>{`
        .profile-header {
          background: #f9f9fd;
          border: 1px solid #e5e7fb;
          border-radius: 16px;
          padding: 32px;
          margin-bottom: 24px;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }

        .profile-header h2 {
          margin-bottom: 16px;
          color: #141437;
          font-size: 22px;
        }

        .profile-header > p {
          margin-bottom: 20px;
          color: #4a4a5e;
        }

        .profile-audience {
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid #e5e7fb;
        }

        .profile-audience strong {
          display: block;
          color: #141437;
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .profile-audience p {
          color: #4a4a5e;
          line-height: 1.6;
          margin: 0;
        }

        .profile-card-icon {
          font-size: 20px;
          margin-right: 8px;
          vertical-align: middle;
        }

        /* Toggle Card Styles */
        .toggle-card {
          cursor: default !important;
        }

        .toggle-container {
          margin-top: 16px;
          display: flex;
          justify-content: flex-end;
        }

        .toggle-label {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          user-select: none;
        }

        .toggle-text {
          font-size: 14px;
          font-weight: 600;
          color: #4a4a5e;
        }

        .toggle-switch {
          position: relative;
          width: 48px;
          height: 26px;
          background: #d0d0e0;
          border-radius: 13px;
          transition: background-color 0.3s ease;
          cursor: pointer;
        }

        .toggle-switch.enabled {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }

        .toggle-switch.loading {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .toggle-slider {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 20px;
          height: 20px;
          background: white;
          border-radius: 50%;
          transition: transform 0.3s ease;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        .toggle-switch.enabled .toggle-slider {
          transform: translateX(22px);
        }

        .toggle-status {
          font-size: 13px;
          font-weight: 600;
          min-width: 32px;
        }

        .toggle-status.on {
          color: #059669;
        }

        .toggle-status.off {
          color: #6b6b7e;
        }
      `}</style>
    </>
  );
}