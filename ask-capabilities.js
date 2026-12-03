(() => {
  'use strict';
  // Public inventory shared by Ask Razu, release checks, and later interfaces.
  // These declarations do not grant access or activate an adapter.
  const entries = [
    ['portfolio.public-keyword', 'active', 'public-portfolio', 'read'],
    ['portfolio.curated-topic', 'active', 'public-portfolio', 'read'],
    ['portfolio.scope-guidance', 'active', 'none', 'none'],
    ['portfolio.multilingual', 'active', 'public-portfolio', 'read'],
    ['portfolio.intent-routing', 'active', 'public-portfolio', 'read'],
    ['portfolio.entity-resolution', 'active', 'public-portfolio', 'read'],
    ['portfolio.query-reformulation', 'active', 'public-portfolio', 'read'],
    ['portfolio.semantic-retrieval', 'planned', 'none', 'none'],
    ['portfolio.model-generation', 'planned', 'none', 'none'],
    ['portfolio.private-workspace', 'disabled', 'none', 'none']
  ].map(([id, status, dataScope, access]) =>
    Object.freeze({id, status, dataScope, access, environment: status === 'active' ? 'browser' : 'none', network: false, persistence: false}));
  const byId = Object.freeze(Object.fromEntries(entries.map(entry => [entry.id, entry])));
  window.MRA_ASK_CAPABILITIES = Object.freeze({version: 1, entries: Object.freeze(entries), byId});
})();
