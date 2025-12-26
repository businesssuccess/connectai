import React, { useState, useEffect } from 'react';

/**
 * UsersPanel - Admin-only user management with spreadsheet-style editing
 * Features:
 * - Inline editing for all fields (except Permission - view only)
 * - Toggle switches for Active and DailyEmailEnabled
 * - Click column headers to sort
 * - Auto-save on blur/toggle change
 * - Date formatting: Display "MM Day YYYY", store "YYYY-MM-DD"
 */
export default function UsersPanel({ userProfile, config }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [savingUsers, setSavingUsers] = useState(new Set());
  const [editingValues, setEditingValues] = useState({}); // Track original values before editing // Track which users are being saved

  const WEBHOOK_BASE = 'https://automation.connectingpieces.com/webhook';

  // Permission hierarchy for sorting
  const permissionOrder = {
    'Admin': 1,
    'Connect': 2,
    'ULB': 3,
    'User': 4,
    'Trial': 5,
    'Expired': 6
  };

  // Fetch all users on mount
  useEffect(() => {
    console.log('🚀 UsersPanel component mounted');
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    console.log('🔄 UsersPanel: Starting fetchUsers...');
    setLoading(true);
    setError(null);
    
    try {
      console.log('📡 Fetching from:', `${WEBHOOK_BASE}/connect-ai-get-users`);
      const response = await fetch(`${WEBHOOK_BASE}/connect-ai-get-users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      console.log('📨 Response status:', response.status, response.statusText);

      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('📦 Raw data received:', data);
      console.log('📦 Data type:', typeof data);
      console.log('📦 Data is array?', Array.isArray(data));
      console.log('📦 Data keys:', Object.keys(data));
      
      // Handle multiple response formats:
      // 1. Direct array: [{...}, {...}]
      // 2. Single object: {...}
      // 3. Wrapped array: {users: [{...}, {...}]}
      let usersArray;
      if (Array.isArray(data)) {
        console.log('✅ Format: Direct array');
        usersArray = data;
      } else if (data.users && Array.isArray(data.users)) {
        console.log('✅ Format: Wrapped array in .users property');
        usersArray = data.users;
      } else if (data.Email || data.row_number) {
        console.log('⚠️ Format: Single object (wrapping in array)');
        // Single user object - wrap it in an array
        usersArray = [data];
      } else {
        console.log('❌ Format: Unknown/empty');
        usersArray = [];
      }
      
      console.log('👥 Users array length:', usersArray.length);
      console.log('👥 First user:', usersArray[0]);
      
      // Apply initial sorting: Active=true first, then by permission level
      const sortedUsers = sortUsersInitial(usersArray);
      console.log('✅ Sorted users count:', sortedUsers.length);
      setUsers(sortedUsers);
    } catch (err) {
      console.error('❌ Error fetching users:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      console.log('✅ UsersPanel: fetchUsers complete');
    }
  };

  // Initial sort: Active=true first, then by permission hierarchy
  const sortUsersInitial = (usersList) => {
    return [...usersList].sort((a, b) => {
      // First, sort by Active status (true first)
      if (a.Active !== b.Active) {
        return b.Active ? 1 : -1;
      }
      
      // Then sort by permission hierarchy
      const orderA = permissionOrder[a.Permission] || 999;
      const orderB = permissionOrder[b.Permission] || 999;
      return orderA - orderB;
    });
  };

  // Handle column header click for sorting
  const handleSort = (key) => {
    let direction = 'asc';
    
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    
    setSortConfig({ key, direction });
    
    const sortedUsers = [...users].sort((a, b) => {
      let aVal = a[key];
      let bVal = b[key];
      
      // Handle boolean values
      if (typeof aVal === 'boolean') {
        aVal = aVal ? 1 : 0;
        bVal = bVal ? 1 : 0;
      }
      
      // Handle permission sorting by hierarchy
      if (key === 'Permission') {
        aVal = permissionOrder[aVal] || 999;
        bVal = permissionOrder[bVal] || 999;
      }
      
      // Handle string comparison
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    
    setUsers(sortedUsers);
  };

  // Format date for display: "DD Mon YYYY" (e.g., "12 Dec 2025")
  const formatDateForDisplay = (dateStr) => {
    if (!dateStr) return '';
    
    try {
      // If already in display format (e.g., "12 Dec 2025"), return as-is
      const displayFormatRegex = /^\d{1,2}\s[A-Z][a-z]{2}\s\d{4}$/;
      if (displayFormatRegex.test(dateStr.trim())) {
        return dateStr.trim();
      }
      
      // Try parsing various formats
      let date;
      
      // Handle "26 November 2025 - 16:52 ET" format
      if (dateStr.includes(' - ')) {
        const datePart = dateStr.split(' - ')[0].trim();
        date = new Date(datePart);
      } else {
        date = new Date(dateStr);
      }
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        // Return original if can't parse
        return dateStr.trim();
      }
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const day = date.getDate();
      const month = months[date.getMonth()];
      const year = date.getFullYear();
      
      return `${day} ${month} ${year}`;
    } catch (err) {
      // Return original string if any error
      return dateStr ? dateStr.trim() : '';
    }
  };

  // Format date for storage: "YYYY-MM-DD"
  const formatDateForStorage = (displayDate) => {
    if (!displayDate) return '';
    
    try {
      const trimmed = displayDate.trim();
      
      // If already in YYYY-MM-DD format, return as-is
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return trimmed;
      }
      
      // Parse "12 Dec 2025" format
      const parts = trimmed.split(' ');
      if (parts.length !== 3) return displayDate;
      
      const day = parts[0].padStart(2, '0');
      const monthStr = parts[1];
      const year = parts[2];
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthNum = months.indexOf(monthStr) + 1;
      
      if (monthNum === 0) return displayDate;
      
      const month = String(monthNum).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (err) {
      return displayDate;
    }
  };

  // Update user data (auto-save)
  const updateUser = async (email, updatedFields) => {
    // Add email to saving set
    setSavingUsers(prev => new Set(prev).add(email));
    
    try {
      // Find the user to get all their details
      const user = users.find(u => u.Email === email);
      if (!user) {
        throw new Error('User not found');
      }
      
      // Merge updated fields with existing user data
      const updatedUser = { ...user, ...updatedFields };
      
      // Send all user details to webhook
      const response = await fetch(`${WEBHOOK_BASE}/connect-ai-update-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser)
      });

      if (!response.ok) {
        throw new Error(`Failed to update user: ${response.statusText}`);
      }

      // Update local state
      setUsers(prevUsers =>
        prevUsers.map(u =>
          u.Email === email ? updatedUser : u
        )
      );
      
      console.log(`✅ User ${email} updated successfully`);
    } catch (err) {
      console.error('Error updating user:', err);
      alert(`Failed to update user: ${err.message}`);
    } finally {
      // Remove email from saving set
      setSavingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(email);
        return newSet;
      });
    }
  };

  // Handle toggle change (Active or DailyEmailEnabled)
  const handleToggleChange = (email, field, currentValue) => {
    updateUser(email, { [field]: !currentValue });
  };

  // Handle field focus (capture original value)
  const handleFieldFocus = (email, field, value) => {
    setEditingValues(prev => ({
      ...prev,
      [`${email}-${field}`]: value
    }));
  };

  // Handle field blur (auto-save only if changed)
  const handleFieldBlur = (email, field, value) => {
    // Find current user
    const user = users.find(u => u.Email === email);
    if (!user) return;
    
    // Get original value before editing
    const originalValue = editingValues[`${email}-${field}`];
    
    // For date fields, convert display format to storage format
    if (field === 'StartDate' || field === 'LastLogin') {
      value = formatDateForStorage(value);
    }
    
    // Only update if value actually changed
    if (originalValue !== value) {
      updateUser(email, { [field]: value });
    }
    
    // Clear the editing value
    setEditingValues(prev => {
      const newValues = { ...prev };
      delete newValues[`${email}-${field}`];
      return newValues;
    });
  };

  // Handle field change (update local state immediately for responsive UI)
  const handleFieldChange = (email, field, value) => {
    setUsers(prevUsers =>
      prevUsers.map(u =>
        u.Email === email ? { ...u, [field]: value } : u
      )
    );
  };

  // Refresh button handler - refetch data AND reset to default sorting
  const handleRefresh = () => {
    setSortConfig({ key: null, direction: 'asc' }); // Reset sorting
    fetchUsers(); // Refetch from webhook (which applies initial sort)
  };

  // Generate auth token (matches ClickFunnels button logic)
  const generateAuthToken = () => {
    const ts = Math.floor(Date.now() / 1000);
    const checksum = ((ts % 97) + 11).toString();
    return `${ts}.${checksum}`;
  };

  // Open Connect AI logged in as this user
  const handleLoginAsUser = (user) => {
    const authToken = generateAuthToken();
    const params = new URLSearchParams({
      name: user.FirstName || '',
      last_name: user.LastName || '',
      email: user.Email || '',
      utm_source: '',
      utm_medium: '',
      utm_campaign: '',
      utm_term: '',
      utm_content: '',
      p: user.PermissionCode || '1272354', // Default to 'User' if not set
      auth: authToken
    });
    
    const url = `https://connectai.connectingpieces.com/home?${params.toString()}`;
    
    // Log URL to console for easy copying if needed
    console.log('Login as user URL:', url);
    
    return url;
  };


  if (loading) {
    return (
      <div className="dashboard-panel">
        <h2>Users</h2>
        <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
          <p>Loading users...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-panel">
        <h2>Users</h2>
        <div style={{ textAlign: 'center', padding: '40px', color: '#e74c3c' }}>
          <p>Error loading users: {error}</p>
          <button 
            onClick={handleRefresh}
            style={{
              marginTop: '16px',
              padding: '8px 16px',
              background: '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ margin: 0 }}>Users Management</h2>
          <span style={{
            padding: '4px 12px',
            background: '#10b981',
            color: 'white',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 600
          }}>
            Active {users.filter(u => u.Active === true && u.Permission !== 'Admin').length}
          </span>
          <span style={{
            padding: '4px 12px',
            background: '#ef4444',
            color: 'white',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 600
          }}>
            Churned {users.filter(u => (u.Active === false || u.Permission === 'Expired') && u.Permission !== 'Admin').length}
          </span>
        </div>
        <button 
          onClick={handleRefresh}
          style={{
            padding: '8px 16px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          🔄 Refresh
        </button>
      </div>
      
      <p style={{ marginBottom: '24px', color: '#666' }}>
        Manage all Connect AI users. Click column headers to sort. Edit fields directly and changes save automatically.
      </p>

      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('Active')} className="sortable col-active">
                Active {sortConfig.key === 'Active' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('Email')} className="sortable col-email">
                Email {sortConfig.key === 'Email' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('FirstName')} className="sortable col-name">
                First Name {sortConfig.key === 'FirstName' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('LastName')} className="sortable col-name">
                Last Name {sortConfig.key === 'LastName' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('Permission')} className="sortable col-type">
                User Type {sortConfig.key === 'Permission' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('Onboarded')} className="sortable col-onboarded">
                Onboarded {sortConfig.key === 'Onboarded' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('StartDate')} className="sortable col-date">
                Content Start {sortConfig.key === 'StartDate' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('DailyEmailEnabled')} className="sortable col-toggle">
                Daily Email {sortConfig.key === 'DailyEmailEnabled' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('LastLogin')} className="sortable col-last-login">
                Last Login {sortConfig.key === 'LastLogin' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th className="col-login">
                Login As
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.Email} className={savingUsers.has(user.Email) ? 'saving' : ''}>
                {/* Active Toggle */}
                <td className="toggle-cell">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={user.Active || false}
                      onChange={() => handleToggleChange(user.Email, 'Active', user.Active)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </td>

                {/* Email - Editable */}
                <td>
                  <input
                    type="email"
                    className="editable-field"
                    value={user.Email || ''}
                    onFocus={(e) => handleFieldFocus(user.Email, 'Email', e.target.value)}
                    onChange={(e) => handleFieldChange(user.Email, 'Email', e.target.value)}
                    onBlur={(e) => handleFieldBlur(user.Email, 'Email', e.target.value)}
                  />
                </td>

                {/* First Name - Editable */}
                <td>
                  <input
                    type="text"
                    className="editable-field"
                    value={user.FirstName || ''}
                    onFocus={(e) => handleFieldFocus(user.Email, 'FirstName', e.target.value)}
                    onChange={(e) => handleFieldChange(user.Email, 'FirstName', e.target.value)}
                    onBlur={(e) => handleFieldBlur(user.Email, 'FirstName', e.target.value)}
                  />
                </td>

                {/* Last Name - Editable */}
                <td>
                  <input
                    type="text"
                    className="editable-field"
                    value={user.LastName || ''}
                    onFocus={(e) => handleFieldFocus(user.Email, 'LastName', e.target.value)}
                    onChange={(e) => handleFieldChange(user.Email, 'LastName', e.target.value)}
                    onBlur={(e) => handleFieldBlur(user.Email, 'LastName', e.target.value)}
                  />
                </td>

                {/* Permission - Read-only */}
                <td className="permission-cell">
                  <span className={`permission-badge permission-${(user.Permission || '').toLowerCase()}`}>
                    {user.Permission || 'User'}
                  </span>
                </td>

                {/* Onboarded - Green dot (+ MP if BucketsID exists) for true, nothing for false */}
                <td className="centered-cell">
                  {user.Onboarded && (
                    <div 
                      className="onboarded-container"
                      onClick={() => handleToggleChange(user.Email, 'Onboarded', user.Onboarded)}
                      style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                      title="Onboarded: Click to unmark"
                    >
                      <span className="onboarded-indicator">●</span>
                      {user.BucketsID && (
                        <span className="mp-indicator">MP</span>
                      )}
                    </div>
                  )}
                  {!user.Onboarded && (
                    <span 
                      className="onboarded-indicator-empty"
                      onClick={() => handleToggleChange(user.Email, 'Onboarded', user.Onboarded)}
                      style={{ cursor: 'pointer' }}
                      title="Not onboarded: Click to mark"
                    >
                      ○
                    </span>
                  )}
                </td>

                {/* Start Date - Date picker with hidden input trick */}
                <td className="date-cell">
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    {/* Hidden date input that handles the actual date picking */}
                    <input
                      type="date"
                      id={`date-picker-${user.Email}`}
                      style={{ 
                        position: 'absolute',
                        opacity: 0,
                        width: 0,
                        height: 0,
                        pointerEvents: 'none'
                      }}
                      value={user.StartDate ? formatDateForStorage(formatDateForDisplay(user.StartDate)) : ''}
                      onFocus={(e) => handleFieldFocus(user.Email, 'StartDate', e.target.value)}
                      onChange={(e) => {
                        const isoDate = e.target.value;
                        handleFieldChange(user.Email, 'StartDate', isoDate);
                        handleFieldBlur(user.Email, 'StartDate', isoDate);
                      }}
                    />
                    
                    {/* Visible display - shows date or nothing when empty */}
                    <input
                      type="text"
                      className="editable-field date-display"
                      value={user.StartDate ? formatDateForDisplay(user.StartDate).replace(/\n/g, '').trim() : ''}
                      placeholder=""
                      readOnly
                      onClick={() => {
                        document.getElementById(`date-picker-${user.Email}`).showPicker();
                      }}
                      style={{
                        cursor: 'pointer',
                        width: '100%',
                        paddingRight: '25px',
                        fontSize: '14px',
                        color: '#666',
                        textAlign: 'left',
                        border: 'none',
                        background: 'transparent'
                      }}
                    />
                    
                    {/* Calendar icon overlay - black calendar */}
                    <span 
                      onClick={() => {
                        document.getElementById(`date-picker-${user.Email}`).showPicker();
                      }}
                      style={{
                        position: 'absolute',
                        right: '6px',
                        cursor: 'pointer',
                        fontSize: '16px',
                        filter: 'grayscale(100%)',
                        opacity: '0.7',
                        pointerEvents: 'auto'
                      }}
                    >
                      📅
                    </span>
                  </div>
                </td>

                {/* Daily Email Toggle */}
                <td className="toggle-cell">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={user.DailyEmailEnabled || false}
                      onChange={() => handleToggleChange(user.Email, 'DailyEmailEnabled', user.DailyEmailEnabled)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </td>

                {/* Last Login - Read-only display */}
                <td>
                  <div className="read-only-field">
                    {formatDateForDisplay(user.LastLogin) || '—'}
                  </div>
                </td>

                {/* Login As User */}
                <td className="login-as-cell">
                  <a
                    href={handleLoginAsUser(user)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="login-as-button"
                    title="Login as this user (Right-click → Open in incognito window)"
                  >
                    👤
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {users.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
          <p>No users found.</p>
          {console.log('⚠️ Showing empty state - users.length:', users.length)}
        </div>
      )}

      <style jsx>{`
        .users-table-container {
          overflow-x: auto;
          border: 1px solid #e0e0e0;
          border-radius: 8px;
          background: white;
        }

        .users-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }

        .users-table thead {
          background: #f8f9fa;
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .users-table th {
          padding: 7px 10px;
          text-align: left;
          font-weight: 600;
          color: #333;
          border-bottom: 2px solid #e0e0e0;
          white-space: nowrap;
          user-select: none;
        }

        /* Column-specific widths */
        .users-table .col-active {
          width: 70px;
          text-align: center;
        }

        .users-table .col-email {
          width: 365px;
          min-width: 345px;
        }

        .users-table .col-name {
          width: 240px;
        }

        .users-table .col-type {
          max-width: 70px;
          width: 70px;
          text-align: center;
        }

        .users-table .col-onboarded {
          width: 45px;
          text-align: center;
        }

        .users-table .col-date {
          width: 120px;
        }

        .users-table .col-toggle {
          width: 100px;
          text-align: center;
        }

        .users-table .col-last-login {
          width: 120px;
        }

        .users-table .col-login {
          width: 60px;
          text-align: center;
        }

        .login-as-cell {
          text-align: center;
        }

        .login-as-button {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 6px 12px;
          font-size: 18px;
          cursor: pointer;
          transition: all 0.2s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          color: inherit;
        }

        .login-as-button:hover {
          background: #f9fafb;
          border-color: #667eea;
          transform: scale(1.1);
          text-decoration: none;
        }

        .login-as-button:active {
          transform: scale(0.95);
        }


        .users-table th.sortable {
          cursor: pointer;
          transition: background 0.2s;
        }

        .users-table th.sortable:hover {
          background: #e9ecef;
        }

        .users-table td {
          padding: 4px 10px;
          border-bottom: 1px solid #f0f0f0;
          vertical-align: middle;
        }

        .users-table tbody tr {
          transition: background 0.2s;
        }

        .users-table tbody tr:hover {
          background: #f8f9fa;
        }

        .users-table tbody tr.saving {
          background: #fff3cd;
          opacity: 0.7;
        }

        .editable-field {
          width: 100%;
          height: 26px;
          padding: 3px 8px;
          border: 1px solid transparent;
          border-radius: 4px;
          font-size: 14px;
          line-height: 1.3;
          font-family: inherit;
          background: transparent;
          transition: all 0.2s;
          box-sizing: border-box;
        }

        .editable-field:hover {
          background: #f8f9fa;
          border-color: #e0e0e0;
        }

        .editable-field:focus {
          outline: none;
          background: white;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .toggle-cell {
          text-align: center;
          padding: 4px;
        }

        .centered-cell {
          text-align: center;
        }

        .onboarded-indicator {
          color: #10b981;
          font-size: 24px;
          line-height: 1;
          display: inline-block;
          transition: transform 0.2s;
        }

        .onboarded-container:hover .onboarded-indicator {
          transform: scale(1.2);
        }

        .onboarded-indicator-empty {
          color: transparent;
          font-size: 24px;
          line-height: 1;
          display: inline-block;
          transition: color 0.2s;
        }

        .onboarded-indicator-empty:hover {
          color: #e5e7eb;
        }

        .mp-indicator {
          font-size: 8px;
          font-weight: bold;
          color: #000000;
          line-height: 1;
        }

        .date-picker {
          cursor: pointer;
          color-scheme: light;
        }

        .date-display {
          cursor: pointer !important;
          background: transparent !important;
          border: none !important;
        }

        .date-display:hover {
          background: transparent !important;
          border: none !important;
        }

        .date-display:focus {
          outline: none !important;
          border: none !important;
          box-shadow: none !important;
          background: transparent !important;
        }

        .date-cell {
          cursor: pointer;
          min-width: 120px;
        }

        .read-only-field {
          padding: 4px 8px;
          font-size: 14px;
          color: #666;
          line-height: 1.3;
        }

        .toggle-switch {
          position: relative;
          display: inline-block;
          width: 44px;
          height: 24px;
        }

        .toggle-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }

        .toggle-slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: #ccc;
          transition: 0.3s;
          border-radius: 24px;
        }

        .toggle-slider:before {
          position: absolute;
          content: "";
          height: 18px;
          width: 18px;
          left: 3px;
          bottom: 3px;
          background-color: white;
          transition: 0.3s;
          border-radius: 50%;
        }

        .toggle-switch input:checked + .toggle-slider {
          background-color: #10b981;
        }

        .toggle-switch input:checked + .toggle-slider:before {
          transform: translateX(20px);
        }

        .permission-cell {
          text-align: center;
        }

        .editable-field.centered {
          text-align: center;
        }

        .permission-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .permission-admin {
          background: #504f4c;
          color: #ffffff;
        }

        .permission-connect {
          background: #e7f3ff;
          color: #0066cc;
        }

        .permission-ulb {
          background: #f3e8ff;
          color: #7c3aed;
        }

        .permission-user {
          background: #f0f0f0;
          color: #666;
        }

        .permission-trial {
          background: #fff9e6;
          color: #f39c12;
        }

        .permission-expired {
          background: #ffebee;
          color: #c62828;
        }

        @media (max-width: 1400px) {
          .users-table {
            font-size: 13px;
          }
          
          .users-table th,
          .users-table td {
            padding: 8px 12px;
          }
        }
      `}</style>
    </div>
  );
}