import { exit } from 'node:process';
import { parseArgs } from 'node:util';

import { initLogger, LogLevels } from './logger.js';

import type { ParseArgsOptionsConfig } from 'node:util';
import type { LogLevel } from './logger.js';

export interface ParsedArgs {
  'log-level'?: string;
  quiet?: boolean;
  help?: boolean;
}

export interface Options {
  logLevel: LogLevel;
  quiet: boolean;
  help: boolean;
}

export async function run() {
  const options = {
    'log-level': {
      type: 'string',
      short: 'l',
    },
    quiet: {
      type: 'boolean',
      short: 'q',
    },
    help: {
      type: 'boolean',
      short: 'h',
    },
  } satisfies ParseArgsOptionsConfig;

  let values: ParsedArgs;

  try {
    ({ values } = parseArgs({ options }));
  } catch (err) {
    console.error(
      `Failed to parse arguments: ${err instanceof Error ? err.message : String(err)}`,
    );
    exit(1);
  }

  const parsedOptions: Options = {
    help: values.help ?? false,
    logLevel: values['log-level'] as LogLevel,
    quiet: values.quiet ?? false,
  };

  if (values.help) {
    console.log('Usage:');
    console.log(
      `  --log-level, -l  Set the log level. Valid levels are: ${LogLevels.join(', ')}`,
    );
    console.log('  --quiet, -q      Enable quiet mode');
    console.log('  --help, -h       Show this help message');
    exit(0);
  }

  if (values['log-level'] && values.quiet) {
    console.error('Cannot use --log-level and --quiet together');
    exit(1);
  }

  if (!values['log-level']) {
    parsedOptions.logLevel = 'info';
  }

  if (!LogLevels.includes(parsedOptions.logLevel)) {
    console.error(
      `Invalid log level: '${parsedOptions.logLevel}'. Valid levels are: ${LogLevels.join(', ')}.`,
    );
    exit(1);
  }

  initLogger(parsedOptions.logLevel, parsedOptions.quiet);
}
