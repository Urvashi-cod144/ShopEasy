
import 'dotenv/config';

import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import connectDB from '../config/db.js';
import Product from '../models/Product.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const projectRoot = path.resolve(__dirname, '../..');

const outputDir = path.join(
  projectRoot,
  'frontend',
  'public',
  'products'
);

const COMMONS_API =
  'https://commons.wikimedia.org/w/api.php';

// Better search phrases for known products
const SEARCH_TERMS = {
  'Wireless Bluetooth Headphones': 'wireless headphones',
  'Portable Power Bank 20000mAh': 'portable power bank',
  '4K Action Camera': 'action camera',
  'Smart Fitness Watch': 'fitness smartwatch',
  'Mechanical Keyboard': 'mechanical keyboard',
  'Classic Denim Jacket': 'denim jacket',
  'Leather Crossbody Bag': 'leather crossbody bag',
  'Running Sneakers': 'running sneakers',
  'Slim Fit Chino Trousers': 'chino trousers',
  'Ergonomic Office Chair': 'ergonomic office chair',
  'Aromatherapy Diffuser': 'aromatherapy diffuser',
  'Non-Stick Frying Pan': 'nonstick frying pan',
  'LED Desk Lamp': 'LED desk lamp',
  'Vitamin C Serum': 'vitamin c serum bottle',
  'Hydrating Face Moisturizer': 'face moisturizer',
  'Electric Hair Trimmer': 'electric hair trimmer',
  'Matte Lipstick Set': 'matte lipstick',
  'Bamboo Toothbrush Pack': 'bamboo toothbrush',
  'Cotton Graphic T-Shirt': 'cotton graphic t shirt',
  'Stainless Steel Cookware Set': 'stainless steel cookware'
  'Cotton Graphic T-Shirt': 'cotton graphic t-shirt',
'Resistance Bands Set': 'resistance exercise bands',
'Yoga Mat Premium': 'yoga exercise mat',
'Adjustable Dumbbell Set': 'adjustable dumbbell set'
};

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function cleanText(value = '') {
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function makeSlug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getExtension(mime) {
  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  return extensions[mime] || null;
}

// Search Wikimedia Commons for a relevant image
async function searchCommonsImage(productName) {
  const query = SEARCH_TERMS[productName] || productName;

  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: '6',
    gsrlimit: '20',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: '900'
  });

  const response = await fetch(
    `${COMMONS_API}?${params}`,
    {
      headers: {
        'User-Agent': 'ShopKartStudentProject/1.0'
      }
    }
  );

  if (!response.ok) {
    throw new Error(
      `Image search failed: HTTP ${response.status}`
    );
  }

  const data = await response.json();

  const pages = Object.values(
    data.query?.pages || {}
  );

  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3);

  const candidates = pages
    .map((page) => {
      const info = page.imageinfo?.[0];

      if (!info) return null;

      const license = cleanText(
        info.extmetadata?.LicenseShortName?.value
      );

      const description = cleanText(
        info.extmetadata?.ImageDescription?.value
      );

      const searchableText =
        `${page.title} ${description}`.toLowerCase();

      const matchedWords = tokens.filter(
        (word) => searchableText.includes(word)
      ).length;

      const score = tokens.length
        ? matchedWords / tokens.length
        : 0;

      if (!license) return null;
      if (score < 0.34) return null;

      return {
        page,
        info,
        license,
        description,
        score
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return candidates[0] || null;
}

// Download and save one image
async function downloadImage(product) {
  const result = await searchCommonsImage(product.name);

  if (!result) {
    console.log(`SKIPPED: No suitable image found for ${product.name}`);
    return null;
  }

  const { page, info, license, description } = result;

  const imageUrl = info.thumburl || info.url;

  if (!imageUrl) {
    console.log(`SKIPPED: Image URL missing for ${product.name}`);
    return null;
  }

  const response = await fetch(imageUrl, {
    headers: {
      'User-Agent': 'ShopKartStudentProject/1.0'
    }
  });

  if (!response.ok) {
    throw new Error(
      `Image download failed: HTTP ${response.status}`
    );
  }

  const mime = response.headers
    .get('content-type')
    ?.split(';')[0]
    ?.trim();

  const extension = getExtension(mime);

  if (!extension) {
    console.log(`SKIPPED: Unsupported image format for ${product.name}`);
    return null;
  }

  const fileName =
    `${makeSlug(product.name)}.${extension}`;

  const filePath = path.join(outputDir, fileName);

  const imageBuffer = Buffer.from(
    await response.arrayBuffer()
  );

  if (imageBuffer.length < 1000) {
    throw new Error(`Downloaded image is too small: ${fileName}`);
  }

  await fs.writeFile(filePath, imageBuffer);

  const localPath = `/products/${fileName}`;

  // Update MongoDB directly, including old image-array records
  await Product.collection.updateOne(
    { _id: product._id },
    {
      $set: {
        image: localPath,
        images: [
          {
            url: localPath,
            alt: product.name
          }
        ]
      }
    }
  );

  const attribution = {
    productName: product.name,
    localPath,
    sourceTitle: page.title,
    sourcePage: info.descriptionurl,
    author: cleanText(
      info.extmetadata?.Artist?.value
    ),
    license,
    licenseUrl: info.extmetadata?.LicenseUrl?.value || '',
    description
  };

  console.log(`DOWNLOADED: ${product.name} -> ${localPath}`);

  return attribution;
}

// Main script
async function main() {
  try {
    await fs.mkdir(outputDir, { recursive: true });

    await connectDB();

    const products = await Product.find(
  {
    name: {
      $in: [
        'Cotton Graphic T-Shirt',
        'Resistance Bands Set',
        'Yoga Mat Premium',
        'Adjustable Dumbbell Set'
      ]
    }
  },
  { name: 1 }
).lean();
    if (!products.length) {
      console.log('No products found in MongoDB.');
      return;
    }

    const attributions = [];
    let skipped = 0;

    console.log(`Found ${products.length} products.`);

    for (const product of products) {
      try {
        const result = await downloadImage(product);

        if (result) {
          attributions.push(result);
        } else {
          skipped++;
        }
      } catch (error) {
        skipped++;

        console.log(
          `FAILED: ${product.name}: ${error.message}`
        );
      }

      await delay(800);
    }

    await fs.writeFile(
      path.join(outputDir, 'image-attributions.json'),
      JSON.stringify(attributions, null, 2),
      'utf8'
    );

    console.log('\nIMAGE DOWNLOAD COMPLETED');
    console.log(`Total products: ${products.length}`);
    console.log(`Downloaded: ${attributions.length}`);
    console.log(`Skipped or failed: ${skipped}`);
    console.log(`Image folder: ${outputDir}`);

  } catch (error) {
    console.error('SCRIPT ERROR:', error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
}

main();
