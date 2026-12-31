import { stat, readFile } from 'node:fs/promises';
import { exit } from 'node:process';
import { complete, debug, error, info } from './logger.js';
import { join } from 'node:path';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

import type { ParsedArgs } from './index.js';

interface Module {
  run: (
    input: AsyncGenerator<string, void, unknown>,
  ) => string | Promise<string>;
}

async function* readLines(path: string) {
  const rl = createInterface({
    input: createReadStream(path),
    crlfDelay: Infinity,
  });

  let lineNumber = 0;

  for await (const line of rl) {
    lineNumber++;
    debug(`Read line ${lineNumber.toString().padStart(3, ' ')}: ${line}`);

    yield line;
  }
}

export async function run(path: string, options: ParsedArgs) {
  if (!path || path == '') {
    error('Path is required');
    exit(1);
  }

  debug(`Checking path: ${path}`);

  const statResult = await stat(path);
  if (!statResult.isDirectory()) {
    error(`Path is not a directory: ${path}`);
    exit(1);
  }

  const codePath = join(path, 'index.ts');
  const inputPath = join(path, 'input.txt');
  const solutionPath = join(path, 'solution.txt');
  let solution: string;

  if (options.check) {
    try {
      debug('Checking for solution file');
      await stat(solutionPath);
    } catch (err) {
      error(`Solution file not found: ${solutionPath}`);
      exit(1);
    }

    try {
      debug(`Reading solution file: ${solutionPath}`);
      solution = await readFile(solutionPath, 'utf-8');
    } catch (err) {
      error(`Failed to read solution file: ${solutionPath}`);
      exit(1);
    }

    solution = solution.trim();
    debug(`Found solution file content:\n  ${solution}`);
  }

  debug(`Loading module: ${codePath}`);

  let run: Module['run'];

  try {
    ({ run } = (await import(codePath)) as Module);
  } catch (err) {
    error(`Failed to load module: ${codePath}`);
    error(err instanceof Error ? err.message : String(err));
    exit(1);
  }

  debug(`Loaded module: ${codePath}`);

  if (!run || typeof run !== 'function') {
    error(`No \`run\` export found in module: ${path}; Found: ${typeof run}`);
    exit(1);
  }

  debug('Constructing input generator');
  const input = readLines(inputPath);

  const start = Date.now();
  let result: string;

  try {
    result = await run(input);
  } catch (err) {
    error(
      `An error occurred executing module: ${err instanceof Error ? err.message : String(err)}`,
    );
    exit(1);
  }

  const elapsed = Date.now() - start;
  debug(`Execution completed in ${elapsed}ms`);

  info(`Completed in ${elapsed}ms`);

  result = String(result).trim();

  if (options.check) {
    if (result !== solution!) {
      error(
        `Result does not match solution:\n  Expected: ${solution!}\n  Got: ${result}`,
      );
      exit(1);
    }

    info('Result matches solution');
    return result;
  }

  complete(result);

  return result;
}
