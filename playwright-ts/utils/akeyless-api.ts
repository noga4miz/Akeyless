import { APIRequestContext, expect, test } from '@playwright/test';
import { credentialsOf } from './users';

// The Akeyless REST API as another UI-independent check (B29). The one place that talks to it, like utils/cli.ts for the CLI.
// "request" is Playwright's HTTP client (like the Python "requests" library): no browser. Every call here is a POST with a JSON body.
// Default = the public Akeyless API; env AKEYLESS_API_URL overrides it (for example the local Gateway REST API, TODO: verify the port is published).
const API_URL = (process.env.AKEYLESS_API_URL || 'https://api.akeyless.io').replace(/\/+$/, '');

export type ApiResult = { status: number; body: Record<string, any> };

// Sends one POST and returns the status and the parsed JSON body. It does not throw on 4xx/5xx (the tests assert on them).
// Nothing is attached to the report here: the request holds a key or a token, the response may hold a token or a secret value.
export async function apiPost(request: APIRequestContext, path: string, data: object): Promise<ApiResult> {
  const response = await request.post(`${API_URL}${path}`, { data });
  return { status: response.status(), body: await response.json() };
}

// Logs in with the API key of one user (data/akeyless-users.json) and returns the temporary token. Fails with a clear message, never shows the key.
export async function apiToken(request: APIRequestContext, user: string): Promise<string> {
  const { accessId, accessKey } = credentialsOf(user);
  const r = await apiPost(request, '/auth', { 'access-type': 'access_key', 'access-id': accessId, 'access-key': accessKey });
  expect(r.status, `API /auth for user ${user} returns 200`).toBe(200);
  return r.body.token;
}

// describe-item: the item's metadata (name, type, ...). Used to see if an item exists.
export function apiDescribeItem(request: APIRequestContext, token: string, name: string): Promise<ApiResult> {
  return apiPost(request, '/describe-item', { name, token });
}

// Third, UI-independent check in E2E-1 (after the UI and CLI checks): the item exists (status 200 and the same name back). The value is never read here.
export async function expectApiItemExists(request: APIRequestContext, user: string, fullName: string) {
  await test.step(`API: POST /describe-item ${fullName} (must exist)`, async () => {
    const r = await apiDescribeItem(request, await apiToken(request, user), fullName);
    expect(r.status, 'describe-item returns 200').toBe(200);
    expect(r.body.item_name, 'describe-item returns the same item name').toBe(fullName);
  });
}

// After the delete: describe-item must answer 404. Observed on the real API: {"error":"failed to obtain item description: ... Status 404 Not Found, Error: NotFound ..."}.
export async function expectApiItemGone(request: APIRequestContext, user: string, fullName: string) {
  await test.step(`API: POST /describe-item ${fullName} (must be 404)`, async () => {
    const r = await apiDescribeItem(request, await apiToken(request, user), fullName);
    expect(r.status, 'describe-item returns 404 for the deleted item').toBe(404);
    expect(r.body.error, 'the error says NotFound').toContain('NotFound');
  });
}
