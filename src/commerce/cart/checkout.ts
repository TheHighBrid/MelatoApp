export type CheckoutCompletionActions = {
  clearCart: () => void;
  dismissAll: () => void;
  navigateHome: () => void;
};

export function handleCheckoutCompleted({
  clearCart,
  dismissAll,
  navigateHome,
}: CheckoutCompletionActions) {
  clearCart();
  dismissAll();
  navigateHome();
}
