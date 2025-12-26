import React, { useState, useEffect } from 'react';
import { readUserCookie, writeUserCookie } from '../../utils/auth';
import { useNavigate, useSearchParams } from 'react-router-dom';
import GenerateMicroProblemsModal from './GenerateMicroProblemsModal';
import MicroProblemsEditor from './MicroProblemsEditor';
import AIProcessingScreen from '../OnboardingSections/shared/AIProcessingScreen';
import { checkDailyCredits } from '../../config/creditsConfig';

/**
 * MicroProblemsPanel - Display 6 bucket cards (3x2 grid)
 * Each card shows: Bucket Name, Description, "Edit Micro Problems" button
 * 
 * Fetches fresh bucket data from Google Sheets on mount
 * Handles generation of micro problems if not yet generated
 * Opens editor for viewing/editing existing problems
 * 
 * Props:
 * - userProfile: Initial profile data from cookie (for fallback)
 */
export default function MicroProblemsPanel({ userProfile }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const source = searchParams.get('source'); // 'generate' from home/sidebar, null from profile
  
  const [buckets, setBuckets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [editingBucket, setEditingBucket] = useState(null);
  const [hasProblems, setHasProblems] = useState(false);
  const [remainingCredits, setRemainingCredits] = useState(null);
  const [justGenerated, setJustGenerated] = useState(false); // Prevent auto-popup after generation

  /**
   * Update remaining credits display
   */
  const updateRemainingCredits = () => {
    const { remaining } = checkDailyCredits();
    setRemainingCredits(remaining);
  };

  /**
   * Fetch fresh bucket data from Google Sheets on mount
   */
  useEffect(() => {
    fetchBucketData();
    updateRemainingCredits(); // Check credits on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Auto-show generation modal if no problems exist yet
   * (but not if we just finished generating - need time for sheet to update)
   */
  useEffect(() => {
    // After loading completes, if no problems exist and we didn't just generate, show the modal
    if (!loading && !hasProblems && !justGenerated) {
      console.log('No micro problems detected - showing generation modal automatically');
      setShowGenerateModal(true);
    }
  }, [loading, hasProblems, justGenerated]);

  const fetchBucketData = async () => {
    console.log('=== Fetching Bucket Data from Google Sheets ===');
    setLoading(true);
    setError(null);

    try {
      // Get email from cookie (not from userProfile prop)
      const cookie = readUserCookie();
      const email = cookie?.email;
      
      if (!email) {
        throw new Error('No email found in cookie');
      }

      console.log('Fetching for email:', email);

      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(email)}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch profile: ${response.status}`);
      }

      const responseData = await response.json();
      console.log('Raw response:', responseData);

      // Handle array response (webhook returns array)
      let data = responseData;
      if (Array.isArray(responseData) && responseData.length > 0) {
        data = responseData[0];
      }

      console.log('Profile data extracted:', data);

      // Check if micro problems have been generated
      // BucketsID must exist AND not be empty/placeholder
      const bucketsID = data.BucketsID || data.bucketsID;
      const validBucketsID = bucketsID && 
                            bucketsID !== '' && 
                            bucketsID !== 'PLACEHOLDER' &&
                            bucketsID !== '0' &&
                            typeof bucketsID !== 'undefined';
      
      setHasProblems(!!validBucketsID);
      console.log('BucketsID from sheet:', bucketsID);
      console.log('Has valid problems:', !!validBucketsID);
      
      // Update cookie if BucketsID exists and is valid
      if (validBucketsID && cookie) {
        const updatedProfile = { 
          ...cookie.profile, 
          bucketsID: bucketsID 
        };
        writeUserCookie({
          ...cookie,
          profile: updatedProfile
        });
      }

      // Extract buckets from response
      const fetchedBuckets = [];
      for (let i = 1; i <= 6; i++) {
        fetchedBuckets.push({
          number: i,
          name: data[`Bucket${i}`] || data[`bucket${i}`] || `Bucket ${i}`,
          description: data[`Bucket${i}Desc`] || data[`bucket${i}Desc`] || 'No description available yet. Complete your buckets in onboarding.'
        });
      }

      setBuckets(fetchedBuckets);
      console.log('Buckets loaded:', fetchedBuckets);
      console.log('Has problems:', !!bucketsID);
    } catch (err) {
      console.error('Error fetching bucket data:', err);
      setError(err.message);
      
      // Fallback to cookie data if fetch fails
      const cookie = readUserCookie();
      const fallbackBuckets = [];
      for (let i = 1; i <= 6; i++) {
        fallbackBuckets.push({
          number: i,
          name: userProfile?.[`bucket${i}`] || `Bucket ${i}`,
          description: userProfile?.[`bucket${i}Desc`] || 'No description available yet. Complete your buckets in onboarding.'
        });
      }
      setBuckets(fallbackBuckets);
      
      // Check cookie for BucketsID
      const bucketsID = cookie?.profile?.bucketsID;
      const validBucketsID = bucketsID && 
                            bucketsID !== '' && 
                            bucketsID !== 'PLACEHOLDER' &&
                            bucketsID !== '0' &&
                            typeof bucketsID !== 'undefined';
      setHasProblems(!!validBucketsID);
      
      console.log('Using fallback bucket data from cookie');
      console.log('BucketsID from cookie:', bucketsID);
      console.log('Has valid problems:', !!validBucketsID);
    } finally {
      setLoading(false);
    }
  };

  const handleEditMicroProblems = (bucketNumber) => {
    console.log(`Edit micro problems for bucket ${bucketNumber}`);
    
    if (!hasProblems) {
      // No problems generated yet, show generate modal
      setShowGenerateModal(true);
    } else {
      // Open editor for this bucket
      const bucket = buckets[bucketNumber - 1];
      setEditingBucket({
        number: bucketNumber,
        name: bucket.name,
        description: bucket.description
      });
    }
  };

  const handleGenerateCancel = () => {
    setShowGenerateModal(false);
  };

  const handleUpdateBuckets = () => {
    setShowGenerateModal(false);
    // Navigate to edit buckets (same as "View / Update" button in Profile Panel)
    navigate('/edit/buckets');
  };

  const handleGenerateContinue = async () => {
    setShowGenerateModal(false);
    setGenerating(true);

    try {
      const cookie = readUserCookie();
      const email = cookie?.email;
      
      if (!email) {
        throw new Error('No email found in cookie');
      }

      console.log('=== Generating Micro Problems ===');

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-micro-problems-generate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            mode: 'generate'
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to generate problems: ${response.status}`);
      }

      const data = await response.json();
      console.log('Generation response:', data);

      // Handle array response
      let responseData = data;
      if (Array.isArray(data) && data.length > 0) {
        responseData = data[0];
      }

      // Extract BucketsID (sheet ID) - check multiple possible field names
      const bucketsID = responseData.spreadsheetId || 
                       responseData.microProblemsSheetID || 
                       responseData.bucketsID || 
                       responseData.BucketsID;
      
      console.log('Extracted spreadsheetId:', bucketsID);
      
      if (bucketsID) {
        // Update cookie with BucketsID
        const updatedProfile = { 
          ...cookie.profile, 
          bucketsID: bucketsID 
        };
        writeUserCookie({
          ...cookie,
          profile: updatedProfile
        });
        console.log('Cookie updated with BucketsID:', bucketsID);
      } else {
        console.warn('No spreadsheetId found in response:', responseData);
      }

      setHasProblems(true);
      setJustGenerated(true); // Prevent auto-popup while we wait for sheet to update
      
      console.log('Waiting 3 seconds for Google Sheets to update...');
      await new Promise(resolve => setTimeout(resolve, 3000)); // 3 second delay
      
      // First fetch attempt
      console.log('Fetching updated bucket data (attempt 1)...');
      await fetchBucketData();
      
      // Wait a bit more and fetch again to ensure we have the latest data
      console.log('Waiting 2 more seconds before final fetch...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      console.log('Fetching updated bucket data (attempt 2)...');
      await fetchBucketData();
      
      console.log('Data refresh complete');
    } catch (error) {
      console.error('Error generating micro problems:', error);
      alert('Failed to generate micro problems. Please try again.');
      setJustGenerated(false); // Reset on error
    } finally {
      setGenerating(false);
    }
  };

  const handleCloseEditor = () => {
    setEditingBucket(null);
    // Refresh data and update credits
    fetchBucketData();
    updateRemainingCredits();
  };

  // Generating state (AI processing)
  if (generating) {
    return (
      <div style={{ padding: '40px' }}>
        <AIProcessingScreen 
          sectionName="Micro Problems"
          estimatedTime="2-3 minutes"
        />
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="dashboard-panel">
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '400px',
          flexDirection: 'column',
          gap: '16px'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7f5',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ color: '#6b6b7e', fontSize: '16px' }}>Loading your buckets...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="dashboard-panel">
        <div style={{ marginBottom: '32px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            <h2 style={{ fontSize: '28px', fontWeight: 600, color: '#1a1a2e', margin: 0 }}>
              Micro Problems
            </h2>
            
            {/* Credits Badge */}
            {remainingCredits !== null && (
              <div style={{
                display: 'inline-block',
                padding: '6px 16px',
                background: remainingCredits > 0 
                  ? 'rgba(16, 185, 129, 0.1)' // Green when in credit
                  : 'rgba(239, 68, 68, 0.1)', // Red when out
                color: remainingCredits > 0 
                  ? '#10b981' 
                  : '#ef4444',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: 600
              }}>
                {remainingCredits === 999 
                  ? '✨ Unlimited Generations'
                  : `${remainingCredits} Generation${remainingCredits !== 1 ? 's' : ''} Remaining Today`
                }
              </div>
            )}
          </div>
          
          <p style={{ fontSize: '16px', color: '#6b6b7e', lineHeight: '1.6' }}>
            {hasProblems 
              ? 'View and edit your 25 micro-problems for each content bucket. These become targeted lead magnets and content topics.'
              : 'Generate 25 specific micro-problems for each bucket based on your profile. Click any bucket to get started.'
            }
          </p>
        </div>

        {/* Error Message (if any) */}
        {error && (
          <div style={{
            padding: '16px 20px',
            background: '#fff3cd',
            border: '1px solid #ffc107',
            borderRadius: '12px',
            marginBottom: '24px'
          }}>
            <p style={{ fontSize: '14px', color: '#856404', margin: 0 }}>
              ⚠️ Unable to fetch latest data from server. Showing cached data. Error: {error}
            </p>
          </div>
        )}

        {/* 6 Bucket Cards - 3x2 Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))',
          gap: '24px',
          maxWidth: '1600px'
        }}>
          {buckets.map((bucket) => (
            <div
              key={bucket.number}
              style={{
                background: 'white',
                border: '2px solid #e5e7f5',
                borderRadius: '16px',
                padding: '24px',
                transition: 'all 0.2s',
                display: 'flex',
                flexDirection: 'column'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#667eea';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e5e7f5';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Bucket Number Badge */}
              <div style={{
                display: 'inline-block',
                width: 'fit-content',
                padding: '4px 12px',
                background: 'rgba(102, 126, 234, 0.1)',
                color: '#667eea',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 600,
                marginBottom: '16px'
              }}>
                Bucket {bucket.number}
              </div>

              {/* Bucket Name */}
              <h3 style={{
                fontSize: '20px',
                fontWeight: 600,
                color: '#1a1a2e',
                marginBottom: '12px',
                lineHeight: '1.3'
              }}>
                {bucket.name}
              </h3>

              {/* Bucket Description */}
              <p style={{
                fontSize: '14px',
                color: '#6b6b7e',
                lineHeight: '1.6',
                marginBottom: '20px',
                flex: 1
              }}>
                {bucket.description}
              </p>

              {/* Edit Micro Problems Button */}
              <button
                onClick={() => handleEditMicroProblems(bucket.number)}
                style={{
                  padding: '12px 24px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  width: '100%'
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
                {(source === 'generate' && userProfile?.bucketsID)
                  ? 'Generate Content for this Bucket'
                  : 'View / Edit Micro Problems'
                }
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Generate Modal */}
      <GenerateMicroProblemsModal
        isOpen={showGenerateModal}
        onCancel={handleGenerateCancel}
        onUpdateBuckets={handleUpdateBuckets}
        onContinue={handleGenerateContinue}
      />

      {/* Editor Modal */}
      {editingBucket && (
        <MicroProblemsEditor
          bucketNumber={editingBucket.number}
          bucketName={editingBucket.name}
          bucketDescription={editingBucket.description}
          onClose={handleCloseEditor}
        />
      )}
    </>
  );
}