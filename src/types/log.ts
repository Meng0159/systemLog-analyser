export interface LogEntry {
    level: 'INFO' | 'WARNING' | 'ERROR' | 'DEBUG';
    message: string;
    timestamp: string;
    logger: string;
    module: string;
    function: string;
    line: number;
    thread_name: string;
    exc_info?: string;
  }
  
  export interface LogStats {
    total: number;
    info: number;
    warning: number;
    error: number;
    debug: number;
  }
  
  export interface FilterState {
    levels: string[];
    loggers: string[];
    modules: string[];
    functions: string[];
    searchText: string;
    selectedDates: string[];
  }
  
  export interface ParsedData {
    logs: LogEntry[];
    uniqueLoggers: string[];
    uniqueModules: string[];
    uniqueFunctions: string[];
    uniqueDates: string[];
  }
  