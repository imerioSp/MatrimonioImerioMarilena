// lib/constants.js - Configuration constants for the application

// RSVP Configuration
const RSVP_DEADLINE_DAYS = 30; // Days before event when RSVP closes
const CAPACITY = 100; // Maximum total confirmed guests
const REMINDER_COOLDOWN_DAYS = 7; // Minimum days between reminders per guest

// RSVP status values shared by the reminder, deadline and wait-list engine
const RSVP_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  DECLINED: 'declined',
  EXPIRED: 'scaduto',
  WAITING: 'waiting',
});

// Email Configuration (existing)
const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@example.com';
const EMAIL_REPLY_TO = process.env.EMAIL_REPLY_TO || 'info@example.com';

// Token Configuration (existing)
const TOKEN_EXPIRY_HOURS = 24 * 30; // 30 days
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'dev-secret-change-in-production';

// Rate Limit Configuration (existing)
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 100;
const ADMIN_RATE_LIMIT_MAX_REQUESTS = 20;

// Storage Configuration (existing)
const STORAGE_PATH = process.env.STORAGE_PATH || './data';

module.exports = {
  RSVP_DEADLINE_DAYS,
  CAPACITY,
  REMINDER_COOLDOWN_DAYS,
  RSVP_STATUS,
  EMAIL_FROM,
  EMAIL_REPLY_TO,
  TOKEN_EXPIRY_HOURS,
  TOKEN_SECRET,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
  ADMIN_RATE_LIMIT_MAX_REQUESTS,
  STORAGE_PATH,
};
