'use strict';

// An observation states a complete version identifier, not an arbitrary substring.
// Release suffixes and ambiguous prose do not count as confirmation.
function reportedVersion(detail){
  if(typeof detail!=='string') return null;
  const candidates=[...detail.matchAll(/\bversion\s+([0-9]+(?:\.[0-9]+)*)(?=$|\s|[,;:!?\])]|\.(?![a-z0-9_-]))/gi)];
  return candidates.length===1?candidates[0][1]:null;
}
module.exports={reportedVersion};
