import { createDataSource, readDbConfig } from '../data-source.js';
import { Lab, LLMModel, Source } from '../../entities/index.js';
import { ModelAlias } from '../../entities/ModelAlias.js';
import { BENCHMARK_URL } from '../../imports/providers.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Development only');
}

const catalog = [
  {
    lab: 'Meta',
    name: 'Llama-3.1-8B-Instruct',
    slug: 'llama-3-1-8b-instruct',
    external: 'meta-llama/Llama-3.1-8B-Instruct',
  },
  {
    lab: 'Meta',
    name: 'Llama-3.1-70B-Instruct',
    slug: 'llama-3-1-70b-instruct',
    external: 'meta-llama/Llama-3.1-70B-Instruct',
  },
  {
    lab: 'Qwen',
    name: 'Qwen2.5-7B-Instruct',
    slug: 'qwen2-5-7b-instruct',
    external: 'Qwen/Qwen2.5-7B-Instruct',
  },
  {
    lab: 'Google DeepMind',
    name: 'Gemma-2-9B-IT',
    slug: 'gemma-2-9b-it',
    external: 'google/gemma-2-9b-it',
  },
  {
    lab: 'Mistral AI',
    name: 'Mistral-7B-Instruct-v0.3',
    slug: 'mistral-7b-instruct-v0-3',
    external: 'mistralai/Mistral-7B-Instruct-v0.3',
  },
  {
    lab: 'Mistral AI',
    name: 'Ministral-8B-Instruct-2410',
    slug: 'ministral-8b-instruct-2410',
    external: 'mistralai/Ministral-8B-Instruct-2410',
  },
];

const db = await createDataSource(readDbConfig()).initialize();

try {
  await db.transaction(async (manager) => {
    const labs = manager.getRepository(Lab);
    const models = manager.getRepository(LLMModel);
    const aliases = manager.getRepository(ModelAlias);

    const source = await manager.getRepository(Source).findOneBy({
      url: BENCHMARK_URL,
    });

    if (!source) {
      throw new Error('Hugging Face source not found');
    }

    for (const item of catalog) {
      let lab = await labs.findOneBy({ name: item.lab });

      if (!lab) {
        lab = await labs.save(
          labs.create({
            name: item.lab,
            logoUrl: null,
          }),
        );
      }

      let model = await models.findOneBy({ slug: item.slug });

      if (!model) {
        model = await models.save(
          models.create({
            name: item.name,
            slug: item.slug,
            lab,
            releaseDate: null,
            benchmarkScore: null,
            benchmarkRank: null,
            communityScore: null,
            communityRank: null,
          }),
        );
      }

      const alias = await aliases.findOneBy({
        sourceId: source.id,
        externalName: item.external,
      });

      if (!alias) {
        throw new Error(`Missing alias: ${item.external}`);
      }

      if (alias.modelId !== null && alias.modelId !== model.id) {
        throw new Error(`Alias already linked: ${item.external}`);
      }

      alias.modelId = model.id;
      await aliases.save(alias);

      console.log(`Linked: ${item.name}`);
    }
  });

  console.log('Presentation models linked successfully.');
} finally {
  await db.destroy();
}
