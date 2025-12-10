import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  DataTable,
  Thumbnail,
} from "@shopify/polaris";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const response = await admin.graphql(
    `#graphql
      {
        products(first: 10) {
          edges {
            node {
              id
              title
              handle
              status
              images(first: 1) {
                edges {
                  node {
                    originalSrc
                    altText
                  }
                }
              }
              variants(first: 10) {
                edges {
                  node {
                    id
                    price
                    barcode
                    createdAt
                  }
                }
              }
            }
          }
        }
      }`
  );
  const responseJson = await response.json();
  return Response.json(responseJson.data);
};

export default function Products() {
  const data = useLoaderData();
  const fetcher = useFetcher();
  const products = data.products.edges;

  const handleDelete = async (productId) => {
    await fetcher.submit(
      { productId },
      { method: "DELETE", action: "/products/delete" }
    );
  };

const rows = products.map(({ node: product }) => [
  <div style={{ display: "flex", justifyContent: "center" }}>
    <img
      src={product.images.edges[0]?.node.originalSrc || ""}
      alt={product.images.edges[0]?.node.altText || "Product Image"}
      style={{
        width: "300px",
        height: "auto",
        borderRadius: "6px",
        objectFit: "cover",
      }}
    />
  </div>,

  <span style={{ fontWeight: "600", fontSize: "13px" }}>{product.title}</span>,

  <span style={{ color: "#6d6d6d", fontSize: "13px" }}>{product.status}</span>,

  /** NEW VARIANTS COLUMN **/
  <div style={{ fontSize: "12px", lineHeight: "16px" }}>
    {product.variants.edges.map((v) => (
      <div key={v.node.id} style={{ marginBottom: "4px" }}>
        <strong>₹{v.node.price}</strong>  
        <span style={{ color: "#777" }}> (Barcode: {v.node.barcode || "N/A"})</span>
      </div>
    ))}
  </div>,

  <span style={{ fontWeight: "500", fontSize: "13px" }}>
    {product.variants.edges[0]?.node.price || ""}
  </span>,

  <Button
    onClick={() => (window.location.href = `/admin/products/${product.id}`)}
    size="slim"
    style={{
      padding: "2px 8px",
      borderRadius: "4px",
      fontSize: "12px",
    }}
  >
    Edit
  </Button>,

  <Button
    destructive
    onClick={() => handleDelete(product.id)}
    size="slim"
    style={{
      padding: "2px 8px",
      borderRadius: "4px",
      fontSize: "12px",
    }}
  >
    Delete
  </Button>,
]);


  return (
    <Page fullWidth>
      <Layout>
        <Layout.Section>
          <Card>
            <Text
              as="h2"
              variant="headingMd"
              style={{
                marginBottom: "15px",
                padding: "8px 0",
                borderBottom: "1px solid #e1e3e5",
              }}
            >
              Products List
            </Text>

            <div
              style={{
                padding: "5px",
                transform: "scale(0.9)",
                transformOrigin: "top left",
                border: "2px solid black"
              }}
            >
              <DataTable
  columnContentTypes={[
    "text",
    "text",
    "text",
    "text",
    "text",
    "text",
    "text",
  ]}
  headings={[
    "Image",
    "Title",
    "Status",
    "Variants",   // NEW COLUMN
    "Price",
    "Edit",
    "Delete",
  ]}
  rows={rows}
/>

            </div>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
