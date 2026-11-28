import type { Metadata } from "next";
import ProductDetailsClient from "@/components/product/ProductDetailsClient";
import { initialPerfumeCatalog } from "@/data/perfumeCatalog";
import { siteConfig } from "@/data/siteConfig";
import { assetsConfig } from "@/config";
import { readDbAsync } from "@/lib/db";
import { Product } from "@/data/products";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = true;

function getFallbackProduct(slug: string): Product {
  const formattedName = slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    id: slug,
    slug,
    name: formattedName || "3Uqab Fragrance",
    category: "Unisex Collection",
    price: 2000,
    image: assetsConfig.logo,
    gallery: [assetsConfig.logo],
    sizes: ["15ml", "30ml", "50ml", "100ml"],
    inStock: true,
    rating: 5,
    reviewsCount: 12,
    shortBullets: [],
    description: [],
    sku: "3UQ-EDP",
  };
}

async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const db = await readDbAsync();
    const all =
      Array.isArray(db.products) && db.products.length > 0
        ? db.products
        : initialPerfumeCatalog;
    return all.find((p) => p.slug === slug) || null;
  } catch {
    return initialPerfumeCatalog.find((p) => p.slug === slug) || null;
  }
}

export function generateStaticParams() {
  return initialPerfumeCatalog.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product =
    (await getProductBySlug(slug)) ||
    initialPerfumeCatalog.find((p) => p.slug === slug) ||
    getFallbackProduct(slug);

  return {
    title: `${product.name} - ${product.category}`,
    description: product.description?.[0] || siteConfig.description,
    openGraph: {
      title: `${product.name} | ${siteConfig.name}`,
      description: product.description?.[0] || siteConfig.description,
      images: [product.image],
    },
  };
}

export default async function ProductDetailsPage({ params }: PageProps) {
  const { slug } = await params;
  const product =
    (await getProductBySlug(slug)) ||
    initialPerfumeCatalog.find((p) => p.slug === slug) ||
    getFallbackProduct(slug);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.gallery,
    description: (product.description || []).join(" "),
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: siteConfig.name,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewsCount,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailsClient product={product} />
    </>
  );
}
