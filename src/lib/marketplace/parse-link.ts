// Direct product URLs verified from public marketplace addresses:
// Weidian: https://weidian.com/item.html?itemID= and https://weidian.com/i/
// Taobao: https://item.taobao.com/item.htm?id=
// 1688: https://detail.1688.com/offer/{id}.html
// Tracking parameters are ignored. Short links are not fetched or followed.

export type MarketplacePlatform = "weidian" | "taobao" | "1688";

export type ParsedMarketplaceLink = {
  success: true;
  platform: MarketplacePlatform;
  externalItemId: string;
  canonicalUrl: string;
};

export type MarketplaceLinkErrorCode =
  | "malformed"
  | "unsafe_destination"
  | "unsupported"
  | "unsupported_agent"
  | "missing_item_id";

export type MarketplaceLinkFailure = {
  success: false;
  code: MarketplaceLinkErrorCode;
  message: string;
};

export type MarketplaceLinkResult = ParsedMarketplaceLink | MarketplaceLinkFailure;

const ITEM_ID = /^\d{6,20}$/;

const marketRoots: Record<MarketplacePlatform, readonly string[]> = {
  weidian: ["weidian.com"],
  taobao: ["taobao.com"],
  "1688": ["1688.com"],
};

// Agent hostnames are recognized only so they can be rejected.
// Their product-link formats are not verified, and nested marketplace URLs are ignored.
const unverifiedAgentRoots = ["kakobuy.com", "litbuy.com", "boonbuy.com"] as const;

const messages: Record<MarketplaceLinkErrorCode, string> = {
  malformed: "This is not a valid URL.",
  unsafe_destination: "Only public HTTPS marketplace links are accepted.",
  unsupported: "This link is not a supported marketplace URL.",
  unsupported_agent:
    "Shopping-agent links are not supported until their URL format is verified.",
  missing_item_id: "The marketplace link does not include a product id.",
};

function failure(code: MarketplaceLinkErrorCode): MarketplaceLinkFailure {
  return { success: false, code, message: messages[code] };
}

function canonicalUrl(platform: MarketplacePlatform, externalItemId: string) {
  if (platform === "weidian") {
    return `https://weidian.com/item.html?itemID=${externalItemId}`;
  }
  if (platform === "taobao") {
    return `https://item.taobao.com/item.htm?id=${externalItemId}`;
  }
  return `https://detail.1688.com/offer/${externalItemId}.html`;
}

function isDigitLabel(value: string) {
  return value.length > 0 && [...value].every((character) => character >= "0" && character <= "9");
}

function isIpv4(hostname: string) {
  const labels = hostname.split(".");
  if (labels.length !== 4) {
    return false;
  }
  return labels.every((label) => {
    if (!isDigitLabel(label) || label.length > 3) {
      return false;
    }
    const value = Number(label);
    return value <= 255;
  });
}

function isIpv6(hostname: string) {
  if (!hostname.includes(":")) {
    return false;
  }
  return [...hostname].every(
    (character) =>
      character === ":" ||
      (character >= "0" && character <= "9") ||
      (character >= "a" && character <= "f"),
  );
}

function isLocalName(hostname: string) {
  return (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  );
}

function isUnsafeHostname(hostname: string) {
  return isIpv4(hostname) || isIpv6(hostname) || isLocalName(hostname);
}

function matchesRoot(hostname: string, root: string) {
  return hostname === root || hostname.endsWith(`.${root}`);
}

function platformForHost(hostname: string) {
  const platforms = Object.keys(marketRoots) as MarketplacePlatform[];
  return platforms.find((platform) =>
    marketRoots[platform].some((root) => matchesRoot(hostname, root)),
  );
}

function agentForHost(hostname: string) {
  return unverifiedAgentRoots.some((root) => matchesRoot(hostname, root));
}

function queryValue(url: URL, names: readonly string[]) {
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  const values: string[] = [];
  for (const [name, value] of url.searchParams) {
    if (wanted.has(name.toLowerCase())) {
      values.push(value);
    }
  }
  return values;
}

function pathIds(pathname: string, patterns: RegExp[]) {
  const ids: string[] = [];
  for (const pattern of patterns) {
    const match = pattern.exec(pathname);
    if (match?.[1]) {
      ids.push(match[1]);
    }
  }
  return ids;
}

function oneItemId(candidates: string[]) {
  const unique = [...new Set(candidates)];
  if (unique.length === 0) {
    return failure("missing_item_id");
  }
  if (unique.length > 1 || !ITEM_ID.test(unique[0] ?? "")) {
    return failure("missing_item_id");
  }
  return unique[0] ?? failure("missing_item_id");
}

function itemIdFor(platform: MarketplacePlatform, url: URL) {
  if (platform === "weidian") {
    return oneItemId([
      ...queryValue(url, ["itemID", "itemId"]),
      ...pathIds(url.pathname, [/^\/i\/(\d+)\/?$/i]),
    ]);
  }

  if (platform === "taobao") {
    return oneItemId([
      ...queryValue(url, ["id"]),
      ...pathIds(url.pathname, [
        /^\/item\/(\d+)\.html?$/i,
        /^\/i(\d+)\.html?$/i,
      ]),
    ]);
  }

  return oneItemId([
    ...queryValue(url, ["offerId", "offer_id"]),
    ...pathIds(url.pathname, [/^\/offer\/(\d+)\.html$/i]),
  ]);
}

export function isProductLinkAttempt(input: string) {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return true;
  }

  return /(?:^|\/\/)(?:[\w-]+\.)?(?:weidian\.com|taobao\.com|1688\.com)(?:[/?#]|$)/i.test(
    trimmed,
  );
}

export function parseMarketplaceLink(input: string): MarketplaceLinkResult {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2000 || /\s/.test(trimmed)) {
    return failure("malformed");
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return failure("malformed");
  }

  if (url.username || url.password || url.port) {
    return failure("unsafe_destination");
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!hostname) {
    return failure("malformed");
  }

  if (url.protocol !== "https:" || isUnsafeHostname(hostname)) {
    return failure("unsafe_destination");
  }

  if (agentForHost(hostname)) {
    return failure("unsupported_agent");
  }

  const platform = platformForHost(hostname);
  if (!platform) {
    return failure("unsupported");
  }

  const itemId = itemIdFor(platform, url);
  if (typeof itemId !== "string") {
    return itemId;
  }

  return {
    success: true,
    platform,
    externalItemId: itemId,
    canonicalUrl: canonicalUrl(platform, itemId),
  };
}
