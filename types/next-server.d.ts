// Minimal local types for `next/server` to satisfy the TypeScript checker
// in environments where `node_modules` (and Next.js types) are not available.
// When the real `next` package types are present, these declarations will merge.
declare module "next/server" {
  export interface NextRequest {
    json(): Promise<any>;
  }

  export class NextResponse extends Response {
    static json(
      body: any,
      init?: ResponseInit & { status?: number }
    ): NextResponse;
  }
}


