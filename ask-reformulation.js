(() => {
  'use strict';
  const prep = window.MRA_ASK_QUERY;
  if (!prep) return;

  // Approved equivalent phrasings only. No word substitution, fuzzy spelling,
  // captured entity names, or free-form prompts pass into a rewritten query.
  const rules = [
    ['review-tally','how many peer reviews',/^(?:(?:please |could you |can you )?tell me (?:the )?)?(?:(?:what is|what s) (?:the |razu s )?)?(?:completed )?peer reviews? (?:tally|total|count)$/],
    ['dataset-public-count','how many datasets',/^(?:how many publicly available datasets (?:are listed|are in the portfolio|does (?:razu|the portfolio) list)|public(?:ly available)? datasets? (?:total|count))$/],
    ['first-listed-author','show first author papers',/^(?:which (?:papers|articles|publications) list razu as (?:the )?first author|where is razu listed as (?:the )?first author)$/],
    ['citation-location','bibtex',/^(?:where (?:do i|can i) (?:get|find|download) (?:the )?bibtex(?: (?:citations|files))?(?: for (?:the )?portfolio)?|how (?:do i|can i) get (?:the )?bibtex(?: citations)?)$/],
    ['shap-study-evidence','which studies used shap',/^(?:which (?:portfolio )?(?:papers|studies) (?:report using|report use of|mention using) shap|which (?:papers|studies) used shap for explainability)$/],
    ['dengue-paper-authors','who collaborated on dengue',/^(?:(?:who are|where can i find) (?:the )?(?:authors|co authors) of (?:the )?(?:published )?dengue forecasting (?:paper|article)|who is listed as an author on (?:the )?dengue forecasting paper)$/],
    ['recorded-researchgate-score','research interest score',/^(?:what (?:is|s) (?:the )?(?:recorded|documented) researchgate (?:research interest )?score|researchgate interest score (?:snapshot|on record))$/],
    ['academic-course-list','what machine learning coursework did razu take',/^(?:which machine learning courses did razu take|what courses did razu take in machine learning)$/],
    ['bspc-review-count','how many peer reviews for bspc',/^(?:(?:what is|what s) (?:the )?peer review (?:tally|total|count) for bspc|bspc peer review (?:tally|total|count))$/],
    ['bangla-review-tally','রাজু কতটি পিয়ার রিভিউ করেছেন',/^(?:রাজুর পিয়ার রিভিউয়ের মোট সংখ্যা কত|রাজু মোট কতগুলো পিয়ার রিভিউ সম্পন্ন করেছেন)$/u],
    ['banglish-publications','ami publication dekhte chai',/^(?:razu er publication list ta dekhte chai|razu r publication gula dekhte chai)$/]
  ];

  function propose(input,route) {
    const eligible = route?.type==='lookup' && route.curated===true ||
      route?.type==='guidance' && route.reason==='no-match';
    if (!eligible || typeof input!=='string' || input.length>prep.maxInputUnits) return null;
    const raw = input.trim();
    // Protect literal searches, identifiers, URLs, numbered/qualified queries,
    // and compound or negated English requests even if a future rule is broad.
    if (!raw || /^[/'‘]/u.test(raw) || /["“”\/\\\p{N}]/u.test(raw)) return null;
    const key = prep.prepare(raw).key;
    if (/\b(?:not|no|without|except|excluding|only|before|after|since|versus|vs|and|or|doi|orcid|pmid|pmcid)\b/.test(key)) return null;
    const matches = rules.filter(([, ,pattern])=>pattern.test(key));
    if (matches.length!==1) return null;
    const [[id,candidate]]=matches;
    return candidate===key ? null : Object.freeze({id,candidate});
  }

  window.MRA_ASK_REFORMULATION = Object.freeze({version:1,propose});
})();
