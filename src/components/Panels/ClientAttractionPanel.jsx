import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PANEL_CONTENT } from '../../config/panelsConfig';

/**
 * ClientAttractionPanel - Group Expert / Client Attraction
 * (Panel ID stays 'clientAttraction' but displays as "Group Expert")
 */
export default function ClientAttractionPanel({ userProfile, config }) {
  const navigate = useNavigate();
  const content = PANEL_CONTENT.clientAttraction;

  const handleLaunchReputationBuilder = () => {
    navigate('/group-expert/reputation-builder');
  };

  return (
    <>
      {/* Panel header outside cards - matches HomePanel */}
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ 
          fontSize: '28px', 
          fontWeight: 600, 
          color: '#1a1a2e', 
          marginBottom: '12px' 
        }}>
          Group Expert
        </h2>
        <p style={{ 
          fontSize: '16px', 
          color: '#6b6b7e', 
          lineHeight: '1.6',
          margin: 0 
        }}>
          {content.intro}
        </p>
      </div>

      {/* Card Grid - 3 columns, card in first position */}
      <div className="dashboard-card-grid" style={{
        gridTemplateColumns: 'repeat(3, 1fr)'
      }}>
        {/* Reputation Builder Card */}
        <div className="dashboard-card" style={{
          position: 'relative',
          paddingBottom: '80px'
        }}>
          <div className="dashboard-card-body">
            <h3>Reputation Builder</h3>
            <p>Build your authority and establish your expert reputation in your niche.</p>
          </div>
          <button 
            onClick={handleLaunchReputationBuilder}
            style={{
              position: 'absolute',
              bottom: '24px',
              left: '24px',
              right: '24px',
              background: 'linear-gradient(to right, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '12px 20px',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
              fontSize: '14px',
              fontFamily: 'inherit'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Launch
          </button>
        </div>
      </div>
    </>
  );
}