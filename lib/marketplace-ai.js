import { formatCurrency } from './currency.js';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'app', 'best', 'buy', 'for', 'find', 'i', 'in',
  'looking', 'me', 'need', 'of', 'product', 'products', 'please',
  'recommend', 'show', 'the', 'to', 'website', 'with',
]);

function tokenize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));
}

function serializeProductForAI(product) {
  return {
    id: product.id,
    title: product.title,
    category: product.category,
    description: product.description,
    price: product.price,
    currency: product.currency,
    rating: Number(product.rating || 0),
    sales: Number(product.sales || 0),
    seller: product.seller,
    tech: product.tech || [],
    features: product.features || [],
    includes: product.includes || [],
  };
}

export function findMarketplaceMatches(products, message, limit = 5) {
  const words = tokenize(message);
  const categoryWords = words.filter((word) => ['website', 'web', 'mobile', 'app', 'dashboard', 'ui', 'kit', 'source', 'code'].includes(word));
  const scored = products
    .filter((product) => product.status === 'Published')
    .map((product) => {
      const searchable = `${product.title} ${product.category} ${product.description} ${(product.tech || []).join(' ')} ${(product.features || []).join(' ')}`.toLowerCase();
      let score = 0;
      for (const word of words) {
        if (searchable.includes(word)) score += word.length > 3 ? 3 : 1;
      }
      for (const word of categoryWords) {
        if (String(product.category || '').toLowerCase().includes(word)) score += 4;
      }
      if (words.length === 0) score = 1;
      score += Number(product.rating || 0) * 0.2 + Math.min(Number(product.sales || 0), 50) * 0.02;
      return { product, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating || b.product.sales - a.product.sales)
    .slice(0, limit)
    .map(({ product }) => serializeProductForAI(product));

  if (scored.length > 0) return scored;
  return products
    .filter((product) => product.status === 'Published')
    .sort((a, b) => b.rating - a.rating || b.sales - a.sales)
    .slice(0, limit)
    .map(serializeProductForAI);
}

export function buildFallbackAnswer(message, matches) {
  const normalized = String(message || '').toLowerCase();
  if (!matches.length) {
    return 'I could not find a published product that matches that request. Try a category such as website, mobile app, dashboard, UI kit, or source code.';
  }

  if (/(cheap|budget|low price|under)/.test(normalized)) {
    matches = [...matches].sort((a, b) => a.price - b.price);
  }

  const intro = matches.length === 1
    ? 'I found one good match in the codeVALT catalog.'
    : `I found ${matches.length} relevant matches in the codeVALT catalog.`;
  const descriptions = matches.slice(0, 3).map((product, index) =>
    `${index + 1}. ${product.title} — ${product.category}, ${formatCurrency(product.price, product.currency)}, rated ${Number(product.rating || 0).toFixed(1)}.`
  );
  return `${intro}\n\n${descriptions.join('\n')}\n\nOpen a result to compare its features and details.`;
}

export async function askConfiguredAI(message, matches) {
  const apiUrl = process.env.MARKETPLACE_AI_API_URL;
  const apiKey = process.env.MARKETPLACE_AI_API_KEY;
  if (!apiUrl || !apiKey) return buildFallbackAnswer(message, matches);

  const catalog = matches.map((product) => ({
    id: product.id,
    title: product.title,
    category: product.category,
    description: product.description,
    price: `${product.currency} ${product.price}`,
    rating: product.rating,
    seller: product.seller,
    tech: product.tech,
    features: product.features,
  }));

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.MARKETPLACE_AI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: 'You are codeVALT AI, the shopping assistant for this digital marketplace. Recommend only products in the supplied catalog. Never invent prices, features, availability, payments, or download links. Keep answers concise and mention tradeoffs. Use Markdown links with /product/{id} for product recommendations.',
          },
          {
            role: 'user',
            content: `Marketplace catalog:\n${JSON.stringify(catalog)}\n\nBuyer request:\n${message}`,
          },
        ],
      }),
    });
    if (!response.ok) return buildFallbackAnswer(message, matches);
    const result = await response.json();
    return result.choices?.[0]?.message?.content?.trim() || buildFallbackAnswer(message, matches);
  } catch (error) {
    console.error('Marketplace AI provider failed:', error);
    return buildFallbackAnswer(message, matches);
  }
}
