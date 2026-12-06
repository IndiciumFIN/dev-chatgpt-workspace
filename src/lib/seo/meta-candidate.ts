/** Helper candidato para meta tags multilíngues.
 *  Retorna objeto estruturado compatível com TanStack Router head.
 *  Não gera HTML. Não altera páginas existentes. */
export interface MetaCandidate {
  lang: string;
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  canonical?: string;
  hreflang?: Record<string, string>;
}

export interface StructuredMeta {
  lang: string;
  title: string;
  meta: Array<{ name?: string; property?: string; content: string }>;
  links: Array<{ rel: string; href: string; hrefLang?: string }>;
}

export function buildStructuredMeta(input: MetaCandidate): StructuredMeta {
  const meta: StructuredMeta['meta'] = [
    { name: 'description', content: input.description },
    { property: 'og:title', content: input.ogTitle ?? input.title },
    { property: 'og:description', content: input.ogDescription ?? input.description },
    { property: 'og:locale', content: input.lang },
  ];
  const links: StructuredMeta['links'] = [];
  if (input.canonical) {
    links.push({ rel: 'canonical', href: input.canonical });
  }
  if (input.hreflang) {
    for (const [lang, href] of Object.entries(input.hreflang)) {
      links.push({ rel: 'alternate', href, hrefLang: lang });
    }
  }
  return { lang: input.lang, title: input.title, meta, links };
}
