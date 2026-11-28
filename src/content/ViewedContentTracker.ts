import { createViewedContentMessage } from "./messages";
import type { ContentEntry, ContentSection } from "./contentValidator";
import { buildStopPayload, validateContent } from "./contentValidator";

const CONTENT_SELECTOR = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "li",
  "blockquote",
  "pre",
  "figcaption",
  "td",
  "th",
].join(",");

const MAX_CONTENT_LENGTH = 4_000;

const NON_PRODUCTIVE_SELECTOR =
  "footer, nav, aside, [role='navigation'], [role='contentinfo'], [role='complementary']";

const BAD_PATTERNS = [
  /ad/i,
  /ads/i,
  /banner/i,
  /sidebar/i,
  /related/i,
  /recommend/i,
  /comment/i,
  /footer/i,
  /header/i,
  /popup/i,
  /cookie/i,
  /share/i,
];

const IGNORE_TAGS = new Set([
  "NAV",
  "ASIDE",
  "FOOTER",
  "HEADER",
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "IFRAME",
  "ADVERTISEMENT",
]);

const matchesBadPattern = (element: Element): boolean =>
  BAD_PATTERNS.some((p) => p.test(`${element.className} ${element.id}`));

const hasNonProductiveAncestor = (element: Element): boolean => {
  let current: Element | null = element;
  while (current && current !== document.documentElement) {
    if (IGNORE_TAGS.has(current.tagName) || matchesBadPattern(current)) return true;
    current = current.parentElement;
  }
  return false;
};

const isProductiveContent = (element: Element): boolean => {
  if (element.closest(NON_PRODUCTIVE_SELECTOR)) return false;
  if (hasNonProductiveAncestor(element)) return false;

  if (/^H[1-6]$/.test(element.tagName)) {
    const links = element.querySelectorAll("a");
    if (links.length === 0) return true;

    const linkText = Array.from(links)
      .map((a) => (a.textContent ?? "").trim())
      .join("");
    const headingText = (element.textContent ?? "").trim();
    if (linkText === headingText) return false;
  }

  return true;
};

/**
 * Envia ao background somente blocos que entraram na área visível da página.
 * O MutationObserver inclui conteúdo carregado depois da navegação inicial.
 */

export const startViewedContentTracker = (keywords?: string[]) => {
  const observed = new WeakSet<Element>();
  const seen = new WeakSet<Element>();
  let seenCount = 0;
  let allEntries: ContentEntry[] = [];
  let pendingEntries: ContentEntry[] = [];
  let flushTimer: number | undefined;

  const flush = async (url: string = location.href) => {
    flushTimer = undefined;
    const entries = pendingEntries;
    pendingEntries = [];

    if (entries.length === 0) return;

    const validated = validateContent(entries, keywords);
    if (validated.length > 0) {
      await browser.runtime.sendMessage(createViewedContentMessage(url, validated));
    }
  };

  const queueContent = (element: Element) => {
    const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!text) return;

    const entry: ContentEntry = { text: text.slice(0, MAX_CONTENT_LENGTH), element };
    allEntries.push(entry);
    pendingEntries.push(entry);
    if (flushTimer === undefined) {
      flushTimer = window.setTimeout(() => void flush(), 500);
    }
  };

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (
          document.visibilityState !== "visible" ||
          !entry.isIntersecting ||
          seen.has(entry.target)
        )
          continue;

        seen.add(entry.target);
        seenCount++;
        intersectionObserver.unobserve(entry.target);
        queueContent(entry.target);
      }
    },
    { threshold: 0.15 },
  );

  const observe = (element: Element) => {
    if (
      observed.has(element) ||
      element.closest("#aria-extension-root") ||
      !isProductiveContent(element)
    )
      return;
    observed.add(element);
    intersectionObserver.observe(element);
  };

  const observeWithin = (root: ParentNode) => {
    if (root instanceof Element && root.matches(CONTENT_SELECTOR))
      observe(root);
    root.querySelectorAll?.(CONTENT_SELECTOR).forEach(observe);
  };

  observeWithin(document);

  const mutationObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof Element) observeWithin(node);
      });
    }
  });

  mutationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  const getPayload = (url: string = location.href) =>
    buildStopPayload(url, allEntries);

  return {
    seen,
    seenCount,
    get allEntries() {
      return allEntries;
    },
    getPayload,
    cleanup: async (url: string = location.href) => {
      mutationObserver.disconnect();
      intersectionObserver.disconnect();
      if (flushTimer !== undefined) window.clearTimeout(flushTimer);
      await flush(url);
    },
  };
};
