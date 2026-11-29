import { createStorefrontClient } from '@/src/commerce/storefront/client';

describe('Shopify Storefront client', () => {
  it('sends GraphQL queries to the versioned Storefront endpoint with only the public token', async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { shop: { name: 'Melato' } } }),
    });
    const client = createStorefrontClient({
      fetcher,
      shopDomain: 'melato.ca',
      storefrontAccessToken: 'public-token',
    });

    await expect(client.request<{ shop: { name: string } }>('query { shop { name } }')).resolves.toEqual({
      shop: { name: 'Melato' },
    });

    expect(fetcher).toHaveBeenCalledWith(
      'https://melato.ca/api/2026-07/graphql.json',
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-Shopify-Storefront-Access-Token': 'public-token',
        }),
        method: 'POST',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('surfaces Storefront GraphQL user-facing errors', async () => {
    const client = createStorefrontClient({
      fetcher: vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ errors: [{ message: 'Unavailable' }] }),
      }),
      shopDomain: 'melato.ca',
      storefrontAccessToken: 'public-token',
    });

    await expect(client.request('query { shop { name } }')).rejects.toThrow('Unavailable');
  });

  it('aborts a Storefront request when its timeout expires', async () => {
    const fetcher = vi.fn((
      _input: Parameters<typeof fetch>[0],
      init?: Parameters<typeof fetch>[1],
    ) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const error = new Error('Aborted');
        error.name = 'AbortError';
        reject(error);
      }, { once: true });
    })) as unknown as typeof fetch;

    const client = createStorefrontClient({
      fetcher,
      requestTimeoutMs: 5,
      shopDomain: 'melato.ca',
    });

    await expect(client.request('query { shop { name } }')).rejects.toThrow(
      'Shopify request timed out after 5 ms.',
    );
  });
});
