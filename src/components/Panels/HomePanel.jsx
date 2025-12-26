import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * HomePanel - Dashboard home/overview
 */
export default function HomePanel({ userProfile, config, userFirstName, permissionType }) {
  const navigate = useNavigate();
  
  // Only show audience block if there's a value
  const hasAudience = userProfile?.audience && userProfile.audience.trim() !== '';

  // Get bucketsID from userProfile - needed for calendar and content generation
  const bucketsID = userProfile?.bucketsID || '';

  // Check if user has access to Reputation Builder (Admin, Connect, or ULB only)
  const hasReputationBuilderAccess = ['Admin', 'Connect', 'ULB'].includes(permissionType);

  const handleViewSocialCalendar = () => {
    navigate('/calendar');
  };

  const handleLaunchReputationBuilder = () => {
    navigate('/group-expert/reputation-builder');
  };

  return (
    <div className="home-panel">
      <div className="home-welcome">
        <h1>Welcome back{userFirstName ? `, ${userFirstName}` : ''}! 👋</h1>
        <p>Here's what's happening with your Connect AI workspace.</p>
      </div>

      {/* Audience Block - light green background, larger text */}
      {hasAudience && (
        <div className="dashboard-panel" style={{ 
          marginBottom: '24px',
          background: 'rgba(16, 185, 129, 0.1)',  // Light green
          borderColor: 'rgba(16, 185, 129, 0.2)'
        }}>
          <h2>My Audience</h2>
          <p style={{ 
            marginBottom: 0,
            fontSize: '16px'  // 2px bigger (was 14px default)
          }}>
            {userProfile.audience}
          </p>
        </div>
      )}

      {/* Quick Links Section Title */}
      <h3 style={{
        fontSize: '18px',
        fontWeight: 600,
        color: '#1a1a2e',
        marginBottom: '16px',
        marginTop: '8px'
      }}>
        Quick Links
      </h3>

      <div className="dashboard-card-grid">
        {/* Card 1: Social Calendar */}
        <div className="dashboard-card home-action-card">
          <div className="dashboard-card-body">
            <h3>Social Calendar</h3>
            <p>Access your content calendar and plan your social media strategy.</p>
          </div>
          <button 
            className="home-card-button"
            onClick={handleViewSocialCalendar}
            disabled={!bucketsID}
          >
            View
          </button>
        </div>

        {/* Card 2: Generate Content */}
        <div className="dashboard-card home-action-card">
          <div className="dashboard-card-body">
            <h3>Generate Content</h3>
            <p>Generate content for your audience based on your micro problems.</p>
          </div>
          <button 
            className="home-card-button"
            onClick={() => navigate('/micro-problems?source=generate')}
            disabled={!bucketsID}
          >
            Generate Content
          </button>
        </div>

        {/* Card 3: Reputation Builder - Only for Admin, Connect, or ULB */}
        {hasReputationBuilderAccess && (
          <div className="dashboard-card home-action-card">
            <div className="dashboard-card-body">
              <h3>Reputation Builder</h3>
              <p>Build your authority and establish your expert reputation in your niche.</p>
            </div>
            <button 
              className="home-card-button"
              onClick={handleLaunchReputationBuilder}
            >
              Launch
            </button>
          </div>
        )}
      </div>

      <style jsx>{`
        .home-panel {
          width: 100%;
        }

        .home-welcome {
          margin-bottom: 32px;
        }

        .home-welcome h1 {
          color: #101020;
          font-size: 32px;
          margin-bottom: 8px;
        }

        .home-welcome p {
          color: #4a4a5e;
          font-size: 18px;
          margin-bottom: 0;
        }

        .home-action-card {
          position: relative;
          padding-bottom: 80px !important;
        }

        .home-card-button {
          position: absolute;
          bottom: 24px;
          left: 24px;
          right: 24px;
          background: linear-gradient(to right, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 12px 20px;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
          font-size: 14px;
          font-family: inherit;
        }

        .home-card-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .home-card-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}