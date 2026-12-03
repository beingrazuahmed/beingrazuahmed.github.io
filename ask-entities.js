(() => {
  'use strict';
  const prep = window.MRA_ASK_QUERY;
  if (!prep) return;
  const key = value => prep.prepare(value).key;
  const array = value => Array.isArray(value) ? value : [];
  const clean = value => typeof value === 'string' ? value.trim() : '';
  const safeId = value => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value ?? '');

  // Keep lexical identifiers distinct from word tokens: DOI punctuation is
  // significant, and a cross-link to a dataset isn't an article identifier.
  function identifier(value) {
    const text = clean(value);
    const doi = /^(?:(?:doi\s*:?\s*)|https:\/\/doi\.org\/)?(10\.\d{4,9}\/[a-z0-9._;()\/:+-]+)$/i.exec(text);
    if (doi) return 'doi:'+doi[1].toLowerCase();
    const orcid = /^(?:(?:orcid\s*:?\s*)|https:\/\/orcid\.org\/)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])$/i.exec(text);
    if (orcid) return 'orcid:'+orcid[1].toUpperCase();
    const pmid = /^(?:pmid\s*:?\s*|https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/)(\d{5,12})\/?$/i.exec(text);
    if (pmid) return 'pmid:'+pmid[1];
    const pmc = /^(?:(?:pmcid\s*:?\s*)|https:\/\/pmc\.ncbi\.nlm\.nih\.gov\/articles\/)?(PMC\d{5,12})\/?$/i.exec(text);
    return pmc ? 'pmcid:'+pmc[1].toUpperCase() : '';
  }
  const aliases = Object.freeze({
    person: Object.freeze({'ziaul-haque':['Ziaul Haque','M. Ziaul Haque'],'feroz-ali':['Feroz Ali'],'shamim-reza':['Shamim Reza']}),
    journal: Object.freeze({'plos-one':['PLOS1'],'bspc':['BSPC'],'eaai':['EAAI'],'data-in-brief':['DIB']}),
    output: Object.freeze({'dengue-forecast':['dengue forecasting paper'],'dib':['cafeteria dataset article'],
      'pust-cafeteria-dataset':['cafeteria dataset v2','mendeley cafeteria dataset'],'ckd':['CKD stacking paper'],'fastica':['FastICA audio paper']})
  });
  const alias = (group,id) => Object.hasOwn(aliases[group],id) ? aliases[group][id] : [];
  const stripTitles = s => s.replace(/^(?:(?:professor|prof|doctor|dr|md|muhammad) )+/,'');
  const kinds = Object.freeze(['any','person','journal','article','dataset','identifier']);
  const modes = Object.freeze(['record','review-count']);
  const request = (field,mode,value) => Object.freeze({type:'entity',field,mode,value:clean(value)});
  const valid = item => !!item && Object.keys(item).sort().join(',')==='field,mode,type,value' &&
    item.type==='entity' && kinds.includes(item.field) && modes.includes(item.mode) &&
    (item.mode!=='review-count' || item.field==='journal') && typeof item.value==='string' &&
    item.value.length>0 && item.value.length<=prep.maxInputUnits && clean(item.value)===item.value;

  function parse(input) {
    const value = clean(input);
    const possibleId = value.replace(/^(?:find|look up|show)(?: me)?\s+/i,'').replace(/\?$/,'').trim();
    if (identifier(possibleId) || /^(?:doi\s*:|doi\s+10|10\.\d|pmid\s*[:\d]|pmcid\s*[:P]|orcid\s*[:\d]|PMC\d|https:\/\/(?:doi\.org|orcid\.org|pubmed\.ncbi\.nlm\.nih\.gov|pmc\.ncbi\.nlm\.nih\.gov)\/)/i.test(possibleId)) {
      return request('identifier','record',possibleId);
    }
    const text = key(value);
    let match = /^(?:how many|(?:what is the )?count of|total) (?:peer |invited )?reviews (?:for|in|at) (.+)$/.exec(text);
    if (match) return request('journal','review-count',match[1]);
    match = /^(?:who is|show (?:the )?profile (?:of|for)|find (?:the )?person) (.+)$/.exec(text);
    if (match) return request('person','record',match[1]);
    match = /^(?:show(?: me)?|find|look up|open) (?:the )?(journal|paper|article|dataset) (.+)$/.exec(text);
    if (match) return request(match[1]==='paper'?'article':match[1],'record',match[2]);
    return null;
  }

  function build(data) {
    const byName = new Map(), byIdentifier = new Map(), entities = new Map(), journals = new Map();
    function add(map,indexKey,row) {
      if (!indexKey) return;
      if (!map.has(indexKey)) map.set(indexKey,new Map());
      map.get(indexKey).set(row.id,row);
    }
    function register(row, names, ids=[]) {
      if (entities.has(row.id)) throw Error('Duplicate entity ID: '+row.id);
      Object.freeze(row);
      entities.set(row.id,row);
      for (const name of names) add(byName,key(name),row);
      for (const id of ids) add(byIdentifier,id,row);
    }
    const owner = data?.brand;
    if (owner?.name) register({id:'person:owner',kind:'person',title:owner.name,href:'profile.html'},
      [owner.name,stripTitles(key(owner.name)),'Razu'],
      array(data.profiles).filter(p=>p.label==='ORCID').map(p=>identifier(p.url)).filter(id=>id.startsWith('orcid:')));
    for (const person of array(data?.people)) {
      if (!safeId(person.id) || !person.name || !/^network-[a-z0-9-]+\.html$/.test(person.profilePage ?? '')) continue;
      register({id:'person:'+person.id,kind:'person',title:person.name,href:person.profilePage},
        [person.name,stripTitles(key(person.name)),...alias('person',person.id)]);
    }
    const published = array(data?.outputs).filter(record=>record.bucket==='published' && safeId(record.id));
    for (const record of published) {
      if (!record.title) continue;
      const kind = record.outputKind==='dataset' || record.type==='Dataset' ? 'dataset' : 'article';
      const row = {id:'output:'+record.id,kind,title:record.title,href:'publications.html#output-'+record.id,
        doi:clean(record.doi),venue:clean(record.venue),version:clean(record.version)};
      const ids = [identifier(row.doi)];
      // Only record-level PMID/PMCID links; never treat a cross-linked DOI as
      // another identifier of this publication.
      for (const link of array(record.links?.discovery)) {
        const id = identifier(link.url);
        if (kind==='article' && (id.startsWith('pmid:') || id.startsWith('pmcid:'))) ids.push(id);
      }
      register(row,[record.title,...alias('output',record.id)],ids);
      if (kind==='article' && row.venue) journals.set(key(row.venue),{title:row.venue});
    }
    for (const journal of array(data?.service)) {
      if (!safeId(journal.id) || !journal.journal) continue;
      journals.set(key(journal.journal),{id:journal.id,title:journal.journal,reviews:journal.reviews});
    }
    for (const [venue,journal] of journals) {
      const count = Number.isSafeInteger(journal.reviews) && journal.reviews>=0 ? journal.reviews : null;
      const row = {id:'journal:'+(journal.id || venue.replace(/ /g,'-')),kind:'journal',title:journal.title,
        href:journal.id?'experience.html#reviewer-'+journal.id:'publications.html',reviewCount:count};
      register(row,[journal.title,...alias('journal',journal.id)]);
    }
    return {byName,byIdentifier,entities};
  }

  function resolve(index,item) {
    if (!valid(item)) return {state:'unmatched',records:[]};
    const exactId = identifier(item.value);
    const bucket = exactId ? index.byIdentifier.get(exactId) :
      item.field==='identifier' ? null : index.byName.get(key(item.value));
    const records = [...(bucket?.values() || [])].filter(row=>item.field==='any' ||
      (item.field==='identifier' && exactId) || item.field===row.kind);
    return {state:records.length>1?'ambiguous':records.length===1?'resolved':'unmatched',records};
  }

  window.MRA_ASK_ENTITIES = Object.freeze({version:1,build,parse,request,valid,resolve});
})();
