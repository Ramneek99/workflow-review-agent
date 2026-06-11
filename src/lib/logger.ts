import fs from 'fs';
import path from 'path';

const LOG_DIR = path.join(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'review.log');

/**
 * Simple file logger for the review API.
 * Logs are written to /logs/review.log in the project root.
 */
function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function formatTimestamp(): string {
  return new Date().toISOString();
}

function writeLog(level: string, message: string, data?: Record<string, unknown>) {
  ensureLogDir();
  const entry = {
    timestamp: formatTimestamp(),
    level,
    message,
    ...(data ? { data } : {}),
  };
  const line = JSON.stringify(entry) + '\n';

  // Append to log file
  fs.appendFileSync(LOG_FILE, line, 'utf-8');

  // Also log to console for dev server visibility
  if (level === 'ERROR') {
    console.error(`[${level}] ${message}`, data || '');
  } else {
    console.log(`[${level}] ${message}`, data || '');
  }
}

export const logger = {
  info: (message: string, data?: Record<string, unknown>) => writeLog('INFO', message, data),
  warn: (message: string, data?: Record<string, unknown>) => writeLog('WARN', message, data),
  error: (message: string, data?: Record<string, unknown>) => writeLog('ERROR', message, data),
};
