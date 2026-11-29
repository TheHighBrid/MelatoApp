import { handleCheckoutCompleted } from '@/src/commerce/cart/checkout';

describe('checkout completion', () => {
  it('clears the persisted cart and returns the customer home after checkout completes', () => {
    const calls: string[] = [];

    handleCheckoutCompleted({
      clearCart: () => calls.push('clear-cart'),
      dismissAll: () => calls.push('dismiss-all'),
      navigateHome: () => calls.push('navigate-home'),
    });

    expect(calls).toEqual(['clear-cart', 'dismiss-all', 'navigate-home']);
  });
});
