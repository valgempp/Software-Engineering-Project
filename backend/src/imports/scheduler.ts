import { SourceType } from '../entities/Source.js';
import type { ImportService } from './import-service.js';

export function scheduleImports(service: ImportService): () => void {
  const running = new Set<SourceType>();
  const run = (type: SourceType) => {
    if (running.has(type)) return;
    running.add(type);
    void service
      .runType(type)
      .catch((error: unknown) => {
        console.error('Scheduled import failed', type, error);
      })
      .finally(() => running.delete(type));
  };
  run(SourceType.BENCHMARK);
  run(SourceType.NEWS);
  const benchmarks = setInterval(
    () => run(SourceType.BENCHMARK),
    24 * 60 * 60 * 1000,
  );
  const news = setInterval(() => run(SourceType.NEWS), 6 * 60 * 60 * 1000);
  return () => {
    clearInterval(benchmarks);
    clearInterval(news);
  };
}
