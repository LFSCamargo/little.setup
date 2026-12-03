import { describe, it, expect } from 'vitest';
import { describePackage } from '../index.js';

describe('@little.setup/cli', () => {
  it('exports initialized package metadata', () => {
    expect(describePackage()).toContain('cli');
  });
});
