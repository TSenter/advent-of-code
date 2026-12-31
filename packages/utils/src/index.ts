import { readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { exit } from 'node:process';
import { parseArgs } from 'node:util';

import { debug, error, info, initLogger, LogLevels } from './logger.js';

import type { ParseArgsOptionsConfig } from 'node:util';
import type { LogLevel } from './logger.js';

export interface ParsedArgs {
  'log-level'?: string;
  quiet?: boolean;
  day?: string[];
  check?: boolean;
  help?: boolean;
}

export interface Options {
  logLevel: LogLevel;
  quiet: boolean;
  day: string[];
  check: boolean;
  help: boolean;
}

export async function run(path: string) {
  const options = {
    'log-level': {
      type: 'string',
      short: 'l',
    },
    quiet: {
      type: 'boolean',
      short: 'q',
    },
    day: {
      type: 'string',
      short: 'd',
      multiple: true,
    },
    check: {
      type: 'boolean',
      short: 'c',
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
    check: values.check ?? false,
    help: values.help ?? false,
    logLevel: values['log-level'] as LogLevel,
    quiet: values.quiet ?? false,
    day: values.day ?? [],
  };

  if (values.help) {
    console.log('Usage:');
    console.log(
      `  --log-level, -l  Set the log level. Valid levels are: ${LogLevels.join(', ')}`,
    );
    console.log('  --quiet, -q      Enable quiet mode');
    console.log(
      '  --day, -d        Specify the day(s) to run. Can be repeated. Use "all" to run all days (default).',
    );
    console.log(
      '  --check, -c      Check the produced solution against the saved solution in `solution.txt`',
    );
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

  const { day: days } = parsedOptions;

  if (days.includes('all') && days.length > 1) {
    console.error("Cannot use 'all' with specific days");
    exit(1);
  }

  if (!days.length) {
    debug("No specific days provided, defaulting to 'all'");
    days[0] = 'all';
  }

  const modules = await findModules(path, days);

  const { run } = await import('./runner.js');

  for (const module of modules) {
    info(`Running module: ${basename(module)}`);

    try {
      await run(module, parsedOptions);
    } catch (error) {
      throw error;
    }
  }
}

async function findModules(path: string, days: string[]) {
  const solutionPath = join(path, 'solutions');
  const entries = await readdir(solutionPath);

  debug(`Found solution entries: ${entries.join(', ')}`);

  if (days[0] !== 'all') {
    debug(`Requested days: ${days.join(', ')}`);

    const availableDays = new Set(entries);
    const missingDays = days.filter((day) => !availableDays.has(`day${day}`));

    if (missingDays.length) {
      error(`Missing requested day(s): ${missingDays.join(', ')}`);
      exit(1);
    }
  } else {
    debug('Running all available days');
  }

  return entries.map((day) => join(solutionPath, day));
}
