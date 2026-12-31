export async function run(input: AsyncGenerator<string, void, unknown>) {
  const ids = new Map<number, number>();

  for await (const line of input) {
    const id = parseInt(line, 10);

    ids.set(id, (ids.get(id) ?? 0) + 1);
  }

  const sortedIds = sortIds(ids);

  const top3 = sortedIds.slice(0, 3);

  return top3.map(([id]) => id).reduce((a, b) => a * b, 1);
}

export function sortIds(ids: Map<number, number>) {
  return Array.from(ids.entries()).sort(
    ([, countA], [, countB]) => countB - countA,
  );
}