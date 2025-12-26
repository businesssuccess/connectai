/**
 * Micro Problems Credit System Configuration
 * 
 * Single source of truth for credit limits and checking logic.
 * Used by both MicroProblemsPanel and MicroProblemsEditor.
 */

import { readUserCookie, writeUserCookie } from '../utils/auth';

/**
 * Credit limits by permission type
 * Supports both permission IDs and permission names
 */
export const CREDIT_LIMITS = {
  // By ID
  '1272351': 999,  // Admin - unlimited
  '1272352': 1,    // Connect - 1 per day
  '1272353': 1,    // ULB - 1 per day
  '1272354': 1,    // User - 1 per day
  '1272355': 1,    // Trial - 1 per day
  '1272356': 0,    // Expired - 0 (no access)
  
  // By Name (for backwards compatibility with cookie)
  'Admin': 999,
  'Connect': 1,
  'ULB': 1,
  'User': 1,
  'Trial': 1,
  'Expired': 0,
};

// Fallback default limit
const DEFAULT_CREDIT_LIMIT = 1;

/**
 * Get the daily credit limit for the current user
 * @returns {number} Daily credit limit based on permission type
 */
export const getDailyLimit = (permissionType) => {
  if (!permissionType) return DEFAULT_CREDIT_LIMIT;
  return CREDIT_LIMITS[permissionType] || DEFAULT_CREDIT_LIMIT;
};

/**
 * Check if user has credits remaining for today
 * @returns {Object} { canGenerate: boolean, remaining: number, limit: number }
 */
export const checkDailyCredits = () => {
  const cookie = readUserCookie();
  const permissionType = cookie?.permissionType;
  const dailyLimit = getDailyLimit(permissionType);
  
  // Admin/unlimited users
  if (dailyLimit === 999) {
    return { canGenerate: true, remaining: 999, limit: 999 };
  }
  
  // Expired users
  if (dailyLimit === 0) {
    return { canGenerate: false, remaining: 0, limit: 0 };
  }
  
  const today = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York' });
  
  // Get current credit data
  const creditData = cookie?.microproblem_content || { date: '', count: 0 };
  
  // If it's a new day, reset the counter
  if (creditData.date !== today) {
    return { canGenerate: true, remaining: dailyLimit, limit: dailyLimit };
  }
  
  // Check if under limit
  const remaining = dailyLimit - creditData.count;
  return { canGenerate: remaining > 0, remaining, limit: dailyLimit };
};

/**
 * Increment the daily credit counter
 */
export const incrementCredits = () => {
  const cookie = readUserCookie();
  const permissionType = cookie?.permissionType;
  const dailyLimit = getDailyLimit(permissionType);
  
  // Skip credit tracking for unlimited users
  if (dailyLimit === 999) {
    return;
  }
  
  // Skip for expired users (they shouldn't be able to get here anyway)
  if (dailyLimit === 0) {
    return;
  }
  
  const today = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York' });
  
  // Get or initialize credit data
  const creditData = cookie?.microproblem_content || { date: '', count: 0 };
  
  // If it's a new day, reset the counter
  if (creditData.date !== today) {
    creditData.date = today;
    creditData.count = 0;
  }
  
  // Increment the counter
  creditData.count += 1;
  
  // Update cookie
  const updatedCookie = {
    ...cookie,
    microproblem_content: creditData
  };
  
  writeUserCookie(updatedCookie);
  
  console.log(`Credit used. Total today: ${creditData.count}/${dailyLimit}`);
};