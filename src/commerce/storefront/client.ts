type GraphQLError = {
  message: string;
};

type GraphQLResponse<T> = {
  data?: T;
  errors?: GraphQLError[];
};

type StorefrontClientConfig = {
  fetcher?: typeof fetch;
  requestTimeoutMs?: number;
  shopDomain: string;
  storefrontAccessToken?: string;
};

export type StorefrontClient = {
  request: <TData>(query: string, variables?: Record<string, unknown>) => Promise<TData>;
};

const apiVersion = '2026-07';
const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;

export function createStorefrontClient({
  fetcher = fetch,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  shopDomain,
  storefrontAccessToken,
}: StorefrontClientConfig): StorefrontClient {
  const domain = shopDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  if (!domain) {
    throw new Error('Shopify shop domain is required.');
  }

  if (!Number.isFinite(requestTimeoutMs) || requestTimeoutMs <= 0) {
    throw new Error('Shopify request timeout must be greater than zero.');
  }

  const endpoint = `https://${domain}/api/${apiVersion}/graphql.json`;

  return {
    async request<TData>(query: string, variables?: Record<string, unknown>): Promise<TData> {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, requestTimeoutMs);

      try {
        const response = await fetcher(endpoint, {
          body: JSON.stringify({ query, variables }),
          headers: {
            ...(storefrontAccessToken
              ? { 'X-Shopify-Storefront-Access-Token': storefrontAccessToken }
              : {}),
            'Content-Type': 'application/json',
          },
          method: 'POST',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Shopify request failed with status ${response.status}.`);
        }

        const payload = (await response.json()) as GraphQLResponse<TData>;
        if (payload.errors?.length) {
          throw new Error(payload.errors.map((error) => error.message).join(', '));
        }

        if (!payload.data) {
          throw new Error('Shopify returned an empty response.');
        }

        return payload.data;
      } catch (error) {
        if (controller.signal.aborted) {
          throw new Error(`Shopify request timed out after ${requestTimeoutMs} ms.`);
        }
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}
