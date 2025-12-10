import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { shop, topic, payload, admin } = await authenticate.webhook(request);

  console.log("Received inventory update:", payload);

  const inventoryItemId = payload.inventory_item_id;
  const available = payload.available;

  if (available > 0) {
    console.log("Stock available, no hide required.");
    return new Response("OK");
  }

  console.log("Stock is 0, hiding variant for inventory item:", inventoryItemId);

  // STEP 1 — Fetch variant + productId
  const query = `
    query getVariant($id: ID!) {
      inventoryItem(id: $id) {
        variant {
          id
          product {
            id
          }
        }
      }
    }
  `;

  const variantResult = await admin.graphql(query, {
    variables: {
      id: `gid://shopify/InventoryItem/${inventoryItemId}`
    }
  });

  const variantJson = await variantResult.json();
  const variantData = variantJson.data.inventoryItem?.variant;

  if (!variantData) {
    console.log("No variant found for this inventory item.");
    return new Response("No variant found");
  }

  const variantId = variantData.id;
  const productId = variantData.product?.id;

  console.log("Variant to hide:", variantId);
  console.log("Parent Product ID:", productId);

  // STEP 2 — Hide variant with correct API syntax
  const mutation = `
    mutation HideVariant($productId: ID!, $updates: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $updates) {
        productVariants {
          id
          inventoryPolicy
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const response = await admin.graphql(mutation, {
    variables: {
      productId,
      updates: [
        {
          id: variantId,
          inventoryPolicy: "DENY"
        }
      ]
    }
  });

  const respJson = await response.json();
  console.log("Hide Result:", respJson);

  return new Response("Variant hidden successfully");
};
