import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import Onboarding from './components/Onboarding/OnboardingIndex';
import { 
  readUserCookie, 
  writeUserCookie, 
  parseAuth, 
  withinWindow,
  getStoredOnboardingFlag,
  parseOnboardingParam,
  ONBOARDING_STORAGE_KEY,
  PERMISSION_CODES
} from './utils/auth';

/**
 * Main App Component
 * Handles authentication, routing between Dashboard and Onboarding
 */
function App() {
  // Read initial cookie on mount (only once)
  const initialCookieRef = useRef(null);
  if (initialCookieRef.current === null) {
    initialCookieRef.current = readUserCookie();
  }
  const initialCookie = initialCookieRef.current;

  // User state
  const [userEmail, setUserEmail] = useState(initialCookie?.email || '');
  const [userFirstName, setUserFirstName] = useState(initialCookie?.firstName || '');
  const [userLastName, setUserLastName] = useState(initialCookie?.lastName || '');
  const [permissionType, setPermissionType] = useState(initialCookie?.permissionType || null);
  const [emailConfirmed, setEmailConfirmed] = useState(() => {
    if (!initialCookie?.authTimestamp) return false;
    return withinWindow(Number(initialCookie.authTimestamp));
  });
  const [isExpiredUser, setIsExpiredUser] = useState(false); // Track if user has expired permission

  // Config and UI state
  const [config, setConfig] = useState(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [hasUnlockedDashboard, setHasUnlockedDashboard] = useState(() => {
    if (typeof window === 'undefined') {
      return getStoredOnboardingFlag();
    }

    const stored = getStoredOnboardingFlag();
    const urlParams = new URLSearchParams(window.location.search);
    const oboardParam = parseOnboardingParam(urlParams.get('oboard'));

    if (oboardParam !== null) {
      return oboardParam;
    }

    if (initialCookie?.onboardingComplete !== undefined) {
      return Boolean(initialCookie.onboardingComplete);
    }

    return stored;
  });

  const [showCompletionBanner, setShowCompletionBanner] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  // Hardcoded logo - same for all users
  const logoUrl = 'https://statics.myclickfunnels.com/workspace/erlRqn/image/18950493/file/95c85f87ee7e2a78ffdc0094ceb8e8f3.png';

  // Update localStorage when dashboard status changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasUnlockedDashboard) {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    }

    const existingCookie = readUserCookie();
    if (existingCookie) {
      writeUserCookie({ onboardingComplete: hasUnlockedDashboard });
    }
  }, [hasUnlockedDashboard]);

  // Update cookie when permission type changes
  useEffect(() => {
    if (!permissionType) return;

    const existingCookie = readUserCookie();
    if (existingCookie && existingCookie.permissionType !== permissionType) {
      writeUserCookie({ permissionType });
    }
  }, [permissionType]);

  // Fetch user profile from Google Sheets - this is the SOURCE OF TRUTH
  const fetchUserProfile = async (email = null, authTimestamp = null, utmData = null) => {
    const emailToFetch = email || userEmail;
    if (!emailToFetch || isLoadingProfile) return;
    
    setIsLoadingProfile(true);
    
    try {
      // Build query parameters
      let url = `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(emailToFetch)}`;
      
      // Add UTM data if provided (for first-time users)
      if (utmData) {
        if (utmData.firstName) url += `&firstName=${encodeURIComponent(utmData.firstName)}`;
        if (utmData.lastName) url += `&lastName=${encodeURIComponent(utmData.lastName)}`;
        if (utmData.permissionCode) url += `&permissionCode=${encodeURIComponent(utmData.permissionCode)}`;
        if (utmData.permissionLabel) url += `&permissionLabel=${encodeURIComponent(utmData.permissionLabel)}`;
      }
      
      // Use GET request with email as query parameter (no CORS preflight needed!)
      const response = await fetch(url, {
        method: 'GET'
      });

      if (response.ok) {
        let data;
        const responseText = await response.text();
        
        // Check if response is empty
        if (!responseText || responseText.trim() === '') {
          console.warn('get-user-profile webhook returned empty response - treating as expired/non-existent user');
          
          // If we have UTM data, this might be a new user - allow them through
          if (utmData && utmData.permissionCode && PERMISSION_CODES[utmData.permissionCode] !== 'Expired') {
            console.log('Empty response but valid UTM data for new user - allowing access');
            setUserEmail(emailToFetch);
            setUserFirstName(utmData.firstName || '');
            setUserLastName(utmData.lastName || '');
            const permission = PERMISSION_CODES[utmData.permissionCode] || utmData.permissionLabel || 'User';
            setPermissionType(permission);
            setHasUnlockedDashboard(false); // New user needs onboarding
            setUserProfile({}); // Empty profile for new user
            
            // Create initial cookie with UTM data
            const timestamp = authTimestamp || Math.floor(Date.now() / 1000);
            writeUserCookie({
              email: emailToFetch,
              firstName: utmData.firstName || '',
              lastName: utmData.lastName || '',
              permissionType: permission,
              active: true, // New users are active by default
              onboardingComplete: false,
              authTimestamp: timestamp,
              profile: {},
              profileLastFetched: Math.floor(Date.now() / 1000)
            }, timestamp);
            
            setIsLoadingProfile(false);
            return;
          }
          
          // No valid user found - show expired message
          console.log('Empty webhook response with no valid UTM data - showing expired message');
          setIsExpiredUser(true);
          setEmailConfirmed(false);
          setIsLoadingProfile(false);
          return;
        }
        
        // Try to parse JSON
        try {
          data = JSON.parse(responseText);
        } catch (parseError) {
          console.error('Failed to parse JSON from get-user-profile:', parseError);
          console.log('Response text:', responseText);
          setIsLoadingProfile(false);
          return;
        }
        
        // Handle array response from Google Sheets (n8n returns array)
        if (Array.isArray(data) && data.length > 0) {
          data = data[0]; // Get first item from array
        }
        
        // Validate response has required fields
        // Support both formats: {email: ...} and {Email: ...}
        const email = data.email || data.Email;
        if (!data || !email) {
          console.error('Invalid response from user profile webhook:', data);
          setIsLoadingProfile(false);
          // Use cookie data as fallback
          const cookie = readUserCookie();
          if (cookie) {
            setUserEmail(cookie.email || '');
            setUserFirstName(cookie.firstName || '');
            setUserLastName(cookie.lastName || '');
            setPermissionType(cookie.permissionType || 'User');
            setHasUnlockedDashboard(cookie.onboardingComplete || false);
            setUserProfile(cookie.profile || null);
          }
          return;
        }
        
        // Google Sheets is now source of truth - update ALL state
        // Support both lowercase (n8n formatted) and capitalized (Google Sheets raw)
        setUserEmail(data.email || data.Email || '');
        setUserFirstName(data.firstName || data.FirstName || '');
        setUserLastName(data.lastName || data.LastName || '');
        
        // Handle permission - could be permissionLabel, Permission, or permissionCode
        const permission = data.permissionLabel || data.Permission || PERMISSION_CODES[data.permissionCode] || PERMISSION_CODES[data.PermissionCode] || 'User';
        setPermissionType(permission);
        
        // Handle Active status - support both formats
        const isActive = data.active !== undefined ? data.active : data.Active;
        
        // Check if user is expired (either Expired permission OR Active=false)
        if (permission === 'Expired' || isActive === false) {
          console.log('User has Expired permission or Active=false - showing expired message');
          setIsExpiredUser(true);
          setEmailConfirmed(false);
          setIsLoadingProfile(false);
          return;
        }
        
        // Handle onboarded status: TRUE/true = onboarded, FALSE/false/blank = needs onboarding
        // If webhook doesn't have this info, trust the cookie
        let isOnboarded;
        const onboardedValue = data.onboarded || data.Onboarded;
        
        if (onboardedValue !== undefined && onboardedValue !== null && onboardedValue !== '') {
          isOnboarded = onboardedValue === true || onboardedValue === 'TRUE' || onboardedValue === 'true';
        } else {
          // Webhook didn't provide onboarded status or it's blank - use cookie or default to false
          const cookie = readUserCookie();
          isOnboarded = cookie?.onboardingComplete || false;
          console.log('Onboarded status blank/missing in webhook response, using cookie:', isOnboarded);
        }
        setHasUnlockedDashboard(isOnboarded);
        
        // Set profile data (support both formats)
        const profileData = {
          audience: data.audience || data.Audience || '',
          socialCalendarID: data.socialCalendarID || data.SocialCalendarID || '',
          bucketsID: data.bucketsID || data.BucketsID || '',
          dailyEmailEnabled: data.dailyEmailEnabled || data.DailyEmailEnabled || false
        };
        setUserProfile(profileData);
        
        // Update cookie with fresh data from Google Sheets
        const existingCookie = readUserCookie();
        const timestamp = authTimestamp || existingCookie?.authTimestamp;
        
        writeUserCookie({
          email: data.email || data.Email || '',
          firstName: data.firstName || data.FirstName || '',
          lastName: data.lastName || data.LastName || '',
          permissionType: permission,
          active: isActive, // Store Active status
          onboardingComplete: isOnboarded,
          authTimestamp: timestamp,
          profile: profileData,
          profileLastFetched: Math.floor(Date.now() / 1000)
        }, timestamp);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      
      // Fallback to cookie data if webhook fails
      const cookie = readUserCookie();
      if (cookie && cookie.email) {
        console.log('Using cookie fallback data');
        setUserEmail(cookie.email || '');
        setUserFirstName(cookie.firstName || '');
        setUserLastName(cookie.lastName || '');
        setPermissionType(cookie.permissionType || 'User');
        setHasUnlockedDashboard(cookie.onboardingComplete || false);
        setUserProfile(cookie.profile || null);
      }
    }
    
    setIsLoadingProfile(false);
  };

  // Fetch configuration from n8n - ONLY when user needs onboarding
  useEffect(() => {
    const fetchConfig = async () => {
      // Only fetch config if user needs onboarding AND auth is valid
      if (hasUnlockedDashboard || !emailConfirmed) {
        setIsLoadingConfig(false);
        return;
      }

      try {
        const response = await fetch('https://automation.connectingpieces.com/webhook/connect-ai-onboarding-config');
        const data = await response.json();
        setConfig(data);
      } catch (error) {
        console.error('Error fetching config:', error);
        // Set a basic fallback config so onboarding can still work
        setConfig({
          welcome: {
            title: "Welcome to Connect AI!",
            description: "Let's get you set up.",
            buttonText: "Let's Get Started"
          },
          dashboardAccess: {}
        });
      }

      setIsLoadingConfig(false);
    };

    fetchConfig();
  }, [hasUnlockedDashboard, emailConfirmed]);

  // ENHANCED AUTH - Google Sheets as source of truth
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const emailParam = urlParams.get('email');
    const authParam = urlParams.get('auth');
    const firstNameParam = urlParams.get('name');
    const lastNameParam = urlParams.get('last_name');
    const permissionCodeParam = urlParams.get('p');

    // UTM parameters present - validate auth
    if (emailParam && authParam) {
      console.log('UTM params detected - validating auth');
      const authResult = parseAuth(authParam);
      
      if (!authResult.ok) {
        console.error('Auth validation failed:', authResult.reason);
        setEmailConfirmed(false);
        return;
      }

      if (!withinWindow(authResult.ts)) {
        console.error('Auth timestamp outside valid window');
        setEmailConfirmed(false);
        return;
      }

      console.log('Auth valid');
      setEmailConfirmed(true);
      
      // Set basic user info from UTM params
      setUserEmail(emailParam);
      setUserFirstName(firstNameParam || '');
      setUserLastName(lastNameParam || '');
      
      const permissionLabel = PERMISSION_CODES[permissionCodeParam] || 'User';
      setPermissionType(permissionLabel);

      // Fetch complete profile from Google Sheets (source of truth)
      fetchUserProfile(emailParam, authResult.ts, {
        firstName: firstNameParam,
        lastName: lastNameParam,
        permissionCode: permissionCodeParam,
        permissionLabel: permissionLabel
      });
      
      return;
    }

    // No UTM params - check cookie
    console.log('No UTM params - checking cookie');
    const cookie = readUserCookie();
    
    if (!cookie) {
      console.log('No cookie found - showing access expired');
      setEmailConfirmed(false);
      return;
    }
    
    if (cookie?.authTimestamp && withinWindow(Number(cookie.authTimestamp))) {
      console.log('Cookie valid');
      
      // Check if user is expired or inactive BEFORE setting emailConfirmed
      const isExpired = cookie.permissionType === 'Expired' || cookie.active === false;
      
      if (isExpired) {
        console.log('Cookie shows user is expired or inactive - showing expired message');
        setIsExpiredUser(true);
        setEmailConfirmed(false);
        return;
      }
      
      setEmailConfirmed(true);
      
      // IMMEDIATELY display cookie data (instant load!)
      setUserEmail(cookie.email || '');
      setUserFirstName(cookie.firstName || '');
      setUserLastName(cookie.lastName || '');
      setPermissionType(cookie.permissionType || 'User');
      setHasUnlockedDashboard(cookie.onboardingComplete || false);
      setUserProfile(cookie.profile || null);
      
      // Check if we should refresh profile from Google Sheets (background update)
      const shouldRefresh = !cookie?.profileLastFetched || 
                           (Math.floor(Date.now() / 1000) - cookie.profileLastFetched) > (24 * 60 * 60);
      
      if (shouldRefresh) {
        console.log('Profile cache stale - refreshing from Google Sheets in background');
        fetchUserProfile(cookie.email);
      } else {
        console.log('Using cached profile data (fresh)');
      }
    } else {
      console.log('No valid cookie - showing access expired');
      setEmailConfirmed(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle onboarding completion
  const handleOnboardingComplete = () => {
    setHasUnlockedDashboard(true);
    setShowCompletionBanner(true);
    // Completion bookend handles transition - go directly to dashboard
  };

  // Handle revisit onboarding
  const handleRevisitOnboarding = async () => {
    // First, load config if we don't have it
    if (!config) {
      setIsLoadingConfig(true);
      try {
        const response = await fetch('https://automation.connectingpieces.com/webhook/connect-ai-onboarding-config');
        const data = await response.json();
        setConfig(data);
      } catch (error) {
        console.error('Error fetching config:', error);
        alert('Failed to load onboarding configuration. Please try again.');
        setIsLoadingConfig(false);
        return;
      }
      setIsLoadingConfig(false);
    }
    
    // Reset to onboarding
    setHasUnlockedDashboard(false);
    setShowCompletionBanner(false);
  };

  // ===== RENDERING LOGIC =====

  // Loading config
  if (isLoadingConfig) {
    return (
      <div className="App">
        <div className="container">
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }

  // Loading profile (first time on new device - no cookie yet)
  if (isLoadingProfile && !initialCookie) {
    return (
      <div className="App">
        <img 
          src={logoUrl}
          alt="Logo" 
          className="logo"
        />
        <div className="container">
          <h1>Fetching Your Data</h1>
          <p>Please wait while we load your profile information...</p>
          <div className="progress-bar" style={{ marginTop: '24px' }}>
            <div 
              className="progress-fill" 
              style={{ 
                width: '60%',
                animation: 'pulse 1.5s ease-in-out infinite'
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Email confirmation required or expired user
  if (!emailConfirmed) {
    return (
      <div className="App">
        <img 
          src={logoUrl || config?.branding?.logoUrl}
          alt="Logo" 
          className="logo"
        />
        
        <div className="container">
          {isExpiredUser ? (
            <>
              <h1>Subscription Expired</h1>
              <p style={{ marginBottom: '20px' }}>Your subscription has expired or you do not have an active account.</p>
              <p style={{ marginBottom: '30px' }}>
                If you believe this is an error, please contact support at{' '}
                <a 
                  href="mailto:support@connectingpieces.com"
                  style={{ color: '#667eea', textDecoration: 'none', fontWeight: 600 }}
                >
                  support@connectingpieces.com
                </a>
              </p>
              <div style={{ 
                display: 'flex', 
                gap: '12px', 
                alignItems: 'center',
                justifyContent: 'center',
                flexWrap: 'wrap'
              }}>
                <a 
                  href="http://www.connectingpieces.com/connect-ai" 
                  className="button-next"
                  style={{ 
                    display: 'inline-block',
                    textDecoration: 'none',
                    flex: '1 1 auto',
                    minWidth: '200px',
                    textAlign: 'center'
                  }}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Click Here To Renew
                </a>
                <a 
                  href="https://www.connectingpieces.com/connect-ai-login" 
                  className="button-next"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ 
                    display: 'inline-block',
                    textDecoration: 'none',
                    background: '#4a5568',
                    textAlign: 'center',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Or Login Here
                </a>
              </div>
            </>
          ) : (
            <>
              <h1>Access Expired</h1>
              <p>Your access link has expired or is invalid. Please log in again to get a fresh link.</p>
              <p>Visit your members area:</p>
              <a 
                href="https://www.connectingpieces.com/connect-ai-login" 
                className="login-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                Click Here To Login
              </a>
            </>
          )}
        </div>
      </div>
    );
  }

  // Dashboard view
  if (hasUnlockedDashboard) {
    return (
      <Dashboard
        userEmail={userEmail}
        userFirstName={userFirstName}
        userLastName={userLastName}
        permissionType={permissionType}
        userProfile={userProfile}
        config={config}
        logoUrl={logoUrl}
        onRevisitOnboarding={handleRevisitOnboarding}
        showCompletionBanner={showCompletionBanner}
        onDismissBanner={() => setShowCompletionBanner(false)}
      />
    );
  }

  // Config error
  if (!hasUnlockedDashboard && !config) {
    if (isLoadingConfig) {
      return (
        <div className="App">
          <div className="container">
            <h1>Loading...</h1>
            <p>Preparing your onboarding experience...</p>
          </div>
        </div>
      );
    } else {
      return (
        <div className="App">
          <img 
            src={logoUrl}
            alt="Logo" 
            className="logo"
          />
          <div className="container">
            <h1>Configuration Error</h1>
            <p>Unable to load onboarding configuration. Please try refreshing the page.</p>
            <button 
              onClick={() => window.location.reload()}
              className="button-next"
              style={{ marginTop: '20px' }}
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
  }

  // Onboarding view
  return (
    <Onboarding
      config={config}
      logoUrl={logoUrl}
      userEmail={userEmail}
      userFirstName={userFirstName}
      userLastName={userLastName}
      permissionType={permissionType}
      emailConfirmed={emailConfirmed}
      onComplete={handleOnboardingComplete}
    />
  );
}

export default App;