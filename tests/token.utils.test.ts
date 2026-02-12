import { describe, it, expect } from 'vitest';
import { estimateTokens, estimateCost } from '../src/utils/token.utils.js';

describe('estimateTokens', () => {
  it('should estimate tokens based on character count', () => {
    const text = 'a'.repeat(100);
    expect(estimateTokens(text)).toBe(25);
  });

  it('should return 0 for empty string', () => {
    expect(estimateTokens('')).toBe(0);
  });

  it('should ceil the result', () => {
    expect(estimateTokens('abc')).toBe(1);
  });
});

describe('estimateCost', () => {
  it('should estimate cost for claude', () => {
    const cost = estimateCost(1000, 'claude');
    expect(cost.inputCost).toBeGreaterThan(0);
    expect(cost.outputCost).toBeGreaterThan(0);
    expect(cost.totalEstimate).toBe(cost.inputCost + cost.outputCost);
  });

  it('should estimate cost for openai', () => {
    const cost = estimateCost(1000, 'openai');
    expect(cost.totalEstimate).toBeGreaterThan(0);
  });

  it('should estimate cost for deepseek', () => {
    const cost = estimateCost(1000, 'deepseek');
    expect(cost.totalEstimate).toBeGreaterThan(0);
  });

  it('should fall back to openai rates for unknown provider', () => {
    const unknown = estimateCost(1000, 'unknown');
    const openai = estimateCost(1000, 'openai');
    expect(unknown.totalEstimate).toBe(openai.totalEstimate);
  });

  it('deepseek should be cheapest', () => {
    const claude = estimateCost(10000, 'claude');
    const openai = estimateCost(10000, 'openai');
    const deepseek = estimateCost(10000, 'deepseek');
    expect(deepseek.totalEstimate).toBeLessThan(openai.totalEstimate);
    expect(deepseek.totalEstimate).toBeLessThan(claude.totalEstimate);
  });
});
