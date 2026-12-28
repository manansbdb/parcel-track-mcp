export interface MerchantDefinition {
  name: string;
  aliases: string[];
  domains: string[];
}

export const MERCHANTS: MerchantDefinition[] = [
  { name: "Amazon", aliases: ["amazon", "amzn"], domains: ["amazon.", "amzn."] },
  { name: "AliExpress", aliases: ["aliexpress", "ali express"], domains: ["aliexpress."] },
  { name: "Shein", aliases: ["shein"], domains: ["shein."] },
  { name: "Apple", aliases: ["apple store", "apple.com"], domains: ["apple.com"] },
  { name: "eBay", aliases: ["ebay"], domains: ["ebay."] },
  { name: "Mercado Livre", aliases: ["mercado livre", "mercadolivre", "mercado libre"], domains: ["mercadolivre.", "mercadolibre."] },
  { name: "Zara", aliases: ["zara"], domains: ["zara."] },
  { name: "Temu", aliases: ["temu"], domains: ["temu."] },
  { name: "Shopee", aliases: ["shopee"], domains: ["shopee."] },
  { name: "Magazine Luiza", aliases: ["magazine luiza", "magalu"], domains: ["magazineluiza.", "magalu."] },
  { name: "Americanas", aliases: ["americanas"], domains: ["americanas."] },
  { name: "Zalando", aliases: ["zalando"], domains: ["zalando."] },
  { name: "ASOS", aliases: ["asos"], domains: ["asos."] },
  { name: "IKEA", aliases: ["ikea"], domains: ["ikea."] },
  { name: "Shopify", aliases: ["shopify"], domains: ["shopify."] },
];

export function detectMerchants(text: string, from: string): string[] {
  const haystack = `${from} ${text}`.toLowerCase();
  const found: string[] = [];
  for (const merchant of MERCHANTS) {
    const hit =
      merchant.domains.some((domain) => haystack.includes(domain)) ||
      merchant.aliases.some((alias) => haystack.includes(alias));
    if (hit) {
      found.push(merchant.name);
    }
  }
  return found;
}
