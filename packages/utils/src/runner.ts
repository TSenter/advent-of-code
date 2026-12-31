import { stat } from 'node:fs/promises';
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

export async function run(path: string) {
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

  complete(result);

  return result;
}
