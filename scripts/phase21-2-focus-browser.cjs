'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root='http://127.0.0.1:8765/';
const profileRoles = ['Statistician', 'Data Scientist', 'Researcher', 'Peer Reviewer', 'Mentor'];
async function checkProfileRecords(p) {
  const verified = await p.evaluate(() => {
    const data = window.MRA_V2;
    const text = selector => document.querySelector(selector)?.textContent.trim() || '';
    const linked = href => Array.from(document.querySelectorAll('main a[href]')).some(a => a.getAttribute('href') === href);
    const projects = Array.from(document.querySelectorAll('.ra-citations [data-record]'));
    const appointments = data.experience.find(item => item.id === 'dslr-lab-research-assistant').appointments;
    return {
      appointments: appointments.every(a => [a.title, a.startLabel, a.endLabel].every(v => text('[data-appointments]').includes(v))),
      archive: data.engagements.filter(a => a.evidenceHref).every(a => linked(a.evidenceHref)),
      leadership: data.leadership.every(item => linked(item.href) && (!item.secondaryHref || linked(item.secondaryHref))),
      languages: data.languageProfile.moi.documents.every(doc => linked(doc.href)),
      interests: data.personalInterests.every(hobby => text('#profile-interests').toLowerCase().includes(hobby.toLowerCase().replace('traveling','travelling'))),
      bylines: projects.length === 5 && projects.every(row => {
        const output = data.outputs.find(x => x.id === row.dataset.record);
        return output && output.bucket === 'published' && row.querySelector('b').textContent.toLowerCase() === output.role.toLowerCase() &&
          row.querySelector('cite').textContent === output.venue && row.textContent.includes(String(output.year));
      }),
      methods: document.querySelectorAll('.ra-methods dt').length === data.research.principles.length,
      workingStyle: document.querySelectorAll('.ra-strengths dt').length === data.strengths.length
    };
  });
  for (const [name, ok] of Object.entries(verified)) assert(ok, 'Profile record mismatch for ' + name);
}

async function checkPhotos(p) {
  const pictures = p.locator('.ra-profile a[data-photo]');
  const viewer = p.locator('dialog.ra-gallery');
  const count = await pictures.count();
  assert.equal(count, 4);
  // Compare resolved URLs, including the browser's actual decoded image.
  const originals = await pictures.evaluateAll(links => links.map(link => link.href));
  const photo = viewer.locator('img');
  const checkOriginal = async i => {
    const rendered = await photo.evaluate(async img => {
      await img.decode();
      return img.currentSrc;
    });
    assert.equal(rendered, originals[i]);
    assert.equal(await viewer.locator('.ra-original').evaluate(link => link.href), originals[i]);
  };
  await pictures.first().press('Enter');
  await viewer.waitFor({state: 'visible', timeout: 5000});
  for (let i = 0; i < count; i++) {
    if (i) await p.keyboard.press('ArrowRight');
    await checkOriginal(i);
    assert(await viewer.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Photo viewer overflow');
  }
  await viewer.getByRole('button', {name:'Next photograph'}).click();
  await checkOriginal(0);
  await p.keyboard.press('ArrowLeft');
  await checkOriginal(count - 1);
  await p.keyboard.press('Escape');
  assert(!await viewer.isVisible());
  assert(await pictures.first().evaluate(link => document.activeElement === link), 'Restore keyboard focus after closing');
}

async function checkProfile(browser) {
  const sizes = [[320, 640], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1440, 900]];
  for (const [width, height] of sizes) {
    const touch = width <= 1024;
    const context = await browser.newContext({
      viewport: {width, height}, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce'
    });
    await context.route('**/*', r => r.request().url().startsWith(root) ? r.continue() : r.abort());
    const p = await context.newPage();
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    p.on('response', r => {
      if (r.url().startsWith(root) && r.status() >= 400) errors.push(r.url());
    });
    await p.goto(root + 'profile.html');
    const heading = p.locator('main h1');
    assert.equal(await heading.innerText(), 'Md. Razu Ahmed');
    await p.locator('.ra-avatar img').evaluate(img => img.decode());
    await checkProfileRecords(p);
    const links = p.locator('.ra-nav-links a');
    assert(await links.evaluateAll(items => items.length > 0 && items.every(a => !!document.getElementById(a.hash.slice(1)))));
    const reviews = await p.evaluate(() => ({
      total: window.MRA_V2.service.reduce((n, j) => n + Number(j.reviews), 0),
      summary: Number(document.querySelector('[data-count="reviews"]').textContent.replaceAll(',', '')),
      chart: Array.from(document.querySelectorAll('.ra-reviews li strong')).reduce((n, el) => n + Number(el.textContent), 0)
    }));
    assert.equal(reviews.chart, reviews.total);
    assert.equal(reviews.summary, reviews.total);
    const service = p.locator('#profile-strengths');
    assert.equal(Number((await service.locator('[data-review-total]').innerText()).replaceAll(',', '')), reviews.total);
    const ledger = await service.evaluate(el => {
      const data = window.MRA_V2.service.filter(j => Number(j.reviews) > 0).sort((a,b)=>b.reviews-a.reviews);
      const rows = [...el.querySelectorAll('.ra-reviews li')];
      return {
        match: rows.length === data.length && rows.every((r,i)=>r.querySelector('.ra-service-journal-name').textContent===data[i].journal && Number(r.querySelector('strong').textContent.replaceAll(',',''))===Number(data[i].reviews)),
        certificates: rows.every((r,i)=>(r.querySelector('a')?.getAttribute('href')||'')===(data[i].evidenceHref||'')),
        publishers: [...new Set(data.map(j=>j.publisher))].every(pub=>el.querySelector('[data-review-publishers]').textContent.includes((pub==='Public Library of Science (PLOS)'?'PLOS':pub)+' · '+data.filter(j=>j.publisher===pub).reduce((n,j)=>n+Number(j.reviews),0))),
        fits: [...rows,...el.querySelectorAll('.ra-mentorship-path li')].every(r=>r.scrollWidth<=r.clientWidth+1)
      };
    });
    for (const [key, ok] of Object.entries(ledger)) assert(ok, 'Review and mentorship '+key+' at '+width);
    assert.deepEqual(await service.locator('.ra-mentor-stage').allTextContents(), ['Question','Design','Analyse','Communicate']);
    if (!touch) {
      // Exercise a classic scrollbar gutter even when headless Chrome hides scrollbars.
      const overhang = await p.locator('#mraResearchConstellation').evaluate(canvas => {
        const body = document.body;
        const previous = body.style.width;
        body.style.width = 'calc(100% - 15px)';
        const extra = canvas.getBoundingClientRect().right - body.getBoundingClientRect().right;
        body.style.width = previous;
        return extra;
      });
      assert(overhang <= 1, 'Profile canvas wider than the available layout by ' + overhang + 'px');
    }
    for (const [theme, mode, scale] of [['scientific','light',100], ['executive','dark',110],
                                       ['quantum','light',120], ['mono','dark',120]]) {
      await p.evaluate(([t,m,s]) => {
        localStorage.setItem('mra-theme', t);
        localStorage.setItem('mra-mode', m);
        localStorage.setItem('mra-text-scale', s);
      }, [theme, mode, scale]);
      await p.reload();
      const layout = await p.evaluate(() => {
        const html = document.documentElement;
        const portrait = document.querySelector('.ra-avatar').getBoundingClientRect();
        const title = document.querySelector('main h1').getBoundingClientRect();
        const identity = document.querySelector('.ra-roles').getBoundingClientRect();
        const items = Array.from(document.querySelectorAll('.ra-roles li'));
        return {
          overflow: html.scrollWidth - html.clientWidth,
          mode: html.dataset.mode, theme: html.dataset.theme, scale: html.dataset.textScale,
          roles: items.map(item => item.innerText.trim()),
          readable: items.every(item => {
            const r = item.getBoundingClientRect();
            return r.height > 0 && r.width > 0 && r.left >= identity.left - 1 &&
              r.right <= identity.right + 1 && r.top >= title.bottom - 1;
          }),
          overlap: title.bottom > portrait.top && title.top < portrait.bottom &&
            title.right > portrait.left && title.left < portrait.right
        };
      });
      const label = width + 'px ' + theme + ' ' + mode + ' ' + scale + '%';
      assert.equal(layout.mode, mode, label);
      assert.equal(layout.theme, theme, label);
      assert.equal(layout.scale, String(scale), label);
      assert.deepEqual(layout.roles, profileRoles, label);
      assert(layout.readable, label + ' professional roles clipped or overlapping the name');
      assert(layout.overflow <= 1, label + ' overflow ' + layout.overflow);
      assert(!layout.overlap, label + ' portrait overlaps the name');
    }
    const practice = p.locator('#profile-practice');
    assert.deepEqual(await practice.locator('.ra-practice-name').allTextContents(), ['Rigorous validation','Interpretability','Decision relevance']);
    assert.equal(await practice.locator('.ra-practice-art[aria-hidden="true"][focusable="false"]').count(),3);
    assert.equal(await practice.locator('.ra-practice-evidence').count(),3);
    assert(await practice.evaluate(el => [...el.querySelectorAll('.ra-practice-principle')].every(row => {
      const bounds=el.getBoundingClientRect(), r=row.getBoundingClientRect(), art=row.querySelector('svg').getBoundingClientRect(), text=row.querySelector('dd').getBoundingClientRect();
      return r.left>=bounds.left-1&&r.right<=bounds.right+1&&art.width>20&&text.width>0&&text.right<=bounds.right+1;
    })), 'Research practice overflow at '+width);
    for (const disclosure of await practice.locator('details').all()) {
      const summary=disclosure.locator('summary');
      await summary.press('Enter');
      assert(await disclosure.evaluate(el=>el.open), 'Research practice disclosure must open with keyboard');
      await summary.press('Enter');
      assert(!await disclosure.evaluate(el=>el.open));
    }
    assert.equal(await practice.locator('.ra-resources a').count(),8);
    assert.equal(await practice.locator('.ra-strengths dt').count(),6);
    const education = p.locator('#profile-communication');
    const academic = await education.evaluate(el => {
      const data = window.MRA_V2;
      const degrees = [...el.querySelectorAll('.ra-degree-list li')];
      const languages = [...el.querySelectorAll('.ra-language-ledger > div')];
      return {
        degrees: degrees.length===2 && degrees.every((r,i)=>r.querySelector('.ra-degree-title').textContent===data.education[i].degree&&r.querySelector('.ra-degree-date').textContent===data.education[i].year),
        language: languages.length===data.languages.length&&languages.every(r=>data.languages.some(l=>l.id===r.dataset.language&&r.querySelector('dd').textContent===l.level)),
        documents: data.languageProfile.moi.documents.every(d=>[...el.querySelectorAll('.ra-moi-documents a')].some(a=>a.getAttribute('href')===d.href)),
        fits: [...degrees,...languages].every(r=>r.scrollWidth<=r.clientWidth+1)
      };
    });
    for (const [key,ok] of Object.entries(academic)) assert(ok,'Education and languages '+key+' at '+width);
    const moi=education.locator('.ra-education-evidence');
    await moi.locator('summary').press('Enter');
    assert(await moi.evaluate(el=>el.open));
    assert.equal(await moi.locator('.ra-moi-documents a:visible').count(),2);
    await moi.locator('summary').press('Enter');
    assert(!await moi.evaluate(el=>el.open));
    const collaboration = p.locator('#profile-contact');
    assert.deepEqual(await collaboration.locator('.ra-collab-topic-name').allTextContents(), ['Statistical learning','Public health','Medical imaging','Language & vision']);
    assert.equal(await collaboration.locator('.ra-collab-topics svg[aria-hidden="true"][focusable="false"]').count(),4);
    assert.equal(await collaboration.locator('a.ra-primary').count(),1);
    assert.equal(await collaboration.locator('a.ra-primary').getAttribute('href'),'contact.html');
    assert(await collaboration.evaluate(el => [...el.querySelectorAll('.ra-collab-topics li,.ra-collab-invitation')].every(r=>r.scrollWidth<=r.clientWidth+1)), 'Collaboration layout at '+width);
    assert.deepEqual(await collaboration.locator('.ra-collab-links a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['research.html','network.html','cv.html#academic-application-centre']);
    const datasetFigure = p.locator('.ra-dataset-figure img');
    await datasetFigure.scrollIntoViewIfNeeded();
    await datasetFigure.evaluate(async img=>{img.loading='eager';await img.decode();});
    assert.equal(await datasetFigure.evaluate(img=>img.naturalWidth),1599);
    assert.deepEqual(await p.locator('.ra-dataset-facts dd').allTextContents(),['720','16','Boxes + polygons']);
    assert.deepEqual(await p.locator('.ra-forecast-comparison dd').allTextContents(),['12.10%','18.67%']);
    assert.equal(await p.locator('.ra-method-flow').count(),2);
    assert.equal(await p.locator('.ra-moi-path li').count(),4);
    assert.equal(await p.locator('.ra-language-use-grid li').count(),6);
    const ris = await p.evaluate(()=>window.MRA_V2.impactMetrics.find(x=>x.label==='Research Interest Score'&&x.source==='ResearchGate'));
    assert.equal(Number(await p.locator('[data-ris-value]').innerText()),Number(ris.value));
    assert((await p.locator('[data-ris-source]').innerText()).includes(ris.date));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    const expertise = await p.evaluate(()=>({methods:[...document.querySelectorAll('[data-expertise-methods] li')].map(x=>x.textContent),applications:[...document.querySelectorAll('[data-expertise-applications] li')].map(x=>x.textContent),expected:window.MRA_V2.research}));
    assert.deepEqual(expertise.methods,expertise.expected.methods);
    assert.deepEqual(expertise.applications,expertise.expected.applications);
    const map=p.locator('.ra-expertise-map');
    await map.locator('summary').press('Enter');
    assert(await map.evaluate(el=>el.open));
    assert(await map.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await map.locator('summary').press('Enter');
    assert.equal(await p.locator('.ra-career-track [class="ra-career-current"]').count(),1);
    assert.equal(await p.locator('#leadership-innovation .ra-leader-role svg').count(),4);
    assert.equal(await p.locator('#leadership-innovation .ra-leader-evidence').count(),4);
    if ([320, 768, 1440].includes(width)) await checkPhotos(p);
    await p.locator('a[data-research-focus-entry]').press('Enter');
    await p.waitForURL(root + 'profile.html#profile-research-specializations');
    await p.locator('a[data-research-focus-entry][aria-current="location"]').waitFor({timeout: 5000});
    await p.locator('.ra-indexing summary').press('Enter');
    assert(await p.locator('#publication-intelligence .pi-kpis').isVisible());
    await p.locator('.ra-story img').evaluate(img => img.decode());
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.locator('.ra-appointments summary').press('Enter');
    assert(await p.locator('[data-appointments]').isVisible());
    const community = p.locator('#profile-engagement');
    const affiliations = await community.evaluate(el => {
      const records = window.MRA_V2.engagement;
      const expected = role => records.filter(x=>x.startsWith(role+' · ')).map(x=>x.split(' · ').slice(1).join(' · '));
      const actual = selector => [...el.querySelectorAll(selector+' li')].map(x=>x.textContent.trim());
      return {members:JSON.stringify(actual('[data-memberships]'))===JSON.stringify(expected('Member')),partners:JSON.stringify(actual('[data-partners]'))===JSON.stringify(expected('Affiliate Partner')),fits:[...el.querySelectorAll('.ra-community-group')].every(x=>x.scrollWidth<=x.clientWidth+1),open:el.querySelector('details').open};
    });
    for (const [key,ok] of Object.entries(affiliations)) assert(ok, 'Community '+key+' at '+width);
    const membershipDisclosure = community.locator('details').first();
    await membershipDisclosure.locator('summary').press('Enter');
    assert(!await membershipDisclosure.evaluate(el=>el.open));
    await membershipDisclosure.locator('summary').press('Enter');
    assert(await membershipDisclosure.evaluate(el=>el.open));
    await p.locator('#profile-engagement details').last().locator('summary').press('Enter');
    assert(await community.locator('details').last().evaluate(el=>el.open));
    assert.equal(await community.locator('.ra-community-archive img').count(),7);
    assert(await community.locator('.ra-community-archive li').evaluateAll(rows=>rows.every(r=>r.scrollWidth<=r.clientWidth+1)));
    for (const thumbnail of await p.locator('.ra-archive img').all()) {
      await thumbnail.scrollIntoViewIfNeeded();
      await thumbnail.evaluate(img => img.decode());
    }
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    assert.deepEqual(errors, [], 'Profile at ' + width);
    console.log('Profile passed at ' + width + 'px including 4 themes, scaled text, chart totals, profile records, archive and keyboard navigation.');
    await context.close();
  }
}

(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,javaScriptEnabled] of [[320,false],[390,true],[768,true],[1440,false],[1440,true]]){
   const context=await browser.newContext({viewport:{width,height:880},javaScriptEnabled,reducedMotion:'reduce'});
   const outside=[];
   await context.route('**/*',r=>{
    if(r.request().url().startsWith(root))return r.continue();
    // Existing entry and evidence pages have external icons/fonts. Block them
    // too, but the no-third-party gate is for the new focus page.
    if(r.request().frame().url()===root+'research-focus.html')outside.push(r.request().url());
    return r.abort();
   });
   for(const source of ['research.html','profile.html']){
    const p=await context.newPage();
    assert((await p.goto(root+source)).ok());
    const entry=p.locator('main').getByRole('link',{name:'Research specializations',exact:true});
    await entry.waitFor();
    if(javaScriptEnabled)assert.equal(await entry.getAttribute('data-research-focus-entry'),'');
    assert.equal(await entry.count(),1,source);
    await entry.press('Enter');
    const inProfile=source==='profile.html';
    await p.waitForURL(root+(inProfile?'profile.html#profile-research-specializations':'research-focus.html'));
    const focus=inProfile?p.locator('#profile-research-specializations'):p.locator('main');
    const h=focus.getByRole('heading',{name:inProfile?'Research Specializations':'Applied statistics and interpretable machine learning',exact:true});
    assert(await h.isVisible());
    assert.equal(await p.locator('main h1').count(),1);
    assert.equal(await focus.locator('.focus-area').count(),3);
    const proof=focus.locator('.focus-area a[href^="publications.html#output-"]');
    assert.equal(await proof.count(),5);
    assert.equal(await focus.getByRole('link',{name:'ORCID iD',exact:true}).getAttribute('href'),'https://orcid.org/0009-0001-8646-1881');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow at ${width}`);
    if(inProfile){
     assert(await focus.isVisible());
     await p.waitForFunction(()=>{const r=document.getElementById('profile-research-specializations').getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;});
     if(javaScriptEnabled){
      for(const mode of ['light','dark']){
       await p.evaluate(mode=>localStorage.setItem('mra-mode',mode),mode);
       await p.reload();await p.locator('#profile-research-specializations .focus-area').first().waitFor();
       assert.equal(await p.locator('html').getAttribute('data-mode'),mode);
       assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
       await p.goto(root+'research-focus.html');
       await p.waitForFunction(mode=>document.documentElement.dataset.focusMode===mode,mode);
       assert(await p.locator('.focus-area').first().isVisible());
       await p.goto(root+'profile.html#profile-research-specializations');
       await p.locator('#profile-research-specializations .focus-area').first().waitFor();
      }
     }
    }
    if(source==='research.html'){
     const dests=await proof.evaluateAll(xs=>xs.map(x=>x.getAttribute('href')));
     for(const dest of dests){
      const url=new URL(dest,root);
      const before=new URL(p.url());
      const response=await p.goto(url.href);
      // Chromium returns no response for same-document fragment changes.
      if(response)assert(response.ok(),dest);
      else assert.equal(before.pathname,url.pathname,dest);
      assert.equal(p.url(),url.href);
      assert(await p.locator(url.hash).isVisible(),dest);
     }
    }
    await p.close();
   }
   assert.deepEqual(outside,[]);
   await context.close();
   console.log(`Phase 21.2: ${width}px JS=${javaScriptEnabled}; both public entry routes and all five evidence targets passed.`);
  }
  await checkProfile(browser);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
