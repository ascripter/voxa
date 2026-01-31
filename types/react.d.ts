// Minimal local typings for React to satisfy the TypeScript checker
// in environments where `node_modules` / `@types/react` are not available.
// When the real React typings are present, these declarations will merge.

declare namespace React {
  // Allow `React.ReactNode` usage.
  type ReactNode = any;

  // Very loose FormEvent type so `React.FormEvent` resolves.
  interface FormEvent<T = any> {
    target: T;
    preventDefault(): void;
  }

  interface ChangeEvent<T = any> extends FormEvent<T> {}
}

declare module "react" {
  export type ReactNode = any;

  export function useState<S>(
    initialState: S | (() => S)
  ): [S, (value: S | ((prevState: S) => S)) => void];

  export function useEffect(
    effect: () => void | (() => void),
    deps?: any[]
  ): void;

  export function useMemo<T>(
    factory: () => T,
    deps: any[]
  ): T;

  export function useCallback<T extends (...args: any[]) => any>(
    callback: T,
    deps: any[]
  ): T;

  const React: {
    useState: typeof useState;
    useEffect: typeof useEffect;
    useMemo: typeof useMemo;
    useCallback: typeof useCallback;
  };

  export default React;
  export { React };
}

// Extremely permissive JSX definitions so TS accepts JSX syntax.
declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}


