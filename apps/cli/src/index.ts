export const PACKAGE_INFO = {
  name: '@little.setup/cli',
  framework: 'ink',
  architecture: 'modular',
} as const;

export function describePackage(): string {
  return `${PACKAGE_INFO.name} (${PACKAGE_INFO.framework})`;
}

export * from './modules/engine/index.js';
export * from './modules/theme/index.js';
