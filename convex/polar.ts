// convex/polar.ts
import { Polar } from "@convex-dev/polar";
import { api, components } from "./_generated/api";
import { query, action } from "./_generated/server";

export const polar: any = new Polar(components.polar, {
  // Get current user's ID and email for subscription data
  // Note: getUserInfo is called from an action context, so we use runQuery
  getUserInfo: async (ctx) => {
    const user = await ctx.runQuery(api.users.current);
    if (!user) {
      // Return undefined for no user, component handles this
      return undefined as unknown as { userId: string; email: string };
    }
    // Get email from Clerk identity
    const identity: any = await (ctx as any).auth?.getUserIdentity?.();
    return {
      userId: user._id as string,
      email: identity?.email ?? "",
    };
  },

  // Product mapping: free, pro, teams
  products: {
    free: "da2e4fa6-cf04-4e02-b66d-debeeb8068f7",
    pro: "b6970110-bc70-4d40-9401-3d5dd2caf607",
    teams: "5135d64d-ce9d-47d8-91d4-b13747a11e93",
  },

  // Use sandbox for testing
  server: "sandbox",
});

// Export API functions from the Polar client
export const {
  changeCurrentSubscription,
  cancelCurrentSubscription,
  getConfiguredProducts,
  listAllProducts,
  generateCheckoutLink,
  generateCustomerPortalUrl,
} = polar.api();

// Product ID to name mapping for fallback when products aren't synced
const PRODUCT_NAMES: Record<string, string> = {
  "da2e4fa6-cf04-4e02-b66d-debeeb8068f7": "Free",
  "b6970110-bc70-4d40-9401-3d5dd2caf607": "Pro",
  "5135d64d-ce9d-47d8-91d4-b13747a11e93": "Teams",
};

// Query to get current user's subscription for the billing page
export const getCurrentSubscription: any = query({
  args: {},
  handler: async (ctx) => {
    const user = await ctx.runQuery(api.users.current);
    if (!user) {
      return null;
    }

    // Get customer by user ID
    const customer = await ctx.runQuery(
      components.polar.lib.getCustomerByUserId,
      { userId: user._id }
    );

    if (!customer) {
      return null;
    }

    // Get subscriptions for this customer
    const subscriptions = await ctx.runQuery(
      components.polar.lib.listCustomerSubscriptions,
      { customerId: customer.id }
    );

    if (!subscriptions || subscriptions.length === 0) {
      return null;
    }

    // Get the most recent active subscription
    const activeSubscription =
      subscriptions.find(
        (s) => s.status === "active" || s.status === "trialing"
      ) || subscriptions[0];

    // Try to get product details, fallback to basic info if not synced
    let product = null;
    try {
      product = await ctx.runQuery(components.polar.lib.getProduct, {
        id: activeSubscription.productId,
      });
    } catch {
      // Product not synced yet, use fallback
    }

    return {
      ...activeSubscription,
      product: product || {
        id: activeSubscription.productId,
        name: PRODUCT_NAMES[activeSubscription.productId] || "Unknown Plan",
        description: null,
        isRecurring: true,
        isArchived: false,
        createdAt: "",
        modifiedAt: null,
        organizationId: "",
        medias: [],
        prices: [],
        recurringInterval: activeSubscription.recurringInterval,
      },
    };
  },
});

// Action to sync products from Polar (run this if products are missing)
export const syncProducts = action({
  args: {},
  handler: async (ctx) => {
    return await polar.syncProducts(ctx);
  },
});
