import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
// Historical route identifiers only; no editorial content or media duplicated.
const cases = [
  {
    "slug": "seringas-e-agulhas",
    "id": "agulhas-medicas-em-destaque",
    "url": "/bibliotecas/assets/seringas-e-agulhas/agulhas-medicas-em-destaque.avif"
  },
  {
    "slug": "anatomia",
    "id": "anatomical-regions-learning-poster",
    "url": "/bibliotecas/assets/anatomia/anatomical-regions-learning-poster.avif"
  },
  {
    "slug": "anatomia",
    "id": "anatomical-structures-collection",
    "url": "/bibliotecas/assets/anatomia/anatomical-structures-collection.avif"
  },
  {
    "slug": "anatomia",
    "id": "anatomical-tissue-models-and-slides",
    "url": "/bibliotecas/assets/anatomia/anatomical-tissue-models-and-slides.avif"
  },
  {
    "slug": "anatomia",
    "id": "anatomy-models-and-educational-charts",
    "url": "/bibliotecas/assets/anatomia/anatomy-models-and-educational-charts.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "bilingual-medical-gauze-collection",
    "url": "/bibliotecas/assets/feridas-e-curativos/bilingual-medical-gauze-collection.avif"
  },
  {
    "slug": "anatomia",
    "id": "caring-hands-cradling-a-glossy-heart",
    "url": "/bibliotecas/assets/anatomia/caring-hands-cradling-a-glossy-heart.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "charcoal-felt-flower-patch",
    "url": "/bibliotecas/assets/feridas-e-curativos/charcoal-felt-flower-patch.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "curativos-biblioteca-de-materiais-medicos",
    "url": "/bibliotecas/assets/feridas-e-curativos/curativos-biblioteca-de-materiais-medicos.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "curativos-kit-de-cuidados-medicos",
    "url": "/bibliotecas/assets/feridas-e-curativos/curativos-kit-de-cuidados-medicos.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "diagonal-pink-hub-hypodermic-needle",
    "url": "/bibliotecas/assets/seringas-e-agulhas/diagonal-pink-hub-hypodermic-needle.avif"
  },
  {
    "slug": "anatomia",
    "id": "educational-anatomy-organ-models",
    "url": "/bibliotecas/assets/anatomia/educational-anatomy-organ-models.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "five-color-coded-medical-needles",
    "url": "/bibliotecas/assets/seringas-e-agulhas/five-color-coded-medical-needles.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "fluffy-cream-medical-dressing-pad",
    "url": "/bibliotecas/assets/feridas-e-curativos/fluffy-cream-medical-dressing-pad.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-3d-anatomical-heart",
    "url": "/bibliotecas/assets/anatomia/glossy-3d-anatomical-heart.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-3d-human-lungs-illustration",
    "url": "/bibliotecas/assets/anatomia/glossy-3d-human-lungs-illustration.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-3d-kidney-and-urinary-tract-anatomy",
    "url": "/bibliotecas/assets/anatomia/glossy-3d-kidney-and-urinary-tract-anatomy.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-blue-button-with-white-lungs",
    "url": "/bibliotecas/assets/anatomia/glossy-blue-button-with-white-lungs.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "glossy-clear-hydrogel-patch",
    "url": "/bibliotecas/assets/feridas-e-curativos/glossy-clear-hydrogel-patch.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-head-profile-with-brain-gear",
    "url": "/bibliotecas/assets/anatomia/glossy-head-profile-with-brain-gear.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-purple-brain-icon",
    "url": "/bibliotecas/assets/anatomia/glossy-purple-brain-icon.avif"
  },
  {
    "slug": "anatomia",
    "id": "glossy-red-heart-button",
    "url": "/bibliotecas/assets/anatomia/glossy-red-heart-button.avif"
  },
  {
    "slug": "anatomia",
    "id": "human-body-systems-anatomy-display",
    "url": "/bibliotecas/assets/anatomia/human-body-systems-anatomy-display.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "hydrocolloid-dressing-patch",
    "url": "/bibliotecas/assets/feridas-e-curativos/hydrocolloid-dressing-patch.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "isolated-beige-foam-wound-dressing",
    "url": "/bibliotecas/assets/feridas-e-curativos/isolated-beige-foam-wound-dressing.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "layered-foam-adhesive-dressing",
    "url": "/bibliotecas/assets/feridas-e-curativos/layered-foam-adhesive-dressing.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "medical-dressing-collection",
    "url": "/bibliotecas/assets/feridas-e-curativos/medical-dressing-collection.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "medical-skin-injury-training-kit",
    "url": "/bibliotecas/assets/feridas-e-curativos/medical-skin-injury-training-kit.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "medical-tape-and-adhesive-dressing-collection",
    "url": "/bibliotecas/assets/feridas-e-curativos/medical-tape-and-adhesive-dressing-collection.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "minimal-blue-syringe-icon",
    "url": "/bibliotecas/assets/seringas-e-agulhas/minimal-blue-syringe-icon.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "photorealistic-diagonal-medical-needle-assembly",
    "url": "/bibliotecas/assets/seringas-e-agulhas/photorealistic-diagonal-medical-needle-assembly.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "pink-hub-hypodermic-needle-cutout",
    "url": "/bibliotecas/assets/seringas-e-agulhas/pink-hub-hypodermic-needle-cutout.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "stacked-surgical-drapes-and-gauze",
    "url": "/bibliotecas/assets/feridas-e-curativos/stacked-surgical-drapes-and-gauze.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "sterile-gauze-compresses-display",
    "url": "/bibliotecas/assets/feridas-e-curativos/sterile-gauze-compresses-display.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "syringe-materials-library-cover",
    "url": "/bibliotecas/assets/seringas-e-agulhas/syringe-materials-library-cover.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "textured-bandage-collection-display",
    "url": "/bibliotecas/assets/feridas-e-curativos/textured-bandage-collection-display.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "textured-medical-mesh-pad",
    "url": "/bibliotecas/assets/feridas-e-curativos/textured-medical-mesh-pad.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "transparent-medical-adhesive-film-patch",
    "url": "/bibliotecas/assets/feridas-e-curativos/transparent-medical-adhesive-film-patch.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "white-fibrous-felt-pad",
    "url": "/bibliotecas/assets/feridas-e-curativos/white-fibrous-felt-pad.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "wound-care-kit-essentials",
    "url": "/bibliotecas/assets/feridas-e-curativos/wound-care-kit-essentials.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "00-hero-ferimento",
    "url": "/bibliotecas/assets/feridas-e-curativos/00-hero-ferimento.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "00-hero-ferimento-white",
    "url": "/bibliotecas/assets/feridas-e-curativos/00-hero-ferimento-white.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "01-estagio-limpa-superficial",
    "url": "/bibliotecas/assets/feridas-e-curativos/01-estagio-limpa-superficial.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "02-estagio-profunda-parcial",
    "url": "/bibliotecas/assets/feridas-e-curativos/02-estagio-profunda-parcial.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "03-estagio-profunda-total",
    "url": "/bibliotecas/assets/feridas-e-curativos/03-estagio-profunda-total.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "04-estagio-extensa-complexa",
    "url": "/bibliotecas/assets/feridas-e-curativos/04-estagio-extensa-complexa.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "05-estagio-ferida-cronica",
    "url": "/bibliotecas/assets/feridas-e-curativos/05-estagio-ferida-cronica.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "06-video-avaliacao-feridas",
    "url": "/bibliotecas/assets/feridas-e-curativos/06-video-avaliacao-feridas.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "07-video-limpeza-ferida",
    "url": "/bibliotecas/assets/feridas-e-curativos/07-video-limpeza-ferida.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "08-video-desbridamento",
    "url": "/bibliotecas/assets/feridas-e-curativos/08-video-desbridamento.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "09-video-aplicacao-curativos",
    "url": "/bibliotecas/assets/feridas-e-curativos/09-video-aplicacao-curativos.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "20-icone-classificacao-pessoa",
    "url": "/bibliotecas/assets/feridas-e-curativos/20-icone-classificacao-pessoa.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "21-icone-exsudato-gota",
    "url": "/bibliotecas/assets/feridas-e-curativos/21-icone-exsudato-gota.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "22-icone-alerta",
    "url": "/bibliotecas/assets/feridas-e-curativos/22-icone-alerta.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "23-icone-check",
    "url": "/bibliotecas/assets/feridas-e-curativos/23-icone-check.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "24-icone-documento",
    "url": "/bibliotecas/assets/feridas-e-curativos/24-icone-documento.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "25-icone-imprimir",
    "url": "/bibliotecas/assets/feridas-e-curativos/25-icone-imprimir.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "26-icone-compartilhar",
    "url": "/bibliotecas/assets/feridas-e-curativos/26-icone-compartilhar.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "27-icone-play",
    "url": "/bibliotecas/assets/feridas-e-curativos/27-icone-play.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "28-badge-time-t",
    "url": "/bibliotecas/assets/feridas-e-curativos/28-badge-time-t.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "29-badge-time-i",
    "url": "/bibliotecas/assets/feridas-e-curativos/29-badge-time-i.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "30-badge-time-m",
    "url": "/bibliotecas/assets/feridas-e-curativos/30-badge-time-m.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "31-badge-time-e",
    "url": "/bibliotecas/assets/feridas-e-curativos/31-badge-time-e.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "32-badge-passo-1",
    "url": "/bibliotecas/assets/feridas-e-curativos/32-badge-passo-1.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "33-badge-passo-2",
    "url": "/bibliotecas/assets/feridas-e-curativos/33-badge-passo-2.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "34-badge-passo-3",
    "url": "/bibliotecas/assets/feridas-e-curativos/34-badge-passo-3.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "35-badge-passo-4",
    "url": "/bibliotecas/assets/feridas-e-curativos/35-badge-passo-4.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "36-badge-passo-5",
    "url": "/bibliotecas/assets/feridas-e-curativos/36-badge-passo-5.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "37-badge-passo-6",
    "url": "/bibliotecas/assets/feridas-e-curativos/37-badge-passo-6.avif"
  },
  {
    "slug": "feridas-e-curativos",
    "id": "38-badge-passo-7",
    "url": "/bibliotecas/assets/feridas-e-curativos/38-badge-passo-7.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "00-hero-seringa",
    "url": "/bibliotecas/assets/seringas-e-agulhas/00-hero-seringa.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "00-hero-seringa-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/00-hero-seringa-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "01-luer-slip",
    "url": "/bibliotecas/assets/seringas-e-agulhas/01-luer-slip.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "01-luer-slip-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/01-luer-slip-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "02-luer-lock",
    "url": "/bibliotecas/assets/seringas-e-agulhas/02-luer-lock.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "02-luer-lock-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/02-luer-lock-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "03-capacidade-1ml",
    "url": "/bibliotecas/assets/seringas-e-agulhas/03-capacidade-1ml.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "03-capacidade-1ml-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/03-capacidade-1ml-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "04-capacidade-3ml",
    "url": "/bibliotecas/assets/seringas-e-agulhas/04-capacidade-3ml.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "04-capacidade-3ml-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/04-capacidade-3ml-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "05-capacidade-5ml",
    "url": "/bibliotecas/assets/seringas-e-agulhas/05-capacidade-5ml.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "05-capacidade-5ml-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/05-capacidade-5ml-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "06-capacidade-10ml",
    "url": "/bibliotecas/assets/seringas-e-agulhas/06-capacidade-10ml.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "06-capacidade-10ml-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/06-capacidade-10ml-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "07-capacidade-20ml",
    "url": "/bibliotecas/assets/seringas-e-agulhas/07-capacidade-20ml.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "07-capacidade-20ml-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/07-capacidade-20ml-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "08-capacidade-50-60ml",
    "url": "/bibliotecas/assets/seringas-e-agulhas/08-capacidade-50-60ml.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "08-capacidade-50-60ml-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/08-capacidade-50-60ml-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "09-seringa-componentes",
    "url": "/bibliotecas/assets/seringas-e-agulhas/09-seringa-componentes.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "09-seringa-componentes-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/09-seringa-componentes-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "10-embolo-central",
    "url": "/bibliotecas/assets/seringas-e-agulhas/10-embolo-central.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "10-embolo-central-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/10-embolo-central-white.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "11-embolo-seguranca",
    "url": "/bibliotecas/assets/seringas-e-agulhas/11-embolo-seguranca.avif"
  },
  {
    "slug": "seringas-e-agulhas",
    "id": "11-embolo-seguranca-white",
    "url": "/bibliotecas/assets/seringas-e-agulhas/11-embolo-seguranca-white.avif"
  }
];
const manifest=JSON.parse(readFileSync("src/content/bibliotecas-drive-manifest.json","utf8"));
assert.equal(cases.length,94);
for(const x of cases){
 const matches=manifest.assets.filter(a=>a.category===x.slug&&a.url===x.url);
 assert.equal(matches.length,1,x.id);
}
const browser=await chromium.launch({headless:true});
const failures=[];
let passed=0;
async function check(page,x){
 const route="/bibliotecas/"+x.slug+"/"+x.id;
 const response=await page.goto("http://127.0.0.1:4173"+route,{waitUntil:"domcontentloaded",timeout:30000});
 assert.equal(response?.status(),200,route);
 assert.match(await page.locator('meta[name="robots"]').getAttribute("content"),/noindex/i);
 await page.getByRole("heading",{name:"Conteúdo do objeto",exact:true}).waitFor({timeout:15000});
 const image=page.locator('img[src="'+x.url+'"]').first();
 await image.waitFor({state:"attached",timeout:15000});
 await image.scrollIntoViewIfNeeded();
 await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await image.elementHandle(),{timeout:15000});
 assert.ok((await image.getAttribute("alt"))?.trim(),route+" missing alt");
 await page.getByRole("button",{name:"Ficha técnica",exact:true}).click();
 await page.getByText("Resolução",{exact:true}).first().waitFor();
}
try{
 const queue=[...cases];
 await Promise.all(Array.from({length:4},async()=>{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 try{while(queue.length){const x=queue.shift();try{await check(page,x);passed++;}catch(e){failures.push(x.slug+"/"+x.id+": "+e.message);}}}finally{await page.close();}
 }));
 for(const slug of [...new Set(cases.map(x=>x.slug))]){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 try{await check(page,cases.find(x=>x.slug===slug));}catch(e){failures.push("mobile "+slug+": "+e.message);}finally{await page.close();}
 }
 console.log("BIB01_HTTP_BROWSER",JSON.stringify({desktopPassed:passed,desktopTotal:94,mobileSample:3,failures}));
 assert.equal(failures.length,0);
 assert.equal(passed,94);
}finally{await browser.close();}
