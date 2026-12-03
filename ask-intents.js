(() => {
  'use strict';
  const prep = window.MRA_ASK_QUERY;
  if (!prep) return;
  const countSubjects = Object.freeze(['publications','datasets','reviews','conferences','certificates','presentations']);
  const formats = Object.freeze(['all','apa','ieee','bibtex','ris']);
  const topics = Object.freeze(['shap-studies','dengue-authors','first-author','annual-report','scholarly-service','collaboration']);
  const reasons = Object.freeze(['no-match','unsupported-action','private-request','ambiguous','invalid-command']);
  const counts = Object.freeze({
    publications: 'publications', publication: 'publications', metrics: 'publications', articles: 'publications', papers: 'publications',
    'published papers': 'publications', 'published articles': 'publications', 'journal articles': 'publications',
    dataset: 'datasets', datasets: 'datasets', 'public datasets': 'datasets',
    reviews: 'reviews', review: 'reviews', 'peer review': 'reviews', 'peer reviews': 'reviews', 'invited reviews': 'reviews',
    conference: 'conferences', conferences: 'conferences', 'conference contributions': 'conferences',
    presentations: 'presentations', 'conference presentations': 'presentations',
    certificates: 'certificates', 'verified certificates': 'certificates', training: 'certificates'
  });
  const task = fields => Object.freeze(fields);
  const guidance = reason => task({type:'guidance',reason});
  const count = subject => task({type:'count',subject});
  const citation = format => task({type:'citation',format});
  const topic = id => task({type:'topic',id});
  const lookup = (key, curated) => task({type:'lookup',key,curated});
  const valid = request => {
    if (!request || typeof request !== 'object') return false;
    const keys = Object.keys(request).sort().join(',');
    switch(request.type) {
      case 'guidance': return keys==='reason,type' && reasons.includes(request.reason);
      case 'count': return keys==='subject,type' && countSubjects.includes(request.subject);
      case 'citation': return keys==='format,type' && formats.includes(request.format);
      case 'topic': return keys==='id,type' && topics.includes(request.id);
      case 'entity': return window.MRA_ASK_ENTITIES?.valid(request) === true;
      case 'lookup': return keys==='curated,key,type' && typeof request.curated==='boolean' &&
        typeof request.key==='string' && request.key.length > 0 && prep.prepare(request.key).key===request.key;
      default: return false;
    }
  };

  function classify(input) {
    const raw = typeof input === 'string' ? input.slice(0,prep.maxInputUnits).trim() : '';
    const key = prep.prepare(raw).key;
    if (!key) return guidance(raw.startsWith('/') ? 'invalid-command' : 'no-match');

    // Plain text only. These are heuristics for better guidance, not an
    // authorization mechanism. No execution handler exists for any write.
    if (/\b(?:password|credentials|secret key|private (?:research|data(?:base)?|files?|records?|workspace)|confidential (?:files?|data|records?))\b/.test(key)) {
      return guidance('private-request');
    }
    const action = /\b(?:add|change|update|edit|delete|remove|overwrite|upload|submit|send|email|book|schedule|run|execute|sign in|log in|post|install|deploy|publish)\b/;
    if (raw.startsWith('/')) {
      const parsed = /^\/([a-z]+)(?:[ \t]+(.+))?$/i.exec(raw);
      if (!parsed) return guidance('invalid-command');
      const [,verb,value=''] = parsed;
      // Treat arguments to a command as data, never as a second command.
      if (/[\/;&|]/.test(value)) return guidance('invalid-command');
      const arg = prep.prepare(value).key;
      if (verb.toLowerCase()==='count' && countSubjects.includes(value.toLowerCase())) return count(arg);
      if (verb.toLowerCase()==='cite' && (!value || /^(?:apa|ieee|bibtex|ris)$/i.test(value))) return citation(arg || 'all');
      if (verb.toLowerCase()==='search' && arg && !action.test(arg)) return lookup(arg,false);
      return guidance('invalid-command');
    }
    if (/^(?:(?:please|can you|could you|would you|i want you to|ami) )*(?:(?:add|change|update|edit|delete|remove|overwrite|upload|submit|send|email|book|schedule|run|execute|sign in|log in|post|install|deploy|publish)\b|.*(?: delete | edit | update | upload | submit )(?:korte|koro|korbo)\b)/.test(key) ||
        /\b(?:and|then) (?:add|change|update|edit|delete|remove|upload|submit|send|email|run|execute|publish)\b/.test(key)) {
      return guidance('unsupported-action');
    }

    const entity = window.MRA_ASK_ENTITIES?.parse(raw);
    if (entity && valid(entity)) return entity;
    const simple = key.replace(/^(?:please )/, '').replace(/ please$/, '');
    if (/^which (?:studies|papers) used shap$/.test(simple)) return topic('shap-studies');
    if (/^who (?:collaborated|worked) on (?:the )?dengue(?: forecasting(?: paper)?)?$/.test(simple)) return topic('dengue-authors');
    if (/^(?:(?:show|list|find)(?: me)? |what are )?(?:razu s )?first author(?:ed)?(?: (?:papers|publications|articles))?$/.test(simple)) return topic('first-author');
    if (/^(?:(?:show|open)(?: me)? (?:the )?)?(?:annual report|academic report|year to date|2026 report)$/.test(simple)) return topic('annual-report');
    if (/^(?:scholarly service intelligence|peer review analytics|publisher distribution|review milestones|reviewing certificates)$/.test(simple)) return topic('scholarly-service');
    if (/^(?:collaboration network|collaboration matrix|co authorship|collaboration intelligence|collaborators)$/.test(simple)) return topic('collaboration');

    if (Object.hasOwn(counts,simple)) return count(counts[simple]);
    const asking = /^(?:how many|(?:what is )?(?:the )?(?:total|number|count) of|count)(?: (?:the|razu s))? (.+)$/.exec(simple);
    if (asking) {
      const subject = asking[1].replace(/ (?:does razu have|did razu complete|has razu completed|are there|are (?:there )?in the portfolio|in the portfolio|has razu published)$/, '');
      if (Object.hasOwn(counts,subject)) return count(counts[subject]);
      const subjects = subject.split(/ (?:and|or) /).map(s=>Object.hasOwn(counts,s) ? counts[s] : null).filter(Boolean);
      if (new Set(subjects).size>1) return guidance('ambiguous');
      // Don't silently answer a broader count than what was asked.
      return guidance('no-match');
    }
    if (/^(?:bibtex|ris format|citation export|cite publications|citation centre|citation center|(?:show|open)(?: me)? (?:the )?citation export(?: centre| center)?)$/.test(simple)) {
      return citation(simple==='bibtex' ? 'bibtex' : simple==='ris format' ? 'ris' : 'all');
    }
    return lookup(key,true);
  }

  window.MRA_ASK_INTENTS = Object.freeze({version:1,classify,valid});
})();
