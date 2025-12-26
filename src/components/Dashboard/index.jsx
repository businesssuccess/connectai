import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { getPanels, getPanelById } from '../../config/panelsConfig';
import { getAccessiblePanels, getLockMessage } from '../../config/accessControl';
import { readUserCookie } from '../../utils/auth';
import LockModal from './LockModal';
import AudienceSection from '../OnboardingSections/AudienceSection/AudienceSection';
import BuyerProfileSection from '../OnboardingSections/BuyerProfileSection/BuyerProfileSection';
import SuperPowersSection from '../OnboardingSections/SuperPowersSection/SuperPowersSection';
import VoiceSection from '../OnboardingSections/VoiceSection/VoiceSection';
import BucketsSection from '../OnboardingSections/BucketsSection/BucketsSection';
import ReputationBuilder from '../ReputationBuilder/ReputationBuilder';
import './Dashboard.css';

/**
 * Dashboard Component
 * Main dashboard view with sidebar navigation and dynamic panel rendering
 */
export default function Dashboard({ 
  userEmail, 
  userFirstName, 
  userLastName, 
  permissionType,
  userProfile: initialUserProfile,
  config,
  logoUrl,
  showCompletionBanner,
  onDismissBanner
}) {
  const panels = getPanels();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Local state for userProfile that updates from cookie
  const [userProfile, setUserProfile] = useState(initialUserProfile);
  
  // Lock modal state
  const [lockModalMessage, setLockModalMessage] = useState(null);
  
  // Update userProfile from cookie when location changes (user returns from editing)
  useEffect(() => {
    const cookie = readUserCookie();
    if (cookie?.profile) {
      console.log('Dashboard: Updating userProfile from cookie', cookie.profile);
      setUserProfile(cookie.profile);
    }
  }, [location.pathname]); // Re-run when path changes
  
  // Get active section from URL path
	 const getActiveSection = () => {
	  // Check if we're on an edit route (/edit/audience, /edit/buyerProfile, etc)
	  if (location.pathname.startsWith('/edit/')) {
		return 'profile';  // Keep profile highlighted when editing
	  }
	  // Check if we're on reputation builder route
	  if (location.pathname.startsWith('/group-expert/reputation-builder')) {
		return 'clientAttraction';  // Highlight Group Expert
	  }
	  // Otherwise find matching panel or default to home
	  return panels.find(p => p.path === location.pathname)?.id || 'home';
	};

	const activeSection = getActiveSection();

  // Apply access control rules based on permission type
  const accessibleSections = getAccessiblePanels(permissionType, panels);
  
  // Handle locked panel clicks
  const handlePanelClick = (section) => {
    if (section.accessStatus === 'locked') {
      // Show lock modal with appropriate message
      setLockModalMessage(section.lockMessage);
    } else {
      // Navigate to panel
      const path = section.id === 'microProblems' 
        ? `${section.path}?source=generate`
        : section.path;
      navigate(path);
    }
  };

  return (
    <div className="App dashboard-app">
      <div className="dashboard-shell">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div className="sidebar-brand">
            {logoUrl ? (
              <img src={logoUrl} alt="Connect AI" />
            ) : (
              <span className="sidebar-placeholder-logo">CAI</span>
            )}
          </div>
          
          <nav className="sidebar-nav">
            {/* Connect AI Heading at top */}
            <div className="sidebar-nav-heading">
              Connect AI
            </div>
            
            {(() => {
              // Map permission types to actual program names
              let programLabel;
              
              if (permissionType === 'Admin' || permissionType === 'Connect') {
                programLabel = 'Program: Connect';
              } else if (permissionType === 'ULB') {
                programLabel = 'Program: ULB';
              } else {
                // User, Trial, Expired, or any other type = no program
                programLabel = 'Program: None';
              }
              
              // Group sections by their group property
              const grouped = {};
              const ungrouped = [];
              
              accessibleSections.forEach((section) => {
                if (section.group) {
                  if (!grouped[section.group]) {
                    grouped[section.group] = [];
                  }
                  grouped[section.group].push(section);
                } else {
                  ungrouped.push(section);
                }
              });
              
              return (
                <>
                  {/* Ungrouped sections (top level) */}
                  {ungrouped.map((section) => {
                    const isActive = activeSection === section.id;
                    const isLocked = section.accessStatus === 'locked';

                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => handlePanelClick(section)}
                        className={`sidebar-nav-button ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                      >
                        <div className="sidebar-nav-button-content">
                          {section.icon && (
                            <span className="sidebar-nav-icon">{section.icon}</span>
                          )}
                          <span>{section.label}</span>
                        </div>
                        <div className="sidebar-nav-pills">
                          {isLocked && <i className="fas fa-lock lock-icon"></i>}
                        </div>
                      </button>
                    );
                  })}
                  
                  {/* Grouped sections with headings */}
                  {Object.keys(grouped).map((groupName) => {
                    // Replace "Program" with dynamic label
                    const displayName = groupName === 'Program' ? programLabel : groupName;
                    
                    return (
                      <div key={groupName} className="sidebar-nav-group">
                        <div className="sidebar-nav-heading">
                          {displayName}
                        </div>
                        {grouped[groupName].map((section) => {
                          const isActive = activeSection === section.id;
                          const isLocked = section.accessStatus === 'locked';

                          return (
                            <button
                              key={section.id}
                              type="button"
                              onClick={() => handlePanelClick(section)}
                              className={`sidebar-nav-button ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                            >
                              <div className="sidebar-nav-button-content">
                                {section.icon && (
                                  <span className="sidebar-nav-icon">{section.icon}</span>
                                )}
                                <span>{section.label}</span>
                              </div>
                              <div className="sidebar-nav-pills">
                                {isLocked && <i className="fas fa-lock lock-icon"></i>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </nav>
          
          <div className="sidebar-user-info">
            {userFirstName && userLastName && permissionType && (
              <span>{userFirstName} {userLastName} - {permissionType}</span>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="dashboard-main">
          <header className="dashboard-header">
            <div>
              <h1>CONNECT AI Dashboard</h1>
              <p>Your command centre for automations, assets, and upcoming expert workflows.</p>
            </div>
            <div className="dashboard-user">
              <span className="dashboard-user-email">{userEmail}</span>
            </div>
          </header>

          {showCompletionBanner && (
            <div className="dashboard-banner success">
              <div>
                <strong>Onboarding Complete!</strong>
                <p>You now have full access to your Connect AI workspace.</p>
              </div>
              <button type="button" onClick={onDismissBanner}>
                Dismiss
              </button>
            </div>
          )}

          <Routes>
            {/* Default route - redirect to home */}
            <Route path="/" element={<Navigate to="/home" replace />} />
            
            {/* Panel routes */}
            {accessibleSections.map((section) => {
              const PanelComponent = section.component;

              // Locked panel - show lock message
              if (section.accessStatus === 'locked') {
                return (
                  <Route 
                    key={section.id}
                    path={section.path}
                    element={
                      <div className="dashboard-panel locked">
                        <div className="lock-icon-large">🔒</div>
                        <h2>{section.lockMessage.title}</h2>
                        <p>{section.lockMessage.message}</p>
                        <a 
                          href={section.lockMessage.ctaLink}
                          className="upgrade-button"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {section.lockMessage.ctaText}
                        </a>
                      </div>
                    }
                  />
                );
              }

              // Available panel
              return (
                <Route 
                  key={section.id}
                  path={section.path}
                  element={
                    <PanelComponent 
                      userProfile={userProfile}
                      config={config}
                      userEmail={userEmail}
                      userFirstName={userFirstName}
                      userLastName={userLastName}
                      permissionType={permissionType}
                    />
                  }
                />
              );
            })}

            {/* Edit Section Routes */}
            <Route 
              path="/edit/audience" 
              element={
                <AudienceSection
                  mode="update"
                  userEmail={userEmail}
                  userFirstName={userFirstName}
                  logoUrl={config?.logoUrl}
                  onSave={() => navigate('/profile')}
                  showBackButton={false}
                />
              }
            />
            <Route 
              path="/edit/buyerProfile" 
              element={
                <BuyerProfileSection
                  mode="update"
                  userEmail={userEmail}
                  userFirstName={userFirstName}
                  logoUrl={config?.logoUrl}
                  onSave={() => navigate('/profile')}
                  showBackButton={false}
                />
              }
            />
            <Route 
              path="/edit/superPowers" 
              element={
                <SuperPowersSection
                  mode="update"
                  userEmail={userEmail}
                  userFirstName={userFirstName}
                  logoUrl={config?.logoUrl}
                  onSave={() => navigate('/profile')}
                  showBackButton={false}
                />
              }
            />
            <Route 
              path="/edit/voice" 
              element={
                <VoiceSection
                  mode="update"
                  userEmail={userEmail}
                  userFirstName={userFirstName}
                  logoUrl={config?.logoUrl}
                  onSave={() => navigate('/profile')}
                  showBackButton={false}
                />
              }
            />
            <Route 
              path="/edit/buckets" 
              element={
                <BucketsSection
                  mode="update"
                  userEmail={userEmail}
                  userFirstName={userFirstName}
                  logoUrl={config?.logoUrl}
                  onSave={() => navigate('/profile')}
                  showBackButton={false}
                />
              }
            />


            {/* Reputation Builder Route */}
            <Route 
              path="/group-expert/reputation-builder" 
              element={
                <ReputationBuilder
                  logoUrl={config?.logoUrl}
                />
              }
            />
            {/* 404 - redirect to home */}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </main>
      </div>

      {/* Lock Modal */}
      {lockModalMessage && (
        <LockModal 
          lockMessage={lockModalMessage}
          onClose={() => setLockModalMessage(null)}
        />
      )}
    </div>
  );
}