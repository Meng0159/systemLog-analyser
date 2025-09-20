'use client';

import React, { useState, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { FilterState, ParsedData } from '@/types/log';
import { parseLogData, calculateStats, filterLogs, formatTimeOnly, truncateMessage, getLevelColor } from '@/lib/log-utils';
import { Upload, Search, Filter, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

const LogAnalyzer = () => {
  const [data, setData] = useState<ParsedData | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    levels: [],
    loggers: [],
    modules: [],
    functions: [],
    searchText: '',
    selectedDates: [],
  });
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredLogs = useMemo(() => {
    if (!data) return [];
    return filterLogs(data.logs, filters);
  }, [data, filters]);

  // Get available options based on selected levels
  const availableOptions = useMemo(() => {
    if (!data) return { loggers: [], modules: [], functions: [], dates: [] };
    
    // If no levels are selected, show all options
    if (filters.levels.length === 0) {
      return {
        loggers: data.uniqueLoggers,
        modules: data.uniqueModules,
        functions: data.uniqueFunctions,
        dates: data.uniqueDates,
      };
    }
    
    // Filter logs by selected levels first
    const levelFilteredLogs = data.logs.filter(log => filters.levels.includes(log.level));
    
    const availableLoggers = new Set<string>();
    const availableModules = new Set<string>();
    const availableFunctions = new Set<string>();
    const availableDates = new Set<string>();
    
    levelFilteredLogs.forEach(log => {
      availableLoggers.add(log.logger);
      availableModules.add(log.module);
      availableFunctions.add(log.function);
      const date = new Date(log.timestamp);
      const dateString = date.toLocaleDateString('en-CA');
      availableDates.add(dateString);
    });
    
    return {
      loggers: Array.from(availableLoggers).sort(),
      modules: Array.from(availableModules).sort(),
      functions: Array.from(availableFunctions).sort(),
      dates: Array.from(availableDates).sort().reverse(),
    };
  }, [data, filters.levels]);

  const stats = useMemo(() => {
    return calculateStats(filteredLogs);
  }, [filteredLogs]);

  const loadSampleData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/DoseReview.txt');
      const content = await response.text();
      const parsedData = parseLogData(content);
      setData(parsedData);
      // Initialize filters to show all data
      setFilters(prev => ({
        ...prev,
        levels: ['INFO', 'WARNING', 'ERROR', 'DEBUG'],
        loggers: parsedData.uniqueLoggers,
        modules: parsedData.uniqueModules,
        functions: parsedData.uniqueFunctions,
        selectedDates: parsedData.uniqueDates,
      }));
    } catch (error) {
      console.error('Failed to load sample data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = parseLogData(content);
        setData(parsedData);
        // Initialize filters to show all data
        setFilters(prev => ({
          ...prev,
          levels: ['INFO', 'WARNING', 'ERROR', 'DEBUG'],
          loggers: parsedData.uniqueLoggers,
          modules: parsedData.uniqueModules,
          functions: parsedData.uniqueFunctions,
          selectedDates: parsedData.uniqueDates,
        }));
      } catch (error) {
        console.error('Failed to parse file:', error);
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsText(file);
  };

  const toggleLevelFilter = (level: string) => {
    setFilters(prev => ({
      ...prev,
      levels: prev.levels.includes(level)
        ? prev.levels.filter(l => l !== level)
        : [...prev.levels, level]
    }));
  };

  const toggleLoggerFilter = (logger: string) => {
    setFilters(prev => ({
      ...prev,
      loggers: prev.loggers.includes(logger)
        ? prev.loggers.filter(l => l !== logger)
        : [...prev.loggers, logger]
    }));
  };

  const toggleModuleFilter = (module: string) => {
    setFilters(prev => ({
      ...prev,
      modules: prev.modules.includes(module)
        ? prev.modules.filter(m => m !== module)
        : [...prev.modules, module]
    }));
  };

  const toggleFunctionFilter = (func: string) => {
    setFilters(prev => ({
      ...prev,
      functions: prev.functions.includes(func)
        ? prev.functions.filter(f => f !== func)
        : [...prev.functions, func]
    }));
  };

  const toggleDateFilter = (date: string) => {
    setFilters(prev => ({
      ...prev,
      selectedDates: prev.selectedDates.includes(date)
        ? prev.selectedDates.filter(d => d !== date)
        : [...prev.selectedDates, date]
    }));
  };

  const toggleRowExpansion = (index: number) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const clearFilters = () => {
    setFilters({
      levels: [],
      loggers: [],
      modules: [],
      functions: [],
      searchText: '',
      selectedDates: [],
    });
  };

  const selectAllLevels = () => {
    setFilters(prev => ({
      ...prev,
      levels: ['INFO', 'WARNING', 'ERROR', 'DEBUG']
    }));
  };

  const selectAllLoggers = () => {
    setFilters(prev => ({
      ...prev,
      loggers: availableOptions.loggers
    }));
  };

  const selectAllModules = () => {
    setFilters(prev => ({
      ...prev,
      modules: availableOptions.modules
    }));
  };

  const selectAllFunctions = () => {
    setFilters(prev => ({
      ...prev,
      functions: availableOptions.functions
    }));
  };

  const selectAllDates = () => {
    setFilters(prev => ({
      ...prev,
      selectedDates: availableOptions.dates
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-white">
            Log Analysis Dashboard
          </h1>
          <p className="text-slate-300 text-lg">
            Advanced log filtering, searching, and analysis
          </p>
        </div>

        {/* File Upload Section */}
        <Card className="p-6 bg-white/10 backdrop-blur-md border-white/20">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <Button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
              disabled={isLoading}
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload File
            </Button>
            <Button
              onClick={loadSampleData}
              variant="outline"
              className="border-white/30 hover:bg-white/10 hover:text-white text-[#858080]"
              disabled={isLoading}
            >
              {isLoading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
              Load Local Data
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.jsonl,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </Card>

        {data && (
          <>
            {/* Statistics Dashboard */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Card className="p-4 bg-white/10 backdrop-blur-md border-white/20">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{stats.total}</div>
                  <div className="text-slate-300 text-sm">Total Logs</div>
                </div>
              </Card>
              <Card className="p-4 bg-blue-500/20 backdrop-blur-md border-blue-500/30">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-100">{stats.info}</div>
                  <div className="text-blue-200 text-sm">INFO</div>
                </div>
              </Card>
              <Card className="p-4 bg-orange-500/20 backdrop-blur-md border-orange-500/30">
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-100">{stats.warning}</div>
                  <div className="text-orange-200 text-sm">WARNING</div>
                </div>
              </Card>
              <Card className="p-4 bg-red-500/20 backdrop-blur-md border-red-500/30">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-100">{stats.error}</div>
                  <div className="text-red-200 text-sm">ERROR</div>
                </div>
              </Card>
              <Card className="p-4 bg-gray-500/20 backdrop-blur-md border-gray-500/30">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-100">{stats.debug}</div>
                  <div className="text-gray-200 text-sm">DEBUG</div>
                </div>
              </Card>
            </div>

            {/* Filters Section */}
            <Card className="p-6 bg-white/10 backdrop-blur-md border-white/20">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white flex items-center">
                    <Filter className="w-5 h-5 mr-2" />
                    Filters
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearFilters}
                    className="border-white/30 hover:bg-white/10 bg-[#cfcece] text-[#1b1b1d]"
                  >
                    Clear All
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_300px] gap-4">
                  {/* Level Filter */}
                  <div className="space-y-2 min-w-fit">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-white">Log Level</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={selectAllLevels}
                        className="h-6 px-2 text-xs text-white/70 hover:text-white hover:bg-white/10"
                      >
                        Select All
                      </Button>
                    </div>
                    <div className="space-y-1">
                      {['INFO', 'WARNING', 'ERROR', 'DEBUG'].map((level) => (
                        <div key={level} className="flex items-center space-x-2">
                          <Checkbox
                            id={`level-${level}`}
                            checked={filters.levels.includes(level)}
                            onCheckedChange={() => toggleLevelFilter(level)}
                          />
                          <label
                            htmlFor={`level-${level}`}
                            className="text-sm text-white cursor-pointer"
                          >
                            {level}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Logger Filter */}
                  <div className="space-y-2 min-w-fit">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-white">Logger</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={selectAllLoggers}
                        className="h-6 px-2 text-xs text-white/70 hover:text-white hover:bg-white/10"
                      >
                        Select All
                      </Button>
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {availableOptions.loggers.map((logger) => (
                        <div key={logger} className="flex items-center space-x-2">
                          <Checkbox
                            id={`logger-${logger}`}
                            checked={filters.loggers.includes(logger)}
                            onCheckedChange={() => toggleLoggerFilter(logger)}
                          />
                          <label
                            htmlFor={`logger-${logger}`}
                            className="text-sm text-white cursor-pointer truncate"
                          >
                            {logger}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Module Filter */}
                  <div className="space-y-2 min-w-fit">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-white">Module</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={selectAllModules}
                        className="h-6 px-2 text-xs text-white/70 hover:text-white hover:bg-white/10"
                      >
                        Select All
                      </Button>
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {availableOptions.modules.map((module) => (
                        <div key={module} className="flex items-center space-x-2">
                          <Checkbox
                            id={`module-${module}`}
                            checked={filters.modules.includes(module)}
                            onCheckedChange={() => toggleModuleFilter(module)}
                          />
                          <label
                            htmlFor={`module-${module}`}
                            className="text-sm text-white cursor-pointer truncate"
                          >
                            {module}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Function Filter */}
                  <div className="space-y-2 min-w-fit max-w-[200px]">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-white">Function</label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={selectAllFunctions}
                        className="h-6 px-2 text-xs text-white/70 hover:text-white hover:bg-white/10"
                      >
                        Select All
                      </Button>
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {availableOptions.functions.map((func) => (
                        <div key={func} className="flex items-center space-x-2">
                          <Checkbox
                            id={`function-${func}`}
                            checked={filters.functions.includes(func)}
                            onCheckedChange={() => toggleFunctionFilter(func)}
                          />
                          <label
                            htmlFor={`function-${func}`}
                            className="text-sm text-white cursor-pointer truncate"
                            title={func}
                          >
                            {func.length > 25 ? `${func.substring(0, 25)}...` : func}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dates and Search */}
                  <div className="space-y-4">
                    {/* Date Filter */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-white">Dates</label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={selectAllDates}
                          className="h-6 px-2 text-xs text-white/70 hover:text-white hover:bg-white/10"
                        >
                          Select All
                        </Button>
                      </div>
                      <div className="max-h-24 overflow-y-auto space-y-1">
                        {availableOptions.dates.map((date) => (
                          <div key={date} className="flex items-center space-x-2">
                            <Checkbox
                              id={`date-${date}`}
                              checked={filters.selectedDates.includes(date)}
                              onCheckedChange={() => toggleDateFilter(date)}
                            />
                            <label
                              htmlFor={`date-${date}`}
                              className="text-sm text-white cursor-pointer truncate"
                            >
                              {date}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Search */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-white">Search</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                          placeholder="Search logs..."
                          value={filters.searchText}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFilters(prev => ({ ...prev, searchText: e.target.value }))}
                          className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Logs Table */}
            <Card className="bg-white/10 backdrop-blur-md border-white/20 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/20 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-white">Level</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-white">Message</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-white">Logger</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-white">Module</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-white">Function</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-white">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log, index) => (
                      <React.Fragment key={index}>
                        <tr className="border-b border-white/10 hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3">
                            <Badge className={getLevelColor(log.level)}>
                              {log.level}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-white max-w-md">
                            <div className="flex items-start gap-2 max-w-full">
                              <div className="flex-1 min-w-0">
                                {expandedRows.has(index) ? (
                                  <span className="whitespace-pre-wrap break-words">{log.message}</span>
                                ) : (
                                  <div className="line-clamp-3 break-words">
                                    {log.message}
                                  </div>
                                )}
                              </div>
                              {log.message.length > 200 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleRowExpansion(index)}
                                  className="flex-shrink-0 p-1 h-auto mt-0.5 text-white/70 hover:text-white hover:bg-white/10"
                                >
                                  {expandedRows.has(index) ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </Button>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-white">{log.logger}</td>
                          <td className="px-4 py-3 text-sm text-white">{log.module}</td>
                          <td className="px-4 py-3 text-sm text-white">{log.function}</td>
                          <td className="px-4 py-3 text-sm text-white">
                            {formatTimeOnly(log.timestamp)}
                          </td>
                        </tr>
                        {expandedRows.has(index) && log.exc_info && (
                          <tr className="bg-red-500/10">
                            <td colSpan={6} className="px-4 py-3">
                              <div className="text-sm text-red-200">
                                <strong>Exception Info:</strong>
                                <pre className="mt-2 whitespace-pre-wrap text-xs bg-red-500/20 p-3 rounded">
                                  {log.exc_info}
                                </pre>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredLogs.length === 0 && (
                <div className="text-center py-12 text-white">
                  <p className="text-lg">No logs match the current filters</p>
                  <p className="text-sm text-slate-300 mt-2">
                    Try adjusting your filter criteria
                  </p>
                </div>
              )}
            </Card>
          </>
        )}

        {!data && !isLoading && (
          <Card className="p-12 bg-white/10 backdrop-blur-md border-white/20 text-center">
            <div className="space-y-4">
              <div className="text-6xl text-white/50">📊</div>
              <h3 className="text-xl font-semibold text-white">
                No Data Loaded
              </h3>
              <p className="text-slate-300">
                Upload a JSON log file or load sample data to get started
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default LogAnalyzer;
