import React, { useState, useEffect } from 'react';
import { readUserCookie } from '../../utils/auth';
import './CalendarPanel.css';

/**
 * Get current date in New York timezone
 * This ensures calendar highlights correct day regardless of user's location
 */
const getNewYorkDate = () => {
  // Get current time in New York timezone
  const nyTimeString = new Date().toLocaleString('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  
  // Parse the formatted string back to a Date object
  // Format: "MM/DD/YYYY, HH:mm:ss"
  const [datePart, timePart] = nyTimeString.split(', ');
  const [month, day, year] = datePart.split('/');
  const [hours, minutes, seconds] = timePart.split(':');
  
  return new Date(year, month - 1, day, hours, minutes, seconds);
};


/**
 * CalendarPanel - Content calendar with daily micro-problems
 * 
 * Features:
 * - Current month calendar (Mon-Fri by default)
 * - Cycles through 150 micro-problems from user's buckets
 * - Highlights current week
 * - Shows posting schedule (Profile, Group, Email)
 */
export default function CalendarPanel({ userProfile, userEmail }) {
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [microProblems, setMicroProblems] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const todayRef = React.useRef(null);

  // Configuration
  const SHOW_WEEKENDS = false; // Set to true to show Sat/Sun

  /**
   * Scroll to previous Wednesday when calendar loads
   * This shows the current week in context with previous days visible
   */
  React.useEffect(() => {
    if (calendarData && calendarData.length > 0) {
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        const today = getNewYorkDate(); // Use New York time
        const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri
        
        // Calculate days back to the Monday of current week
        const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // If Sunday, go back 6 days to Monday
        
        // Then go back 5 more days to previous Wednesday
        const daysToPreviousWednesday = daysToMonday + 5;
        
        // Calculate the date of previous Wednesday
        const previousWednesday = new Date(today);
        previousWednesday.setDate(today.getDate() - daysToPreviousWednesday);
        
        // Find the row for previous Wednesday
        const previousWednesdayDate = previousWednesday.getDate();
        const rowIndex = calendarData.findIndex(row => row.date === previousWednesdayDate);
        
        console.log('Today:', today.toLocaleDateString());
        console.log('Previous Wednesday date:', previousWednesday.toLocaleDateString());
        console.log('Previous Wednesday day:', previousWednesdayDate);
        console.log('Row index:', rowIndex);
        
        // If we found the row, scroll to it
        if (rowIndex >= 0) {
          const rows = document.querySelectorAll('.calendar-table tbody tr');
          if (rows[rowIndex]) {
            rows[rowIndex].scrollIntoView({ 
              behavior: 'smooth', 
              block: 'start',
              inline: 'nearest'
            });
          }
        } else {
          // Fallback: scroll to first row (start of month)
          const rows = document.querySelectorAll('.calendar-table tbody tr');
          if (rows[0]) {
            rows[0].scrollIntoView({ 
              behavior: 'smooth', 
              block: 'start',
              inline: 'nearest'
            });
          }
        }
      }, 100);
    }
  }, [calendarData]);

  /**
   * Fetch micro problems from webhook
   */
  useEffect(() => {
    const fetchMicroProblems = async () => {
      try {
        const cookie = readUserCookie();
        const email = cookie?.email || userEmail;
        const bucketsID = userProfile?.bucketsID || cookie?.profile?.bucketsID;

        if (!bucketsID) {
          setError('No buckets found. Please complete your micro-problems first.');
          setLoading(false);
          return;
        }

        console.log('Fetching micro problems for:', { email, bucketsID });

        const response = await fetch(
          'https://automation.connectingpieces.com/webhook/connect-ai-get-micro-problems',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email,
              bucketsID
            })
          }
        );

        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Response error:', errorText);
          throw new Error(`Failed to fetch micro problems: ${response.status} - ${errorText}`);
        }

        const responseText = await response.text();
        console.log('Raw response text:', responseText.substring(0, 500));
        
        let data;
        try {
          data = JSON.parse(responseText);
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          console.error('Response text:', responseText);
          throw new Error('Failed to parse response as JSON');
        }

        console.log('Parsed data type:', typeof data);
        console.log('Parsed data is array:', Array.isArray(data));
        console.log('Parsed data structure:', data);

        // Handle different possible response formats
        let sheetData, startDateData;

        // Format 1: Array with single object containing both StartDate and values (NEW FORMAT)
        if (Array.isArray(data) && data.length >= 1 && data[0].values && Array.isArray(data[0].values)) {
          console.log('✓ Array with single object format (StartDate + values)');
          sheetData = data[0];
          startDateData = data[0].StartDate || data[0].startDate || null;
        }
        // Format 2: Single object with values directly
        else if (data.values && Array.isArray(data.values)) {
          console.log('✓ Single object format with values array');
          sheetData = data;
          startDateData = data.StartDate || data.startDate || null;
        }
        // Format 3: Array with [sheetData, dateObject] (original expected format)
        else if (Array.isArray(data) && data.length >= 2 && data[0].values) {
          console.log('✓ Array format with separate date object');
          sheetData = data[0];
          startDateData = data.length >= 2 ? (data[1].StartDate || data[1].startDate) : null;
        }
        // Format 4: Wrapped in data property
        else if (data.data) {
          console.log('✓ Wrapped data format');
          if (Array.isArray(data.data)) {
            sheetData = data.data[0];
            startDateData = data.data.length >= 2 ? (data.data[1].StartDate || data.data[1].startDate) : null;
          } else {
            sheetData = data.data;
            startDateData = data.data.StartDate || data.data.startDate || null;
          }
        }
        else {
          console.error('❌ Unrecognized response format');
          console.error('Data structure:', JSON.stringify(data, null, 2).substring(0, 1000));
          throw new Error('Invalid response format: unable to parse structure. Check console for details.');
        }

        console.log('✓ Sheet data keys:', Object.keys(sheetData || {}));
        console.log('✓ Start date data:', startDateData);
        
        // Set start date (use today if not provided)
        if (startDateData) {
          const parsedDate = new Date(startDateData);
          setStartDate(parsedDate);
          console.log('✓ Start date set to:', parsedDate.toLocaleDateString());
        } else {
          console.warn('⚠️ No start date found, using today (NY time)');
          setStartDate(getNewYorkDate()); // Use New York time
        }

        // Validate sheet data
        if (!sheetData || !sheetData.values) {
          console.error('No values in sheet data:', sheetData);
          throw new Error('Invalid response format: missing values array');
        }

        const values = sheetData.values;
        console.log('✓ Values array length:', values.length);

        if (values.length < 2) {
          throw new Error('No problem data found: need at least 2 rows (headers + data)');
        }

        // values[0] = headers ["Bucket1", "Bucket2", ...]
        // values[1-25] = problem rows
        
        // Flatten micro problems: row by row, column by column
        // Skip row 0 (headers), process rows 1-25
        const flattened = [];
        
        for (let row = 1; row < values.length; row++) {
          const rowData = values[row];
          if (!rowData || !Array.isArray(rowData)) {
            console.warn(`Row ${row} is not an array, skipping`);
            continue;
          }
          
          // Each row should have 6 columns (Bucket1-Bucket6)
          for (let col = 0; col < Math.min(6, rowData.length); col++) {
            const problem = rowData[col];
            if (problem && typeof problem === 'string' && problem.trim()) {
              flattened.push(problem.trim());
            }
          }
        }

        console.log(`Loaded ${flattened.length} micro problems`);
        
        if (flattened.length === 0) {
          throw new Error('No micro problems found. Please generate your micro problems first.');
        }
        
        setMicroProblems(flattened);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching micro problems:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchMicroProblems();
  }, [userProfile, userEmail]);

  /**
   * Generate calendar data for current month
   */
  useEffect(() => {
    if (!microProblems.length || !startDate) return;

    const today = getNewYorkDate(); // Use New York time
    const year = today.getFullYear();
    const month = today.getMonth();

    // Get first and last day of current month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();

    // Calculate current week range
    const currentWeekStart = new Date(today);
    currentWeekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
    const currentWeekEnd = new Date(currentWeekStart);
    currentWeekEnd.setDate(currentWeekStart.getDate() + 6); // End of week (Saturday)

    // Determine if we need to include surrounding month days
    let startFromDate = firstDay;
    let endAtDate = lastDay;

    // If current week starts before the month, include those days
    if (currentWeekStart < firstDay) {
      startFromDate = new Date(currentWeekStart);
      console.log('Including previous month days from:', startFromDate.toLocaleDateString());
    }

    // If current week ends after the month, include those days
    if (currentWeekEnd > lastDay) {
      endAtDate = new Date(currentWeekEnd);
      console.log('Including next month days until:', endAtDate.toLocaleDateString());
    }

    // Generate calendar rows
    const calendar = [];
    const currentDate = new Date(startFromDate);

    while (currentDate <= endAtDate) {
      const dayOfWeek = currentDate.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      // Skip weekends if not showing them
      if (isWeekend && !SHOW_WEEKENDS) {
        currentDate.setDate(currentDate.getDate() + 1);
        continue;
      }

      // Check if this date is in the current week
      const isCurrentWeek = currentDate >= currentWeekStart && currentDate <= currentWeekEnd;
      const isToday = currentDate.toDateString() === today.toDateString();

      // Calculate which micro problem to show
      let weekdayOffset = 0;
      
      if (currentDate >= startDate) {
        // AFTER or ON start date: count forward from 0
        if (!SHOW_WEEKENDS) {
          // Count weekdays between startDate and current date
          let tempDate = new Date(startDate);
          weekdayOffset = 0;
          
          while (tempDate < currentDate) {
            const tempDay = tempDate.getDay();
            if (tempDay !== 0 && tempDay !== 6) {
              weekdayOffset++;
            }
            tempDate.setDate(tempDate.getDate() + 1);
          }
        } else {
          weekdayOffset = Math.floor((currentDate - startDate) / (1000 * 60 * 60 * 24));
        }
      } else {
        // BEFORE start date: count backward from 150
        if (!SHOW_WEEKENDS) {
          // Count weekdays between current date and startDate
          let tempDate = new Date(currentDate);
          let weekdaysBefore = 0;
          
          while (tempDate < startDate) {
            const tempDay = tempDate.getDay();
            if (tempDay !== 0 && tempDay !== 6) {
              weekdaysBefore++;
            }
            tempDate.setDate(tempDate.getDate() + 1);
          }
          
          // Count backwards from 150
          weekdayOffset = microProblems.length - weekdaysBefore;
        } else {
          const daysBefore = Math.floor((startDate - currentDate) / (1000 * 60 * 60 * 24));
          weekdayOffset = microProblems.length - daysBefore;
        }
      }

      // Get micro problem (cycle through 150)
      const problemIndex = weekdayOffset % microProblems.length;
      const microProblem = microProblems[problemIndex] || 'Loading...';

      // Determine which posts/emails for this day
      const posting = getPostingSchedule(dayOfWeek);

      calendar.push({
        date: currentDate.getDate(),
        dayName: getDayName(dayOfWeek),
        dayOfWeek,
        microProblem,
        posting,
        isCurrentWeek,
        isToday,
        isWeekend,
        isOtherMonth: currentDate.getMonth() !== month
      });

      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }

    setCalendarData(calendar);
  }, [microProblems, startDate]);

  /**
   * Get posting schedule for day of week
   */
  const getPostingSchedule = (dayOfWeek) => {
    // dayOfWeek: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
    
    // Monday(1), Wednesday(3), Friday(5): Profile & Page + Group
    if (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5) {
      return {
        profileAndPage: true,
        group: true,
        email: false
      };
    }
    
    // Tuesday(2), Thursday(4): Profile & Page + Email
    if (dayOfWeek === 2 || dayOfWeek === 4) {
      return {
        profileAndPage: true,
        group: false,
        email: true
      };
    }
    
    // Weekend: Optional
    return {
      profileAndPage: false,
      group: false,
      email: false,
      optional: true
    };
  };

  /**
   * Get day name from day of week number
   */
  const getDayName = (dayOfWeek) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
  };

  /**
   * Format date with ordinal suffix (1st, 2nd, 3rd, etc.)
   */
  const formatDateOrdinal = (date) => {
    const suffixes = ['th', 'st', 'nd', 'rd'];
    const value = date % 100;
    return date + (suffixes[(value - 20) % 10] || suffixes[value] || suffixes[0]);
  };

  /**
   * Get current month name
   */
  const getCurrentMonthName = () => {
    const today = getNewYorkDate(); // Use New York time
    return today.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  // Loading state
  if (loading) {
    return (
      <div className="dashboard-panel">
        <h2>Content Calendar</h2>
        <div className="calendar-loading">
          <p>Loading your content calendar...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="dashboard-panel">
        <h2>Content Calendar</h2>
        <div className="calendar-error">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  // No data state
  if (!calendarData || calendarData.length === 0) {
    return (
      <div className="dashboard-panel">
        <h2>Content Calendar</h2>
        <div className="calendar-empty">
          <p>No calendar data available. Please complete your micro-problems first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-panel calendar-panel">
      <div className="calendar-header">
        <div className="calendar-header-left">
          <h2>Content Calendar</h2>
          <p className="calendar-subtitle">Your automated content schedule for {getCurrentMonthName()}</p>
        </div>
        
        <div className="calendar-legend">
          <div className="legend-item">
            <span className="legend-indicator current-week-indicator"></span>
            <span>Current Week</span>
          </div>
          <div className="legend-item">
            <span className="legend-indicator today-indicator"></span>
            <span>Today</span>
          </div>
          {SHOW_WEEKENDS && (
            <div className="legend-item">
              <span className="optional">optional</span>
              <span>Weekend posts are optional</span>
            </div>
          )}
        </div>
      </div>

      <div className="calendar-container">
        <table className="calendar-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Day</th>
              <th className="micro-problem-col">Micro Problem</th>
              <th className="post-col">Post Profile & Page</th>
              <th className="post-col">Post Your Group</th>
              <th className="email-col">Email</th>
            </tr>
          </thead>
          <tbody>
            {calendarData.map((row, index) => (
              <tr 
                key={index}
                ref={row.isToday ? todayRef : null}
                className={`
                  ${row.isCurrentWeek ? 'current-week' : ''}
                  ${row.isToday ? 'today' : ''}
                  ${row.isWeekend ? 'weekend' : ''}
                  ${row.isOtherMonth ? 'other-month' : ''}
                `}
              >
                <td className="date-col">{formatDateOrdinal(row.date)}</td>
                <td className="day-col">{row.dayName}</td>
                <td className="micro-problem-col">{row.microProblem}</td>
                <td className="post-col">
                  {row.posting.optional ? (
                    <span className="optional">optional</span>
                  ) : row.posting.profileAndPage ? (
                    <span className="tick">✓</span>
                  ) : null}
                </td>
                <td className="post-col">
                  {row.posting.optional ? (
                    <span className="optional">optional</span>
                  ) : row.posting.group ? (
                    <span className="tick">✓</span>
                  ) : null}
                </td>
                <td className="email-col">
                  {row.posting.optional ? (
                    <span className="optional">optional</span>
                  ) : row.posting.email ? (
                    <span className="tick">✓</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}