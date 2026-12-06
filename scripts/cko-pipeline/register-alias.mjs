import { registerHooks } from 'node:module';
import { existsSync, statSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = realpathSync(resolve(process.cwd(), 'src'));
registerHooks({resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith('@/')) return nextResolve(specifier, context);
  const base = resolve(root, specifier.slice(2));
  const inside = p => { const r = relative(root,p); return r !== '..' && !r.startsWith('..'+sep) && !isAbsolute(r); };
  if (!inside(base)) throw Error('Alias outside src: '+specifier);
  const candidates = [base, ...['.ts','.tsx','.js','.mjs','.json'].map(ext=>base+ext), ...['index.ts','index.tsx','index.js','index.mjs'].map(name=>resolve(base,name))];
  for(const p of candidates) if(existsSync(p)&&statSync(p).isFile()) {
    const actual=realpathSync(p); if(!inside(actual)) throw Error('Alias symlink outside src: '+specifier);
    return nextResolve(pathToFileURL(actual).href,context);
  }
  throw Error('Unresolved canonical alias: '+specifier);
}});
