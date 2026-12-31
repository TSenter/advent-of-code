export const LogLevels = ['debug', 'info', 'warn', 'error'] as const;
export type LogLevel = (typeof LogLevels)[number];

export class Logger {
  private logLevel: LogLevel;
  private quiet: boolean;
  private timestampFormatter: Intl.DateTimeFormat;

  constructor(logLevel: LogLevel = 'info', quiet = false) {
    this.logLevel = logLevel;
    this.quiet = quiet;
    // ISO-8601
    this.timestampFormatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  private log(message: string, level: LogLevel, force = false) {
    const timestamp = new Date();
    const formattedMessage = `[${this.timestampFormatter.format(timestamp)}] [${level.toUpperCase()}] ${message}`;

    if ((force || !this.quiet) && this.shouldLog(level)) {
      console.log(formattedMessage);
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return LogLevels.indexOf(level) >= LogLevels.indexOf(this.logLevel);
  }

  public info(message: string) {
    this.log(message, 'info');
  }

  public warn(message: string) {
    this.log(message, 'warn');
  }

  public error(message: string) {
    this.log(message, 'error');
  }

  public debug(message: string) {
    this.log(message, 'debug');
  }

  public complete(message: string) {
    if (this.quiet) {
      console.log(message);
      return;
    }

    this.log(`Result: ${message}`, 'info', true);
  }
}

export let logger: Logger;

export function initLogger(logLevel: LogLevel, quiet = false) {
  if (logger) {
    throw new Error('Logger has already been initialized');
  }

  logger = new Logger(logLevel, quiet);
}

function checkLogger() {
  if (!logger) {
    throw new Error('Logger has not been initialized');
  }
}

export function info(message: string) {
  checkLogger();
  logger.info(message);
}

export function warn(message: string) {
  checkLogger();
  logger.warn(message);
}

export function error(message: string) {
  checkLogger();
  logger.error(message);
}

export function debug(message: string) {
  checkLogger();
  logger.debug(message);
}

export function complete(message: string) {
  checkLogger();
  logger.complete(message);
}
