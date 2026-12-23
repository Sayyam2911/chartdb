import { afterEach, expect, it } from 'vitest';
import {
    createLLMModel,
    OPENROUTER_DEFAULT_MODEL,
    resolveLLMClientConfig,
    validateLLMConfiguration,
} from '../llm-client';

afterEach(() => {
    delete window.env;
});

it('prioritizes custom endpoint configuration over OpenAI API key in validateLLMConfiguration', () => {
    window.env = {
        OPENAI_API_KEY: 'sk-test-openai-key',
        OPENAI_API_ENDPOINT: 'https://custom-llm.example.com/v1',
        LLM_MODEL_NAME: 'custom-model-v1',
    };

    const result = validateLLMConfiguration();

    expect(result).toEqual({ provider: 'custom' });
});

it('uses OpenRouter default model when no model name is specified for openrouter provider', () => {
    window.env = {
        OPENROUTER_API_KEY: 'sk-or-test-key',
    };

    const { modelName } = resolveLLMClientConfig('openrouter');

    expect(modelName).toBe(OPENROUTER_DEFAULT_MODEL);
});

it('initializes Chat Completions model instead of Responses API model in createLLMModel', async () => {
    window.env = {
        OPENROUTER_API_KEY: 'sk-or-test-key',
    };

    const { model } = await createLLMModel();

    expect(model.provider).toBe('openai.chat');
});
