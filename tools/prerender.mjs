import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT, 'index.html');
const TEMPLATE_PATH = path.join(ROOT, 'src', 'template.html');

const SITE_URL = 'https://portafolioluis.vercel.app';
const META_DESC =
  'Ingeniero de Sistemas UIS (grado: dic. 2026) · Desarrollador de Software Full-Stack y Automatización. Software en producción: IA empresarial con RAG y citas verificadas, POS offline, apps Flutter, Shopify y automatización con Python y OCR.';

function stripTags(html) {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function matchAll(str, re) {
  const out = [];
  let m;
  while ((m = re.exec(str)) !== null) out.push(m);
  return out;
}

function extractSection(html, marker) {
  const start = html.indexOf(marker);
  if (start === -1) throw new Error(`No se encontró marcador ${marker}`);
  const secStart = html.indexOf('<section', start);
  const secEnd = html.indexOf('</section>', secStart);
  return html.slice(secStart, secEnd + '</section>'.length);
}

function parseTemplateData(tpl) {
  const dcStart = tpl.indexOf('<x-dc>');
  const dcEnd = tpl.lastIndexOf('</x-dc>');
  const body = tpl.slice(dcStart, dcEnd);

  // Hero
  const heroSec = extractSection(body, '<!-- HERO -->');
  const heroBadge = stripTags(
    heroSec.match(/<span[^>]*color:oklch\(0\.85 0\.1 150\)[^>]*>([\s\S]*?)<\/span>/)[1]
  );
  const heroRole = stripTags(
    heroSec.match(/<div[^>]*letter-spacing:0\.12em[^>]*>([\s\S]*?)<\/div>/)[1]
  );
  const heroEdu = stripTags(
    heroSec.match(/<div[^>]*data-tj-formacion[^>]*>([\s\S]*?)<\/div>/)[1]
  );
  const heroName = stripTags(heroSec.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]);
  const heroLead = stripTags(heroSec.match(/<p[^>]*>([\s\S]*?)<\/p>/)[1]);
  const heroChips = matchAll(
    heroSec,
    /<span[^>]*border:1px solid oklch\(0\.32 0\.02 240\)[^>]*>([\s\S]*?)<\/span>/g
  ).map((m) => stripTags(m[1]));

  // Intro
  const introSec = extractSection(body, '<!-- INTRO STATEMENT -->');
  const introParagraphs = matchAll(introSec, /<p[^>]*>([\s\S]*?)<\/p>/g).map((m) =>
    stripTags(m[1])
  );

  // Servicios
  const servSec = extractSection(body, '<!-- SERVICIOS -->');
  const servCards = matchAll(
    servSec,
    /<div style="background:oklch\(0\.18 0\.02 240\); padding:32px[^"]*">\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<\/div>/g
  ).map((m) => ({
    title: stripTags(m[1]),
    desc: stripTags(m[2]),
    highlight: stripTags(m[3]),
  }));

  // Experiencia
  const expSec = extractSection(body, '<!-- EXPERIENCIA -->');
  const expBlocks = expSec
    .split('<div data-tj-rev')
    .slice(1)
    .map((blk) => {
      const period = stripTags(
        blk.match(/<div style="font-family:'Space Mono',monospace; font-size:13px;[^>]*>([\s\S]*?)<\/div>/)[1]
      );
      const location = stripTags(
        blk.match(/<div style="font-family:'Space Mono',monospace; font-size:12px;[^>]*>([\s\S]*?)<\/div>/)[1]
      );
      const role = stripTags(blk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]);
      const orgMatch = blk.match(
        /<div style="font-family:'Space Mono',monospace; font-size:13px; color:oklch\(0\.78 0\.15 195\)[^>]*>([\s\S]*?)<\/div>/
      );
      const org = orgMatch ? stripTags(orgMatch[1]) : '';
      const bullets = matchAll(blk, /<li[^>]*>([\s\S]*?)<\/li>/g).map((m) => stripTags(m[1]));
      return { period, location, role, org, bullets };
    });

  // Proyectos
  const projSec = extractSection(body, '<!-- PROYECTOS -->');
  const projBlocks = projSec
    .split('<div data-tj-rev')
    .slice(1)
    .map((blk) => {
      const tag = stripTags(
        blk.match(/<div style="font-family:'Space Mono',monospace; font-size:13px; letter-spacing:0\.1em; color:oklch\(0\.78 0\.15 150\);">([\s\S]*?)<\/div>/)[1]
      );
      const status = stripTags(
        blk.match(/<div style="font-family:'Space Mono',monospace; font-size:11px; letter-spacing:0\.1em; color:oklch\(0\.62 0\.02 240\)[^>]*>([\s\S]*?)<\/div>/)[1]
      );
      const title = stripTags(blk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]);
      const metrics = matchAll(
        blk,
        /<div><div data-tj-num[^>]*>([\s\S]*?)<\/div><div[^>]*>([\s\S]*?)<\/div><\/div>/g
      ).map((m) => `${stripTags(m[1])} ${stripTags(m[2])}`);
      const tags = matchAll(
        blk,
        /<span style="font-family:'Space Mono',monospace; font-size:12px; padding:5px 12px;[^>]*>([\s\S]*?)<\/span>/g
      ).map((m) => stripTags(m[1]));

      const problemMatch = blk.match(/>EL PROBLEMA<\/div>\s*<p[^>]*>([\s\S]*?)<\/p>/);
      const solutionMatch = blk.match(/>LA SOLUCIÓN<\/div>\s*<p[^>]*>([\s\S]*?)<\/p>/);
      const resultMatch = blk.match(/>EL RESULTADO<\/div>\s*<p[^>]*>([\s\S]*?)<\/p>/);
      const audienceMatch = blk.match(
        /<\/p>\s*<div style="font-family:'Space Mono',monospace; font-size:12px; color:oklch\(0\.6 0\.02 240\);">([\s\S]*?)<\/div>/
      );
      const linkMatch = blk.match(/<a class="tj-ver" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);

      return {
        tag,
        status,
        title,
        metrics,
        tags,
        problem: problemMatch ? stripTags(problemMatch[1]) : '',
        solution: solutionMatch ? stripTags(solutionMatch[1]) : '',
        result: resultMatch ? stripTags(resultMatch[1]) : '',
        audience: audienceMatch ? stripTags(audienceMatch[1]) : '',
        link: linkMatch ? { href: linkMatch[1], label: stripTags(linkMatch[2]) } : null,
      };
    });

  // Proceso
  const procSec = extractSection(body, '<!-- PROCESO -->');
  const procSteps = matchAll(
    procSec,
    /<div>\s*<div[^>]*>(\d+)<\/div>\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/div>/g
  ).map((m) => ({ num: m[1], title: stripTags(m[2]), desc: stripTags(m[3]) }));

  // Testimonios
  const testSec = extractSection(body, '<!-- TESTIMONIOS -->');
  const testimonials = matchAll(
    testSec,
    /<div style="border:1px solid oklch\(0\.28 0\.02 240\); border-radius:14px; padding:32px;">\s*<p[^>]*>([\s\S]*?)<\/p>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<\/div>/g
  ).map((m) => ({ quote: stripTags(m[1]), author: stripTags(m[2]) }));

  // Stack y Formación
  const stackSec = extractSection(body, '<!-- STACK -->');
  const stackCats = matchAll(
    stackSec,
    /<div><div style="font-family:'Space Mono',monospace; font-size:13px; color:oklch\(0\.78 0\.15 150\); margin-bottom:8px;">([\s\S]*?)<\/div><div[^>]*>([\s\S]*?)<\/div><\/div>/g
  ).map((m) => ({ category: stripTags(m[1]), items: stripTags(m[2]) }));

  const eduTitle = stripTags(stackSec.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]);
  const eduDates = stripTags(
    stackSec.match(/<div style="font-family:'Space Mono',monospace; font-size:13px; color:oklch\(0\.78 0\.15 150\); margin-bottom:10px;">([\s\S]*?)<\/div>/)[1]
  );
  const eduThesis = stripTags(
    stackSec.match(/<div style="font-size:15px; line-height:1\.6; color:oklch\(0\.85 0\.01 240\); margin-bottom:24px;">([\s\S]*?)<\/div>/)[1]
  );
  const certs = matchAll(stackSec, /<li>([\s\S]*?)<\/li>/g).map((m) => stripTags(m[1]));
  const languages = stripTags(
    stackSec.match(/<div style="font-family:'Space Mono',monospace; font-size:12px; color:oklch\(0\.68 0\.02 240\);">([\s\S]*?)<\/div>/)[1]
  );

  return {
    hero: { heroBadge, heroRole, heroEdu, heroName, heroLead, heroChips },
    introParagraphs,
    servCards,
    expBlocks,
    projBlocks,
    procSteps,
    testimonials,
    stackCats,
    education: { eduTitle, eduDates, eduThesis, certs, languages },
  };
}

function buildJsonLd(data) {
  const knowsAbout = data.stackCats
    .flatMap((c) => c.items.split('·').map((s) => s.trim()))
    .filter(Boolean);

  const projectItems = data.projBlocks.map((p, idx) => {
    const displayTag = p.tag === 'ENTERPRISE AI OS' ? 'Enterprise AI OS' : p.tag;
    const item = {
      '@type': p.link && p.link.href.includes('github.com') ? 'SoftwareSourceCode' : 'SoftwareApplication',
      name: `${displayTag} — ${p.title}`,
      description: `${p.problem} ${p.solution} ${p.result}`.trim(),
      applicationCategory: 'BusinessApplication',
      author: { '@id': `${SITE_URL}/#person` },
    };
    if (p.link) {
      if (p.link.href.includes('github.com')) {
        item.codeRepository = p.link.href;
      }
      item.url = p.link.href;
    }
    return {
      '@type': 'ListItem',
      position: idx + 1,
      item,
    };
  });

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${SITE_URL}/#profile`,
        url: `${SITE_URL}/`,
        name: `${data.hero.heroName} — Desarrollador de Software`,
        inLanguage: 'es',
        mainEntity: { '@id': `${SITE_URL}/#person` },
      },
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: data.hero.heroName,
        jobTitle: 'Ingeniero de Sistemas · Desarrollador de Software Full-Stack y Automatización',
        description: META_DESC,
        url: `${SITE_URL}/`,
        image: `${SITE_URL}/og.jpg`,
        email: 'mailto:ing.luisjimeneztj@gmail.com',
        telephone: '+573046279171',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Bucaramanga',
          addressRegion: 'Santander',
          addressCountry: 'CO',
        },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'Universidad Industrial de Santander (UIS)',
        },
        hasCredential: data.education.certs.map((cert) => ({
          '@type': 'EducationalOccupationalCredential',
          name: cert,
          recognizedBy: {
            '@type': 'Organization',
            name: 'Cisco Networking Academy',
          },
        })),
        knowsAbout,
        sameAs: [
          'https://github.com/Santiago17tj',
          'https://www.linkedin.com/in/luis-santiago-tarazona-jim%C3%A9nez-60b4232a1/',
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/#projects`,
        name: 'Proyectos destacados',
        itemListElement: projectItems,
      },
    ],
  };

  return JSON.stringify(graph, null, 2).replace(/<\/script/gi, '<\\/script');
}

function buildStaticHtml(data) {
  const { hero, introParagraphs, servCards, expBlocks, projBlocks, procSteps, testimonials, stackCats, education } =
    data;

  const chipsHtml = hero.heroChips
    .map((c) => `<span class="seo-chip">${escHtml(c)}</span>`)
    .join('');

  const servicesHtml = servCards
    .map(
      (s) => `        <article class="seo-card">
          <h3>${escHtml(s.title)}</h3>
          <p>${escHtml(s.desc)}</p>
          <p class="seo-accent">${escHtml(s.highlight)}</p>
        </article>`
    )
    .join('\n');

  const expHtml = expBlocks
    .map(
      (e) => `      <article class="seo-card">
        <p class="seo-meta">${escHtml(e.period)} · ${escHtml(e.location)}</p>
        <h3>${escHtml(e.role)}</h3>
        ${e.org ? `<p class="seo-cyan">${escHtml(e.org)}</p>` : ''}
        <ul>
          ${e.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('\n          ')}
        </ul>
      </article>`
    )
    .join('\n');

  const projHtml = projBlocks
    .map((p) => {
      const metricsHtml = p.metrics.length
        ? `<p class="seo-metrics">${p.metrics.map((m) => `<span>${escHtml(m)}</span>`).join(' · ')}</p>`
        : '';
      const tagsHtml = p.tags.length
        ? `<div class="seo-chips">${p.tags.map((t) => `<span class="seo-chip">${escHtml(t)}</span>`).join('')}</div>`
        : '';
      const linkHtml = p.link
        ? `<p><a class="seo-btn" href="${escHtml(p.link.href)}" target="_blank" rel="noopener noreferrer">${escHtml(p.link.label)}</a></p>`
        : '';
      const displayTitle = p.tag === 'ENTERPRISE AI OS' ? `Enterprise AI OS — ${p.title}` : p.title;
      return `      <article class="seo-card">
        <p class="seo-meta"><strong class="seo-green">${escHtml(p.tag)}</strong> · ${escHtml(p.status)}</p>
        <h3>${escHtml(displayTitle)}</h3>
        ${metricsHtml}
        ${tagsHtml}
        <p><strong>El problema:</strong> ${escHtml(p.problem)}</p>
        <p><strong>La solución:</strong> ${escHtml(p.solution)}</p>
        <p><strong>El resultado:</strong> ${escHtml(p.result)}</p>
        ${p.audience ? `<p class="seo-muted">${escHtml(p.audience)}</p>` : ''}
        ${linkHtml}
      </article>`;
    })
    .join('\n');

  const procHtml = procSteps
    .map(
      (s) => `        <div class="seo-card">
          <p class="seo-green">${escHtml(s.num)}</p>
          <h3>${escHtml(s.title)}</h3>
          <p>${escHtml(s.desc)}</p>
        </div>`
    )
    .join('\n');

  const testHtml = testimonials
    .map(
      (t) => `        <blockquote class="seo-card">
          <p>${escHtml(t.quote)}</p>
          <footer class="seo-muted">${escHtml(t.author)}</footer>
        </blockquote>`
    )
    .join('\n');

  const stackHtml = stackCats
    .map(
      (c) => `        <div class="seo-card">
          <p class="seo-green">${escHtml(c.category)}</p>
          <p>${escHtml(c.items)}</p>
        </div>`
    )
    .join('\n');

  return `  <!-- SEO-STATIC-START -->
  <main id="contenido-estatico">
    <nav class="seo-nav" aria-label="Navegación principal">
      <a href="#top" class="seo-brand">${escHtml(hero.heroName)}</a>
      <div class="seo-links">
        <a href="#servicios">Servicios</a>
        <a href="#experiencia">Experiencia</a>
        <a href="#proyectos">Proyectos</a>
        <a href="#stack">Stack</a>
        <a href="#contacto">Contacto</a>
      </div>
    </nav>

    <header id="top" class="seo-sec">
      <p class="seo-badge">${escHtml(hero.heroBadge)}</p>
      <p class="seo-cyan">${escHtml(hero.heroRole)}</p>
      <p class="seo-muted">${escHtml(hero.heroEdu)}</p>
      <h1>${escHtml(hero.heroName)}</h1>
      <p class="seo-lead">${escHtml(hero.heroLead)}</p>
      <div class="seo-chips">${chipsHtml}</div>
      <div class="seo-actions">
        <a class="seo-btn-primary" href="/CV_Luis_Santiago_Tarazona_ES.pdf" download target="_blank" rel="noopener noreferrer">Descargar hoja de vida (ES)</a>
        <a class="seo-btn" href="/CV_Luis_Santiago_Tarazona_EN.pdf" download target="_blank" rel="noopener noreferrer">Download CV (EN)</a>
        <a class="seo-btn" href="#proyectos">Ver proyectos</a>
        <a class="seo-btn" href="https://wa.me/573046279171" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
      <p class="seo-muted">${escHtml(introParagraphs[0] || '')}</p>
      <p class="seo-cyan">${escHtml(introParagraphs[1] || '')}</p>
    </header>

    <section id="servicios" class="seo-sec">
      <p class="seo-cyan">SERVICIOS</p>
      <h2>Qué hago</h2>
      <div class="seo-grid">
${servicesHtml}
      </div>
    </section>

    <section id="experiencia" class="seo-sec">
      <p class="seo-cyan">EXPERIENCIA PROFESIONAL</p>
      <h2>Dónde lo he hecho</h2>
${expHtml}
    </section>

    <section id="proyectos" class="seo-sec">
      <p class="seo-cyan">PROYECTOS</p>
      <h2>Lo que he construido</h2>
${projHtml}
    </section>

    <section id="proceso" class="seo-sec">
      <p class="seo-cyan">CÓMO TRABAJO</p>
      <h2>De la idea a la entrega</h2>
      <div class="seo-grid">
${procHtml}
      </div>
    </section>

    <section id="testimonios" class="seo-sec">
      <p class="seo-cyan">CLIENTES</p>
      <h2>Lo que dicen del trabajo</h2>
      <div class="seo-grid">
${testHtml}
      </div>
    </section>

    <section id="stack" class="seo-sec">
      <p class="seo-cyan">STACK TECNOLÓGICO</p>
      <h2>Herramientas que uso</h2>
      <div class="seo-grid">
${stackHtml}
      </div>

      <article class="seo-card" style="margin-top:24px;">
        <p class="seo-cyan">FORMACIÓN Y CERTIFICACIONES</p>
        <h3>${escHtml(education.eduTitle)}</h3>
        <p class="seo-green">${escHtml(education.eduDates)}</p>
        <p>${escHtml(education.eduThesis)}</p>
        <p class="seo-green" style="margin-top:12px;">CISCO NETWORKING ACADEMY</p>
        <ul>
          ${education.certs.map((c) => `<li>${escHtml(c)}</li>`).join('\n          ')}
        </ul>
        <p class="seo-muted">${escHtml(education.languages)}</p>
      </article>
    </section>

    <section id="contacto" class="seo-sec">
      <h2>Trabajemos juntos</h2>
      <p>Bucaramanga, Colombia (presencial, híbrido o remoto)</p>
      <ul>
        <li>GitHub: <a href="https://github.com/Santiago17tj" target="_blank" rel="noopener noreferrer">github.com/Santiago17tj</a></li>
        <li>LinkedIn: <a href="https://www.linkedin.com/in/luis-santiago-tarazona-jim%C3%A9nez-60b4232a1/" target="_blank" rel="noopener noreferrer">Luis Santiago Tarazona Jiménez</a></li>
        <li>Correo: <a href="mailto:ing.luisjimeneztj@gmail.com">ing.luisjimeneztj@gmail.com</a></li>
        <li>WhatsApp: <a href="https://wa.me/573046279171" target="_blank" rel="noopener noreferrer">+57 304 627 9171</a></li>
      </ul>
      <p class="seo-muted">© 2026 ${escHtml(hero.heroName)}</p>
    </section>
  </main>
  <!-- SEO-STATIC-END -->`;
}

function prerender() {
  const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const data = parseTemplateData(tpl);
  const jsonLd = buildJsonLd(data);
  const staticMain = buildStaticHtml(data);

  let html = fs.readFileSync(INDEX_PATH, 'utf8').replace(/\r\n/g, '\n');

  // 1. Actualizar meta descriptions
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${escHtml(META_DESC)}">`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${escHtml(META_DESC)}">`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*">/,
    `<meta name="twitter:description" content="${escHtml(META_DESC)}">`
  );

  // 2. Reemplazar bloque head de estilos/noscript/hreflang/jsonld entre <link rel="apple-touch-icon" ...> y </head>
  const headAnchor = '<link rel="apple-touch-icon" href="/apple-touch-icon.png">';
  const headEnd = '</head>';
  const headAnchorIdx = html.indexOf(headAnchor);
  const headEndIdx = html.indexOf(headEnd);
  if (headAnchorIdx === -1 || headEndIdx === -1) {
    throw new Error('No se encontraron los marcadores de <head> en index.html');
  }

  // Preservar los meta og/twitter que estan despues de apple-touch-icon y reemplazar solo desde <style> hasta </head>
  const styleStartIdx = html.indexOf('  <style>', headAnchorIdx);
  if (styleStartIdx === -1 || styleStartIdx > headEndIdx) {
    throw new Error('No se encontró <style> en <head> de index.html');
  }

  // Asegurar enlaces hreflang despues de canonical
  html = html.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
  html = html.replace(
    '<link rel="canonical" href="https://portafolioluis.vercel.app/">',
    `<link rel="canonical" href="${SITE_URL}/">\n  <link rel="alternate" hreflang="es" href="${SITE_URL}/">\n  <link rel="alternate" hreflang="en" href="${SITE_URL}/?lang=en">\n  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/">`
  );

  const newStyleStartIdx = html.indexOf('  <style>', html.indexOf(headAnchor));
  const newHeadEndIdx = html.indexOf(headEnd);

  const headTail = `  <script>document.documentElement.classList.add('tj-js');</script>
  <script type="application/ld+json">
${jsonLd}
  </script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #05070a; color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; }
    #__bundler_loading { position: fixed; bottom: 20px; right: 20px; font: 13px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; color: #666; background: #fff; padding: 8px 14px; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,0.12); z-index: 10000; }
    #__bundler_loading:empty { display: none; }
    #__bundler_thumbnail { position: fixed; inset: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #05070a; z-index: 9999; }
    #__bundler_thumbnail svg { width: 100%; height: 100%; object-fit: contain; }
    #__bundler_placeholder { color: #999; font-size: 14px; }
    html.tj-js body { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    html.tj-js #contenido-estatico { position: fixed; inset: 0; overflow: hidden; opacity: 0; pointer-events: none; z-index: 0; }
    #contenido-estatico { max-width: 1060px; margin: 0 auto; padding: 32px 24px 64px; }
    .seo-nav { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; padding-bottom: 20px; border-bottom: 1px solid #1e293b; margin-bottom: 40px; }
    .seo-brand { font-weight: 700; color: #f8fafc; text-decoration: none; }
    .seo-links { display: flex; flex-wrap: wrap; gap: 16px; }
    .seo-links a, #contenido-estatico a { color: #38bdf8; text-decoration: none; }
    #contenido-estatico a:hover { text-decoration: underline; }
    .seo-sec { margin-bottom: 52px; }
    .seo-sec h1 { font-size: 40px; line-height: 1.1; margin: 10px 0 16px; color: #f8fafc; }
    .seo-sec h2 { font-size: 28px; margin: 6px 0 24px; color: #f8fafc; }
    .seo-sec h3 { font-size: 20px; margin: 6px 0 10px; color: #f8fafc; }
    .seo-lead { font-size: 18px; color: #cbd5e1; max-width: 680px; margin-bottom: 18px; }
    .seo-badge { display: inline-block; padding: 4px 12px; border: 1px solid #334155; border-radius: 999px; font-size: 12px; color: #86efac; margin-bottom: 12px; }
    .seo-cyan { color: #38bdf8; font-size: 13px; letter-spacing: 0.06em; margin-bottom: 6px; }
    .seo-green { color: #34d399; font-size: 13px; letter-spacing: 0.06em; }
    .seo-muted { color: #94a3b8; font-size: 14px; margin-top: 8px; }
    .seo-accent { color: #34d399; font-size: 13px; margin-top: 10px; }
    .seo-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 18px; }
    .seo-chip { padding: 4px 10px; border: 1px solid #334155; border-radius: 6px; font-size: 12px; color: #cbd5e1; }
    .seo-actions { display: flex; flex-wrap: wrap; gap: 12px; margin: 18px 0 24px; }
    .seo-btn, .seo-btn-primary { display: inline-block; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; }
    .seo-btn-primary { background: #38bdf8; color: #05070a !important; }
    .seo-btn { border: 1px solid #334155; }
    .seo-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
    .seo-card { background: #0c1118; border: 1px solid #1e293b; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
    .seo-card p { margin-bottom: 8px; color: #cbd5e1; }
    .seo-card ul { margin: 8px 0 0 20px; color: #cbd5e1; }
    .seo-metrics { color: #38bdf8 !important; font-weight: 600; }
    #contenido-estatico ul { margin: 8px 0 0 20px; }
  </style>
  <noscript>
    <style>#__bundler_thumbnail, #__bundler_loading { display: none !important; }</style>
  </noscript>
`;

  html = html.slice(0, newStyleStartIdx) + headTail + html.slice(newHeadEndIdx);

  // 3. Limpiar div de carga y llamadas informativas setStatus('Unpacking...') / setStatus('Rendering...')
  html = html.replace(
    /<div id="__bundler_loading"[^>]*>[\s\S]*?<\/div>/,
    '<div id="__bundler_loading" aria-hidden="true"></div>'
  );
  html = html.replace(/\n\s*setStatus\('Unpacking ' \+ uuids\.length \+ ' assets\.\.\.'\);/, '');
  html = html.replace(/\n\s*setStatus\('Rendering\.\.\.'\);/, '');

  // 4. Insertar o reemplazar #contenido-estatico entre marcadores
  const staticBlockRe = /\s*<!-- SEO-STATIC-START -->[\s\S]*?<!-- SEO-STATIC-END -->/;
  if (staticBlockRe.test(html)) {
    html = html.replace(staticBlockRe, () => '\n' + staticMain);
  } else {
    html = html.replace(
      /(<div id="__bundler_loading"[^>]*><\/div>)/,
      `$1\n${staticMain}`
    );
  }

  fs.writeFileSync(INDEX_PATH, html, 'utf8');
  console.log(
    `Prerender SEO aplicado en index.html (${data.projBlocks.length} proyectos, ${data.stackCats.length} categorías de stack, ${data.education.certs.length} certificaciones)`
  );
}

prerender();
