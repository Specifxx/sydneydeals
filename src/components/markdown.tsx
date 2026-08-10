import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn, safeExternalUrl } from "@/lib/utils";

/**
 * Renders user-submitted markdown. Raw HTML is *not* enabled (react-markdown
 * skips it by default), so this is safe for untrusted input; links are still
 * protocol-checked before they reach an href.
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("prose-deal text-[15px]", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children: linkChildren }) {
            const safe = safeExternalUrl(href);
            if (!safe) return <span>{linkChildren}</span>;
            return (
              <a href={safe} target="_blank" rel="nofollow noopener noreferrer">
                {linkChildren}
              </a>
            );
          },
          img({ src, alt }) {
            const safe = safeExternalUrl(typeof src === "string" ? src : null);
            if (!safe) return null;
            // eslint-disable-next-line @next/next/no-img-element
            return <img src={safe} alt={alt ?? ""} loading="lazy" />;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
