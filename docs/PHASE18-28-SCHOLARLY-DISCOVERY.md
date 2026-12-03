# Phase 18.28: offline scholarly discovery and evidence synthesis

This fixture ranks five already approved public portfolio references, not a
live scholarly index. Two reviewed topics have exact English, Bangla and
Banglish aliases. Matching uses verified title terms and deterministic term
frequency weights. It does not silently choose one record at a tied cutoff,
expand unsupported topics, or infer what a paper demonstrated.

Recommendations require a documented link from the article card to its
companion's exact DOI. The harness verifies the dengue paper/code pair and
the cafeteria article/versioned dataset pair. Comparison presents the
record type, status, DOI, version and citation separately for each. If the link,
source allowance, citation, or provenance changes, the suggestion is withheld.

No manuscript contents, external searches, scraping, hosted models, billing,
or changes to what site visitors see. This is not independent validation of a
study, publisher or index. To reproduce, run
`python3 scripts/phase18-28-scholarly-discovery.py --check`.
