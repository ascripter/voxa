// Minimal global Node-style `process` definition for environments
// where `@types/node` is not available.
declare const process: {
  env: Record<string, string | undefined>;
};

