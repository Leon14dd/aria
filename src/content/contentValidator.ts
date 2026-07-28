import { removeStopwords, eng, por, porBr, spa, fra } from "stopword";

export type ContentEntry = {
  text: string;
  element: Element;
};

export type ContentSection = {
  heading: string;
  headingLevel: number;
  items: string[];
};

export type StopPayload = {
  url: string;
  stoppedAt: string;
  totalElements: number;
  sections: ContentSection[];
  keywords: string[];
};

export type PageGroup = {
  sections: ContentSection[];
  keywords: string[];
};

export type AggregatedPayload = {
  stoppedAt: string;
  pages: Record<string, PageGroup>;
};

const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

export const DEFAULT_KEYWORDS: string[] = [
  "importante",
  "importantly",
  "notably",
  "critical",
  "essential",
  "significant",
  "key",
  "crucial",
  "vital",
  "fundamental",
  "principal",
  "main",
  "primary",
  "major",
  "core",
  "central",
  "emphasis",
  "highlight",
  "noteworthy",
  "attention",
  "remember",
  "recall",
  "summary",
  "summarize",
  "summarise",
  "conclusion",
  "conclude",
  "therefore",
  "thus",
  "hence",
  "overall",
  "overview",
  "recap",
  "要点",
  "总结",
  "重要",
  "关键",
  "核心",
];

export function findClosestHeading(element: Element): {
  text: string;
  level: number;
} {
  let current: Element | null = element;

  while (current && current !== document.documentElement) {
    let sibling: Element | null = current.previousElementSibling;
    while (sibling) {
      const tag = sibling.tagName.toLowerCase();
      if (HEADING_TAGS.has(tag)) {
        return {
          text: (sibling.textContent ?? "").replace(/\s+/g, " ").trim(),
          level: parseInt(tag[1], 10),
        };
      }
      sibling = sibling.previousElementSibling;
    }
    current = current.parentElement;
  }

  return { text: "", level: 0 };
}

export function groupBySections(entries: ContentEntry[]): ContentSection[] {
  const sectionMap = new Map<string, ContentSection>();

  for (const entry of entries) {
    const heading = findClosestHeading(entry.element);
    const key = `${heading.level}:${heading.text}`;

    let section = sectionMap.get(key);
    if (!section) {
      section = { heading: heading.text, headingLevel: heading.level, items: [] };
      sectionMap.set(key, section);
    }
    section.items.push(entry.text);
  }

  return [...sectionMap.values()];
}

export function filterByKeywords(
  sections: ContentSection[],
  keywords: string[] = DEFAULT_KEYWORDS,
): ContentSection[] {
  if (keywords.length === 0) return sections;

  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((text) =>
        keywords.some((kw) => text.toLowerCase().includes(kw.toLowerCase())),
      ),
    }))
    .filter((section) => section.items.length > 0);
}

export function validateContent(
  entries: ContentEntry[],
  keywords: string[] = DEFAULT_KEYWORDS,
): string[] {
  if (entries.length === 0) return [];

  const sections = groupBySections(entries);
  const filteredSections = filterByKeywords(sections, keywords);

  return filteredSections.flatMap((section) => section.items);
}

export function extractKeywords(
  texts: string[],
  stopwords?: string[],
): string[] {
  const langStopwords = stopwords ?? [
    ...eng,
    ...por,
    ...porBr,
    ...spa,
    ...fra,
  ];

  const tokens = texts
    .flatMap((text) =>
      text
        .toLowerCase()
        .split(/[\s,.;:!?()\[\]{}"''""\/\\|`~@#$%^&*+=<>]+/),
    )
    .filter(
      (word) =>
        word.length > 2 &&
        /[a-zA-Z\u00C0-\u024F\u4e00-\u9fff]/.test(word),
    );

  const filtered = removeStopwords(tokens, langStopwords);

  const freq: Record<string, number> = {};
  for (const word of filtered) {
    freq[word] = (freq[word] ?? 0) + 1;
  }

  return Object.entries(freq)
    .sort(([, a], [, b]) => b - a)
    .map(([word]) => word);
}

export function buildStopPayload(
  url: string,
  entries: ContentEntry[],
): StopPayload {
  const sections = groupBySections(entries);
  const allTexts = sections.flatMap((s) => s.items);
  const keywords = extractKeywords(allTexts);

  return {
    url,
    stoppedAt: new Date().toISOString(),
    totalElements: entries.length,
    sections,
    keywords,
  };
}

export function aggregatePayloads(
  payloads: { url: string; sections: ContentSection[]; keywords: string[] }[],
): AggregatedPayload {
  const pages: Record<string, PageGroup> = {};

  for (const p of payloads) {
    if (!pages[p.url]) {
      pages[p.url] = {
        sections: [...p.sections],
        keywords: [...p.keywords],
      };
    } else {
      const existing = pages[p.url];
      existing.sections.push(...p.sections);
      const seen = new Set(existing.keywords);
      for (const kw of p.keywords) {
        if (!seen.has(kw)) {
          existing.keywords.push(kw);
          seen.add(kw);
        }
      }
    }
  }

  return {
    stoppedAt: new Date().toISOString(),
    pages,
  };
}
