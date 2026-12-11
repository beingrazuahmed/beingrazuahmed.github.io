(() => {
  'use strict';
  const normalize = window.MRA_ASK_QUERY?.prepare;
  if (!normalize) return;

  // Match complete, normalized phrases. Do not translate arbitrary text or
  // guess meaning from a single word inside a longer request.
  const topics = [
    {"target":"find published articles","bn":["প্রকাশিত জার্নাল প্রবন্ধ দেখাও","প্রকাশিত গবেষণাপত্র খুঁজে দেখাও"],"roman":["published article gulo dekhao","published paper gulo khujo"]},
    {"target":"find datasets","bn":["উন্মুক্ত ডেটাসেট দেখাও","পাবলিক ডেটাসেট খুঁজে দেখাও"],"roman":["public dataset gulo dekhao","dataset gulo khujo"]},
    {"target":"find editorial manuscripts","bn":["সম্পাদকীয় প্রক্রিয়াধীন পাণ্ডুলিপি দেখাও","পর্যালোচনাধীন গবেষণাপত্র দেখাও"],"roman":["editorial manuscript gulo dekhao","under review paper gulo dekhao"]},
    {"target":"find accepted articles","bn":["গৃহীত প্রবন্ধ দেখাও","গৃহীত গবেষণাপত্র খুঁজে দেখাও"],"roman":["accepted article gulo dekhao","accepted paper gulo khujo"]},
    {"target":"find published articles on dengue","bn":["ডেঙ্গু বিষয়ে প্রকাশিত প্রবন্ধ দেখাও","ডেঙ্গু নিয়ে প্রকাশিত গবেষণাপত্র দেখাও"],"roman":["dengue niye published paper dekhao","dengue er published article gulo dekhao"]},
    {
      target: 'publications',
      bn: ['প্রকাশনা', 'বাংলায় প্রকাশনা দেখাও', 'রাজুর প্রকাশনা দেখাও', 'রাজুর প্রকাশনা কতটি', 'কতটি গবেষণাপত্র প্রকাশিত হয়েছে', 'প্রকাশনার তালিকা দেখাও'],
      roman: ['ami publication dekhte chai', 'razu r publication dekhao', 'razu er publications dekhao', 'razu er koyta paper publish hoise', 'razu er published paper koyta', 'koyta publication ache', 'publication talika dekhao'],
      answer: () => {
        const s = window.MRA_INTELLIGENCE?.snapshot();
        return s && `পোর্টফোলিওতে ${number(s.published)}টি প্রকাশিত জার্নাল প্রবন্ধ, ${number(s.datasets)}টি উন্মুক্ত ডেটাসেট, ${number(s.accepted)}টি গৃহীত বা প্রকাশের অপেক্ষায় থাকা প্রবন্ধ এবং সম্পাদকীয় প্রক্রিয়ায় থাকা ${number(s.editorial)}টি পাণ্ডুলিপি নথিভুক্ত আছে। এই হিসাব পোর্টফোলিও থেকে নেওয়া, বাইরের কোনো সূচি থেকে সরাসরি নয়।`;
      }
    },
    {
      target: 'how many peer reviews',
      bn: ['পিয়ার রিভিউ', 'কতটি পিয়ার রিভিউ করেছেন', 'রাজু কতটি পিয়ার রিভিউ করেছেন', 'রাজুর পিয়ার রিভিউ কতটি', 'কয়টা পিয়ার রিভিউ করেছেন', 'peer review কতটি'],
      roman: ['razu koyta peer review koreche', 'razu koyta peer review korsen', 'razu koto peer review korse', 'koto peer review korechen', 'koyta peer review', 'peer review koyta'],
      answer: () => {
        const s = window.MRA_INTELLIGENCE?.snapshot();
        return s && `পোর্টফোলিওতে ${number(s.journals)}টি জার্নালের জন্য সম্পন্ন ${number(s.reviews)}টি আমন্ত্রিত পিয়ার রিভিউ নথিভুক্ত আছে। এটি রিভিউয়ের সংখ্যা, স্বতন্ত্র পাণ্ডুলিপির সংখ্যা নয়।`;
      }
    },
    {
      target: 'research interest score',
      bn: ['রিসার্চ ইন্টারেস্ট স্কোর', 'রিসার্চ ইন্টারেস্ট স্কোর কত', 'গবেষণা আগ্রহের স্কোর কত', 'research interest score কত'],
      roman: ['research interest score koto', 'razu er research interest score koto', 'researchgate score koto'],
      answer: () => {
        const metric = window.MRA_V2?.impactMetrics?.find(row => row.label === 'Research Interest Score' && row.source === 'ResearchGate');
        return Number.isFinite(metric?.value) && `পোর্টফোলিওতে ResearchGate রিসার্চ ইন্টারেস্ট স্কোর ${number(metric.value)} হিসেবে নথিভুক্ত আছে। রেকর্ডের তারিখ ড্যাশবোর্ডে দেখুন। এটি লাইভ স্কোর নয়।`;
      }
    },
    {
      target: 'which studies used shap',
      bn: ['কোন গবেষণায় shap ব্যবহার হয়েছে', 'কোন গবেষণায় shap ব্যবহার করা হয়েছে', 'কোন গবেষণায় শ্যাপ ব্যবহার হয়েছে', 'shap কোথায় ব্যবহার হয়েছে'],
      roman: ['kon gobeshonay shap use hoise', 'kon research e shap use hoise', 'kon study te shap use korse', 'kon study te shap use hoyeche'],
      answer: () => 'রিসার্চ টুলকিটে SHAP-কে মডেলের ফলাফলে বিভিন্ন বৈশিষ্ট্যের অবদান বোঝার পদ্ধতি হিসেবে দেখানো হয়েছে। এই সহকারীর বর্তমান রেকর্ড দিয়ে কোন গবেষণায় SHAP ব্যবহার করা হয়েছে, তা নিশ্চিত করা যায় না।'
    },
    {
      target: 'who collaborated on dengue',
      bn: ['ডেঙ্গু গবেষণায় কারা কাজ করেছেন', 'ডেঙ্গু গবেষণায় সহলেখক কারা', 'ডেঙ্গু গবেষণার সহলেখক কারা', 'ডেঙ্গু পূর্বাভাস গবেষণায় কারা ছিলেন'],
      roman: ['dengue gobeshonay kara chilen', 'dengue research e kara kaj koreche', 'dengue paper er coauthor kara', 'dengue paper e kara chilo'],
      answer: ({authors}) => authors?.length &&
        `প্রকাশিত ডেঙ্গু পূর্বাভাস প্রবন্ধের লেখক: ${authors.join('; ')}। তালিকাটি ওই প্রবন্ধের জন্য, সব ডেঙ্গু গবেষণার জন্য নয়।`
    },
    {
      target: 'what machine learning coursework did razu take',
      bn: ['মেশিন লার্নিংয়ের কোর্স কী কী', 'মেশিন লার্নিং কোর্সগুলো দেখাও', 'মেশিন লার্নিংয়ের কোন কোর্স করেছেন', 'machine learning কোর্স দেখাও'],
      roman: ['machine learning course gulo dekhao', 'razu ki ki machine learning course koreche', 'machine learning er course ki ki', 'machine learning coursework dekhao'],
      answer: () => 'একাডেমিক কারিকুলামে মেশিন লার্নিং, ডেটা মাইনিং, কম্পিউটার ভিশনের জন্য ডিপ লার্নিং এবং সংশ্লিষ্ট কোর্সগুলোর তালিকা দেখুন।'
    },
    {
      target: 'conferences',
      bn: ['সম্মেলন', 'রাজুর সম্মেলনের তালিকা', 'কোন কোন সম্মেলনে অংশ নিয়েছেন', 'কতটি সম্মেলন উপস্থাপনা করেছেন'],
      roman: ['razu kon kon conference e geche', 'conference gula dekhao', 'conference list dekhao', 'conference presentation koyta'],
      answer: () => {
        const s = window.MRA_INTELLIGENCE?.snapshot();
        return s && `পোর্টফোলিওতে সম্মেলনে ${number(s.contributions+s.acceptedConferenceAbstracts)}টি অবদান নথিভুক্ত আছে (${number(s.contributions)}টি পূর্ববর্তী অবদান ও ${number(s.acceptedConferenceAbstracts)}টি গৃহীত মৌখিক সারসংক্ষেপ)। মো. রাজু আহমেদ নিজে ${number(s.presentations)}টি উপস্থাপনা দিয়েছেন। গৃহীত সারসংক্ষেপ উপস্থাপনার সংখ্যায় যোগ করা হয়নি।`;
      }
    },
    {
      target: 'bibtex',
      bn: ['bibtex কীভাবে পাব', 'বিবটেক্স কীভাবে পাব', 'সাইটেশন ডাউনলোড করব কীভাবে', 'সাইটেশন কীভাবে ডাউনলোড করব'],
      roman: ['bibtex kivabe pabo', 'bibtex kivabe nibo', 'citation download korbo kivabe', 'citation kivabe download korbo'],
      answer: () => 'প্রকাশিত প্রবন্ধ ও ডেটাসেটের জন্য APA, IEEE, BibTeX বা RIS সাইটেশন পেতে পাবলিক সাইটেশন পেজটি খুলুন।'
    }
  ];

  const formatter = new Intl.NumberFormat('bn-BD', {useGrouping:false, maximumFractionDigits:10});
  const number = n => formatter.format(n);
  const aliases = new Map();
  for (const {target, bn, roman, answer} of topics) {
    for (const [phrases, lang] of [[bn,'bn'],[roman,'en']]) for (const phrase of phrases) {
      const key = normalize(phrase).key;
      if (!key || aliases.has(key)) throw Error('Duplicate or empty Ask language alias: ' + phrase);
      aliases.set(key,Object.freeze({target,lang,localized:lang === 'bn' ? answer : null}));
    }
  }

  window.MRA_ASK_LANGUAGES = Object.freeze({
    version: 1,
    match: key => aliases.get(key),
    usesBanglaScript: key => /\p{Script=Bengali}/u.test(key)
  });
})();
