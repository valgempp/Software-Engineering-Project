export const presentationModelSlugs = new Set([
  'deepseek-r1-distill-qwen-32b',
  'deepseek-r1-distill-llama-8b',
  'llama-3-1-8b-instruct',
  'llama-3-1-70b-instruct',
  'qwen2-5-7b-instruct',
  'gemma-2-9b-it',
  'mistral-7b-instruct-v0-3',
  'ministral-8b-instruct-2410',
]);

export const presentationMode =
  import.meta.env.MODE !== 'test' &&
  import.meta.env.VITE_PRESENTATION_MODE === 'true';

export function isPresentationModel(slug: string): boolean {
  return !presentationMode || presentationModelSlugs.has(slug);
}
