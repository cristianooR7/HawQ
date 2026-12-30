import { useEffect, useState } from "react";

type LogoSource = "market" | "hyperliquid" | "icons" | "fallback";

function iconSymbol(symbol: string) {
  const ticker = symbol
    .replace(/-PERP$/i, "")
    .split(":")
    .at(-1)
    ?.replace(/[^a-z0-9]/gi, "")
    .toUpperCase();
  if (ticker === "UBTC") return "BTC";
  if (ticker === "UETH") return "ETH";
  if (ticker === "USOL") return "SOL";
  return ticker || "CRYPTO";
}

export function TokenLogo({
  symbol,
  logoUrl,
  className = "h-10 w-10",
}: {
  symbol: string;
  logoUrl?: string;
  className?: string;
}) {
  const [source, setSource] = useState<LogoSource>(
    logoUrl ? "market" : "hyperliquid",
  );
  const ticker = iconSymbol(symbol);
  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#4932a8"/><circle cx="32" cy="32" r="25" fill="#7257d7" opacity=".55"/><text x="32" y="36" text-anchor="middle" font-family="Arial,sans-serif" font-size="${ticker.length > 3 ? 13 : 18}" font-weight="700" fill="#fff">${ticker.slice(0, 3)}</text></svg>`;
  const fallbackSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fallbackSvg)}`;
  const src =
    source === "market"
      ? logoUrl
      : source === "icons"
        ? `https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/128/color/${ticker.toLowerCase()}.png`
        : source === "hyperliquid"
          ? `https://app.hyperliquid.xyz/coins/${ticker}.svg`
          : fallbackSrc;

  useEffect(() => {
    setSource(logoUrl ? "market" : "hyperliquid");
  }, [logoUrl, symbol]);

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary/70 ${className}`}
      aria-label={`${ticker} token`}
    >
      {src ? (
        <img
          src={src}
          alt={`${ticker} logo`}
          className="h-[78%] w-[78%] object-contain"
          loading="lazy"
          onError={() =>
            setSource((current) =>
              current === "market"
                ? "hyperliquid"
                : current === "hyperliquid"
                  ? "icons"
                  : "fallback",
            )
          }
        />
      ) : null}
    </div>
  );
}
