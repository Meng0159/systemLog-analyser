import { LogEntry, LogStats, FilterState, ParsedData } from '@/types/log';

export function parseLogData(content: string): ParsedData {
  const lines = content.trim().split('\n');
  const logs: LogEntry[] = [];
  const uniqueLoggers = new Set<string>();
  const uniqueModules = new Set<string>();
  const uniqueFunctions = new Set<string>();
  const uniqueDates = new Set<string>();

  for (const line of lines) {
    if (line.trim()) {
      try {
        const logEntry: LogEntry = JSON.parse(line);
        logs.push(logEntry);
        uniqueLoggers.add(logEntry.logger);
        uniqueModules.add(logEntry.module);
        uniqueFunctions.add(logEntry.function);

        // Extract date part (YYYY-MM-DD format)
        const date = new Date(logEntry.timestamp);
        const dateString = date.toLocaleDateString('en-CA'); // YYYY-MM-DD format
        uniqueDates.add(dateString);
      } catch (error) {
        console.warn('Failed to parse log line:', line, error);
      }
    }
  }

  // Sort by timestamp (newest first)
  logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return {
    logs,
    uniqueLoggers: Array.from(uniqueLoggers).sort(),
    uniqueModules: Array.from(uniqueModules).sort(),
    uniqueFunctions: Array.from(uniqueFunctions).sort(),
    uniqueDates: Array.from(uniqueDates).sort().reverse(), // Most recent dates first
  };
}

export function calculateStats(logs: LogEntry[]): LogStats {
  const stats: LogStats = {
    total: logs.length,
    info: 0,
    warning: 0,
    error: 0,
    debug: 0,
  };

  for (const log of logs) {
    switch (log.level.toLowerCase()) {
      case 'info':
        stats.info++;
        break;
      case 'warning':
        stats.warning++;
        break;
      case 'error':
        stats.error++;
        break;
      case 'debug':
        stats.debug++;
        break;
    }
  }

  return stats;
}

export function filterLogs(logs: LogEntry[], filters: FilterState): LogEntry[] {
  return logs.filter((log) => {
    // Level filter
    if (filters.levels.length > 0 && !filters.levels.includes(log.level)) {
      return false;
    }

    // Logger filter
    if (filters.loggers.length > 0 && !filters.loggers.includes(log.logger)) {
      return false;
    }

    // Module filter
    if (filters.modules.length > 0 && !filters.modules.includes(log.module)) {
      return false;
    }

    // Function filter
    if (filters.functions.length > 0 && !filters.functions.includes(log.function)) {
      return false;
    }

    // Date filter
    if (filters.selectedDates.length > 0) {
      const logDate = new Date(log.timestamp);
      const logDateString = logDate.toLocaleDateString('en-CA'); // YYYY-MM-DD format
      if (!filters.selectedDates.includes(logDateString)) {
        return false;
      }
    }

    // Text search filter
    if (filters.searchText) {
      const searchTerm = filters.searchText.toLowerCase();
      const searchableText = [
        log.message,
        log.logger,
        log.module,
        log.function,
        log.thread_name,
        log.exc_info || '',
      ].join(' ').toLowerCase();

      if (!searchableText.includes(searchTerm)) {
        return false;
      }
    }

    return true;
  });
}

export function formatTimestamp(timestamp: string): string {
  return new Date(timestamp).toLocaleString();
}

export function formatTimeOnly(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'UTC'
  });
}

export function formatTimeOnlyLocal(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export function formatTimeWithTimezone(timestamp: string): string {
  const utcTime = formatTimeOnly(timestamp);
  const localTime = formatTimeOnlyLocal(timestamp);
  return `${utcTime} UTC (${localTime} local)`;
}

export function truncateMessage(message: string, maxLength: number = 100): string {
  if (message.length <= maxLength) {
    return message;
  }
  return message.substring(0, maxLength) + '...';
}

export function getLevelColor(level: string): string {
  switch (level.toLowerCase()) {
    case 'error':
      return 'bg-red-500/20 text-red-700 border-red-500/30';
    case 'warning':
      return 'bg-orange-500/20 text-orange-700 border-orange-500/30';
    case 'info':
      return 'bg-blue-500/20 text-blue-700 border-blue-500/30';
    case 'debug':
      return 'bg-gray-500/20 text-gray-700 border-gray-500/30';
    default:
      return 'bg-gray-500/20 text-gray-700 border-gray-500/30';
  }
}
