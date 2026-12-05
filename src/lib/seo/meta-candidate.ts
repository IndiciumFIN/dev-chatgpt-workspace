/** Helper candidato para meta tags multilíngues.
 *  Não altera páginas existentes. Uso exige revisão. */
export interface MetaCandidate {
  lang: 'pt-BR' | 'en' | 'es';
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
}

export function buildMeta(input: MetaCandidate): string {
  return [
    `<title>${input.title}</title>`,
    `<meta name="description" content="${input.description}" />`,
    `<meta property="og:title" content="${input.ogTitle ?? input.title}" />`,
    `<meta property="og:description" content="${input.ogDescription ?? input.description}" />`,
    `<html lang="${input.lang}">`,
  ].join('\n');
}
