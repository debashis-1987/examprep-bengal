/**
 * Static trust pages: about / contact / privacy / terms / faq.
 *
 * Rules for anything added here: every claim must be true of the live system today. No invented
 * student counts, no invented partnerships, no promise of accuracy we cannot keep. The accuracy
 * section describes the automated gate that actually runs (structural checks, a blind re-solve by a
 * different model family, a nightly sample audit) and says plainly that there is no human review.
 */

export const CONTACT_EMAIL = "hello@cloudgini.online";
export const UPDATED = "8 December 2026";

export type InfoSection = {
  heading: string;
  headingBn: string;
  body: string[];
  bodyBn: string[];
};

export type InfoPage = {
  title: string;
  titleBn: string;
  intro: string;
  introBn: string;
  sections: InfoSection[];
};

export const INFO_PAGES: Record<string, InfoPage> = {
  about: {
    title: "About ExamPrep Bengal",
    titleBn: "ExamPrep Bengal সম্পর্কে",
    intro:
      "A free practice platform for West Bengal staff selection and Railway recruitment exams: WBSSC Group C & D and RRB NTPC, Group D and ALP.",
    introBn:
      "পশ্চিমবঙ্গ স্টাফ সিলেকশন ও রেলওয়ে নিয়োগ পরীক্ষার জন্য একটি বিনামূল্যের প্র্যাকটিস প্ল্যাটফর্ম: WBSSC Group C ও D এবং RRB NTPC, Group D ও ALP।",
    sections: [
      {
        heading: "What is here",
        headingBn: "এখানে কী আছে",
        body: [
          "Full-length mock tests built to the official paper pattern, with server-side scoring, negative marking per exam and a timer the browser cannot bypass.",
          "Sectional and topic practice, a daily quiz, a weekly mock per exam, study notes and a daily current-affairs digest with a linked quiz.",
          "A syllabus page per exam, taken from the notification itself, with the official source link and a clear “not notified” wherever the document is silent.",
          "English and Bengali on every page, switchable at any time.",
        ],
        bodyBn: [
          "সরকারি প্রশ্নপত্রের প্যাটার্ন অনুযায়ী পূর্ণাঙ্গ মক টেস্ট — স্কোরিং সার্ভারে হয়, পরীক্ষা অনুযায়ী নেগেটিভ মার্কিং, আর ব্রাউজার এড়াতে পারে না এমন টাইমার।",
          "বিভাগভিত্তিক ও টপিকভিত্তিক প্র্যাকটিস, প্রতিদিনের কুইজ, প্রতি সপ্তাহে প্রতিটি পরীক্ষার মক, স্টাডি নোট এবং প্রতিদিনের কারেন্ট অ্যাফেয়ার্স ডাইজেস্ট ও তার কুইজ।",
          "প্রতিটি পরীক্ষার সিলেবাস পাতা — বিজ্ঞপ্তি থেকেই নেওয়া, সরকারি সূত্রের লিঙ্ক সহ, আর নথিতে যা নেই সেখানে স্পষ্ট ‘অজানা’।",
          "প্রতিটি পাতায় ইংরেজি ও বাংলা, যখন খুশি বদলানো যায়।",
        ],
      },
      {
        heading: "How the questions are made",
        headingBn: "প্রশ্নগুলো কীভাবে তৈরি হয়",
        body: [
          "Questions are written by language models and then put through a fixed gate: structure and option checks, a numeric check that the key matches the working, a duplicate check, and a blind re-solve by a different model family that never sees the key.",
          "A nightly audit re-solves a random sample of published questions with a third model and flags disagreements for review. Arithmetic is verified by recomputing the figures, not by asking a model.",
          "There is no human proof-reader on the team. That is a real limitation: the gate catches malformed, unsupported and duplicated items, but it cannot catch a fact that two models happen to get wrong in the same way. If you find one, report it from the result page and it is taken down.",
          "Current-affairs headlines are only published with a link to the official page they were copied from, and every number in a headline must appear in that page.",
        ],
        bodyBn: [
          "প্রশ্নগুলো ভাষা-মডেল লেখে, তারপর একটি নির্দিষ্ট গেট পার হতে হয়: গঠন ও অপশন যাচাই, উত্তরের সঙ্গে গণনার মিল, নকল প্রশ্ন আটকানো, এবং অন্য মডেল-পরিবারের একটি অন্ধ পুনঃসমাধান যা উত্তর দেখে না।",
          "প্রতিরাতে তৃতীয় একটি মডেল দিয়ে প্রকাশিত প্রশ্নের একটি এলোমেলো নমুনা আবার সমাধান করা হয়; অমিল থাকলে চিহ্নিত হয়। অঙ্কের উত্তর মডেলকে জিজ্ঞাসা করে নয়, সংখ্যা আবার হিসাব করে যাচাই করা হয়।",
          "আমাদের দলে কোনো মানুষ প্রুফ-রিডার নেই। এটি একটি সত্যিকার সীমাবদ্ধতা: গেট ত্রুটিপূর্ণ, অসমর্থিত বা নকল প্রশ্ন ধরতে পারে, কিন্তু দুটি মডেল একই ভুল তথ্য দিলে তা ধরতে পারে না। এমন কিছু পেলে রেজাল্ট পাতার রিপোর্ট বোতাম দিয়ে জানাও — প্রশ্নটি সরিয়ে দেওয়া হয়।",
          "কারেন্ট অ্যাফেয়ার্সের শিরোনাম কেবল তখনই প্রকাশিত হয় যখন যে সরকারি পাতাটি থেকে নেওয়া হয়েছে তার লিঙ্ক দেওয়া যায়, আর শিরোনামের প্রতিটি সংখ্যা সেই পাতােই থাকতে হয়।",
        ],
      },
      {
        heading: "Who runs it",
        headingBn: "কে চালায়",
        body: [
          "ExamPrep Bengal is run by Chakraborty Enterprise, West Bengal, as a free study resource. There is no company behind it other than the two people who write and maintain it.",
          "It is not affiliated with, endorsed by or connected to WBSSC, WBPSC, the Railway Recruitment Boards, the Government of India or the Government of West Bengal. Exam names and patterns are used for identification only.",
        ],
        bodyBn: [
          "ExamPrep Bengal চালায় চক্রবর্তী এন্টারপ্রাইজ, পশ্চিমবঙ্গ — একটি বিনামূল্যের পড়ার সংস্থান হিসেবে। যাঁরা এটি লেখেন ও রক্ষণাবেক্ষণ করেন, তাঁরা ছাড়া এর পিছনে কোনো প্রতিষ্ঠান নেই।",
          "এটি WBSSC, WBPSC, রেলওয়ে রিক্রুটমেন্ট বোর্ড, ভারত সরকার বা পশ্চিমবঙ্গ সরকারের সঙ্গে কোনোভাবে যুক্ত, অনুমোদিত বা সম্পর্কিত নয়। পরীক্ষার নাম ও প্যাটার্ন কেবল শনাক্তকরণের জন্য ব্যবহৃত।",
        ],
      },
      {
        heading: "Cost",
        headingBn: "খরচ",
        body: ["Everything on the site is free. There is no paid plan, no advertisement and no upsell."],
        bodyBn: ["সাইটের সবকিছু বিনামূল্যে। কোনো পেইড প্ল্যান, বিজ্ঞাপন বা আপসেল নেই।"],
      },
    ],
  },

  contact: {
    title: "Contact",
    titleBn: "যোগাযোগ",
    intro:
      "One person reads every mail. Write in English or Bengali; a reply usually takes up to two working days.",
    introBn:
      "প্রতিটি মেইল একজন মানুষ পড়েন। ইংরেজি বা বাংলায় লিখতে পারো; উত্তর সাধারণত দুই কর্মদিবসের মধ্যে আসে।",
    sections: [
      {
        heading: "Email",
        headingBn: "ইমেল",
        body: [
          `Write to ${CONTACT_EMAIL}. There is no phone support and no WhatsApp line.`,
          "For a wrong answer, include the question text or the URL of the result page, the exam and what you think the answer should be. That is all that is needed to act on it.",
          "For account problems, write from the address you signed up with. Password resets can also be done yourself from the login page.",
        ],
        bodyBn: [
          `${CONTACT_EMAIL} ঠিকানায় লিখো। ফোন সাপোর্ট বা হোয়াটসঅ্যাপ নেই।`,
          "ভুল উত্তরের জন্য প্রশ্নের লেখা বা রেজাল্ট পাতার URL, পরীক্ষার নাম এবং তোমার মতে সঠিক উত্তর পাঠাও। কার্যকর করতে এর বেশি কিছু লাগে না।",
          "অ্যাকাউন্টের সমস্যায় যে ঠিকানা দিয়ে সাইন-আপ করেছ, সেখান থেকেই লিখো। পাসওয়ার্ড রিসেট লগইন পাতা থেকেই করা যায়।",
        ],
      },
      {
        heading: "What not to send",
        headingBn: "যা পাঠাবে না",
        body: [
          "Never send a password, an OTP or a card number. Nobody here will ever ask for one.",
        ],
        bodyBn: ["কখনো পাসওয়ার্ড, OTP বা কার্ড নম্বর পাঠাবে না। এখান থেকে কেউ কখনো তা চাইবে না।"],
      },
    ],
  },

  privacy: {
    title: "Privacy",
    titleBn: "গোপনীয়তা",
    intro:
      "This page lists exactly what the site stores, why, and how to have it deleted. It describes the system as it is built — there is no analytics vendor and no advertising network.",
    introBn:
      "এই পাতায় ঠিক কী সংরক্ষণ করা হয়, কেন, আর কীভাবে মুছে ফেলা যায় তা লেখা আছে। সাইট যেমন তৈরি, ঠিক তেমনই বর্ণনা করা হয়েছে — কোনো অ্যানালিটিক্স সংস্থা বা বিজ্ঞাপন নেটওয়ার্ক নেই।",
    sections: [
      {
        heading: "What is stored",
        headingBn: "কী সংরক্ষণ করা হয়",
        body: [
          "Account: email address, a hash of your password (bcrypt — the password itself is never stored), whether the email is verified and when.",
          "Study data: your test attempts, the option you chose for each question, scores, bookmarks and daily streak. This is what the dashboard and result review show you.",
          "Logs: the web server keeps short-lived access logs (IP address, user agent, requested URL) to keep the site running and to stop abuse.",
          "Cookies: one session cookie to keep you signed in and one language cookie (ep_lang) to remember English or Bengali. No advertising or cross-site tracking cookies exist.",
        ],
        bodyBn: [
          "অ্যাকাউন্ট: ইমেল ঠিকানা, পাসওয়ার্ডের হ্যাশ (bcrypt — পাসওয়ার্ড কখনো জমা থাকে না), ইমেল যাচাই হয়েছে কি না এবং কখন।",
          "পড়াশোনার তথ্য: তোমার পরীক্ষার প্রচেষ্টা, প্রতিটি প্রশ্নে বেছে নেওয়া অপশন, স্কোর, বুকমার্ক ও দৈনিক স্ট্রিক। ড্যাশবোর্ড ও রেজাল্ট পাতা এগুলোই দেখায়।",
          "লগ: সাইট চালু রাখতে ও অপব্যবহার আটকাতে ওয়েব সার্ভার স্বল্পকালীন অ্যাক্সেস লগ রাখে (IP, ব্রাউজার পরিচয়, চাওয়া URL)।",
          "কুকি: লগইন মনে রাখার একটি সেশন কুকি এবং ইংরেজি/বাংলা মনে রাখার একটি ভাষা কুকি (ep_lang)। বিজ্ঞাপন বা ক্রস-সাইট ট্র্যাকিং কুকি নেই।",
        ],
      },
      {
        heading: "Who can see it",
        headingBn: "কে দেখতে পারে",
        body: [
          "Only the people who run the site, and only as far as needed to operate and debug it. Data is not sold, rented or shared with advertisers.",
          "No third-party analytics, heatmap or social tracking script is loaded on any page. Fonts are served from this site, not from Google.",
          "Email is sent through a transactional mail provider (Resend) which necessarily sees the recipient address and the message.",
        ],
        bodyBn: [
          "কেবল যাঁরা সাইট চালান, এবং যতটুকু চালানো ও সমস্যা সমাধানে দরকার ততটুকুই। তথ্য বিক্রি, ভাড়া বা বিজ্ঞাপনদাতার সঙ্গে ভাগ করা হয় না।",
          "কোনো পাতায় থার্ড-পার্টি অ্যানালিটিক্স, হিটম্যাপ বা সোশ্যাল ট্র্যাকিং স্ক্রিপ্ট নেই। ফন্ট এই সাইট থেকেই আসে, Google থেকে নয়।",
          "ইমেল পাঠানো হয় একটি ট্রানজ্যাকশনাল মেইল পরিষেবা (Resend) দিয়ে, যা স্বাভাবিকভাবেই প্রাপকের ঠিকানা ও বার্তা দেখে।",
        ],
      },
      {
        heading: "How long it stays",
        headingBn: "কতদিন থাকে",
        body: [
          "Account and study data stay while the account exists. Delete the account and the attempts, answers and bookmarks linked to it are deleted with it.",
          "Access logs are short-lived and rotated; they are not kept as a history of what you studied.",
        ],
        bodyBn: [
          "অ্যাকাউন্ট থাকা পর্যন্ত অ্যাকাউন্ট ও পড়াশোনার তথ্য থাকে। অ্যাকাউন্ট মুছলে তার সঙ্গে যুক্ত প্রচেষ্টা, উত্তর ও বুকমার্কও মুছে যায়।",
          "অ্যাক্সেস লগ স্বল্পকালীন ও ঘুরে ঘুরে মুছে যায়; কে কী পড়ল তার ইতিহাস হিসেবে রাখা হয় না।",
        ],
      },
      {
        heading: "Your choices",
        headingBn: "তোমার অধিকার",
        body: [
          `Write to ${CONTACT_EMAIL} to see, correct or delete your data, or to delete the account. Deletion requests are actioned from the same address the account uses.`,
          "The site is intended for adults preparing for recruitment exams. If a minor uses it, a parent or guardian should agree to this page.",
          "If this page changes, the date at the bottom changes with it.",
        ],
        bodyBn: [
          `তোমার তথ্য দেখা, সংশোধন বা মুছে ফেলা, অথবা অ্যাকাউন্ট মুছতে ${CONTACT_EMAIL} ঠিকানায় লিখো। অ্যাকাউন্টের ঠিকানা থেকেই মুছে ফেলার অনুরোধ কার্যকর হয়।`,
          "সাইটটি নিয়োগ পরীক্ষার প্রস্তুতি নেওয়া প্রাপ্তবয়স্কদের জন্য। কোনো নাবালক ব্যবহার করলে অভিভাবকের সম্মতি প্রয়োজন।",
          "এই পাতা বদলালে নিচের তারিখও বদলাবে।",
        ],
      },
    ],
  },

  terms: {
    title: "Terms of use",
    titleBn: "ব্যবহারের শর্ত",
    intro:
      "Plain terms for a free practice site. Use it for your own preparation; do not resell it or hammer it with scripts.",
    introBn:
      "একটি বিনামূল্যের প্র্যাকটিস সাইটের সহজ শর্ত। নিজের প্রস্তুতির জন্য ব্যবহার করো; বিক্রি করো না বা স্ক্রিপ্ট দিয়ে চাপ দিও না।",
    sections: [
      {
        heading: "Your account",
        headingBn: "তোমার অ্যাকাউন্ট",
        body: [
          "Keep your password to yourself. You are responsible for activity under your account.",
          "One account per person. Sharing an account defeats the progress tracking the site exists for.",
        ],
        bodyBn: [
          "পাসওয়ার্ড নিজের কাছে রাখো। তোমার অ্যাকাউন্টে যা হয় তার দায়িত্ব তোমার।",
          "প্রতি ব্যক্তি একটি অ্যাকাউন্ট। অ্যাকাউন্ট ভাগ করলে সাইটের অগ্রগতি-ট্র্যাকিং অর্থহীন হয়ে যায়।",
        ],
      },
      {
        heading: "What you may do with the content",
        headingBn: "কনটেন্ট নিয়ে কী করতে পারো",
        body: [
          "Use the questions, notes and explanations for your own study, print them for yourself, discuss them with friends.",
          "Do not republish the bank, resell access, or copy large parts of it into another site or app. The questions are original and the compilation belongs to the site.",
          "Do not scrape with automated tools, or attempt to load-test, bypass the timer or interfere with other users.",
        ],
        bodyBn: [
          "প্রশ্ন, নোট ও ব্যাখ্যা নিজের পড়ার জন্য ব্যবহার করো, নিজের জন্য প্রিন্ট করো, বন্ধুদের সঙ্গে আলোচনা করো।",
          "প্রশ্নভাণ্ডার পুনঃপ্রকাশ করো না, অ্যাক্সেস বিক্রি করো না, বা অন্য সাইট/অ্যাপে বড় অংশ কপি করো না। প্রশ্নগুলো মৌলিক এবং সংকলনটি সাইটের।",
          "স্বয়ংক্রিয় টুল দিয়ে স্ক্র্যাপ করো না, লোড-টেস্ট করো না, টাইমার এড়ানোর চেষ্টা করো না বা অন্য ব্যবহারকারীর ক্ষতি করো না।",
        ],
      },
      {
        heading: "Accuracy and outcomes",
        headingBn: "নির্ভুলতা ও ফলাফল",
        body: [
          "This is practice material. It is not an official notification, and nothing here guarantees a rank, a cut-off or a selection.",
          "Question counts, duration and marking on the syllabus pages come from the official document shown there; where the document is silent the page says so instead of guessing. If a board changes its pattern, the site may lag behind until it is updated.",
          "If you believe an answer is wrong, report it — the question is reviewed and taken down if the objection holds.",
        ],
        bodyBn: [
          "এটি প্র্যাকটিসের উপকরণ। এটি সরকারি বিজ্ঞপ্তি নয়, এবং এখানকার কিছুই র‍্যাঙ্ক, কাট-অফ বা নির্বাচনের নিশ্চয়তা দেয় না।",
          "সিলেবাস পাতার প্রশ্নসংখ্যা, সময় ও মার্কিং সেখানেই দেখানো সরকারি নথি থেকে নেওয়া; নথিতে যা নেই, পাতা তা অনুমান না করে ‘অজানা’ বলে। বোর্ড প্যাটার্ন বদলালে হালনাগাদ হওয়ার আগে সাইট পিছিয়ে থাকতে পারে।",
          "কোনো উত্তর ভুল মনে হলে রিপোর্ট করো — যাচাই করে আপত্তি ঠিক থাকলে প্রশ্নটি সরিয়ে দেওয়া হয়।",
        ],
      },
      {
        heading: "Availability and changes",
        headingBn: "উপলব্ধতা ও পরিবর্তন",
        body: [
          "The site is free and provided as it is, without a warranty of uninterrupted availability. It may be briefly down for maintenance or updates.",
          "These terms may change; the date at the bottom shows the current version. Continuing to use the site means accepting the version in force.",
          "Governed by the laws of India; disputes are subject to the courts of West Bengal.",
        ],
        bodyBn: [
          "সাইটটি বিনামূল্যে এবং যেমন আছে তেমনই দেওয়া, নিরবচ্ছিন্ন উপলব্ধতার কোনো নিশ্চয়তা নেই। রক্ষণাবেক্ষণ বা আপডেটের জন্য কিছুক্ষণ বন্ধ থাকতে পারে।",
          "এই শর্ত বদলাতে পারে; নিচের তারিখ বর্তমান সংস্করণ দেখায়। সাইট ব্যবহার চালিয়ে গেলে চলতি সংস্করণ মেনে নেওয়া হচ্ছে।",
          "ভারতের আইনে পরিচালিত; বিরোধ পশ্চিমবঙ্গের আদালতের অধীন।",
        ],
      },
    ],
  },

  faq: {
    title: "Frequently asked questions",
    titleBn: "সচরাচর জিজ্ঞাসা",
    intro: "Short answers to what candidates ask most.",
    introBn: "প্রার্থীরা সবচেয়ে বেশি যা জিজ্ঞাসা করেন, তার সংক্ষিপ্ত উত্তর।",
    sections: [
      {
        heading: "Is everything free?",
        headingBn: "সবকিছু কি বিনামূল্যে?",
        body: ["Yes. Mock tests, practice, notes, current affairs and the syllabus pages are free, and there is no paid plan."],
        bodyBn: ["হ্যাঁ। মক টেস্ট, প্র্যাকটিস, নোট, কারেন্ট অ্যাফেয়ার্স ও সিলেবাস পাতা বিনামূল্যে, কোনো পেইড প্ল্যান নেই।"],
      },
      {
        heading: "Which exams are covered?",
        headingBn: "কোন কোন পরীক্ষা আছে?",
        body: [
          "WBSSC Group C and Group D (Staff Selection), RRB NTPC, RRB Group D and RRB ALP. Other exams are not offered, even though their old pages may still exist in the database.",
        ],
        bodyBn: [
          "WBSSC Group C ও Group D (স্টাফ সিলেকশন), RRB NTPC, RRB Group D এবং RRB ALP। অন্য পরীক্ষা দেওয়া হয় না, যদিও পুরোনো কিছু পাতা ডেটাবেসে থেকে যেতে পারে।",
        ],
      },
      {
        heading: "Are the answer keys checked?",
        headingBn: "উত্তরপত্র কি যাচাই করা হয়?",
        body: [
          "Every question passes structural checks and a blind re-solve by a second model family; arithmetic is verified by recomputing the numbers. A nightly audit re-solves a random sample. There is no human proof-reader, so a rare wrong key can survive — report it from the result page and it gets fixed.",
        ],
        bodyBn: [
          "প্রতিটি প্রশ্ন গঠনগত যাচাই ও অন্য মডেল-পরিবারের অন্ধ পুনঃসমাধান পার হয়; অঙ্কের উত্তর সংখ্যা আবার হিসাব করে যাচাই করা হয়। প্রতি রাতে একটি এলোমেলো নমুনা আবার সমাধান হয়। মানুষ প্রুফ-রিডার নেই, তাই বিরল ভুল উত্তর থেকে যেতে পারে — রেজাল্ট পাতা থেকে জানাও, ঠিক করে দেওয়া হয়।",
        ],
      },
      {
        heading: "Is the syllabus official?",
        headingBn: "সিলেবাস কি সরকারি?",
        body: [
          "Yes. Each syllabus page is taken from the board's own notification or syllabus sheet, with the source link and document date on the page. Where the document does not state a figure — for example WBSSC's duration — the page says “not notified” rather than inventing one.",
        ],
        bodyBn: [
          "হ্যাঁ। প্রতিটি সিলেবাস পাতা বোর্ডের নিজের বিজ্ঞপ্তি বা সিলেবাস পত্র থেকে নেওয়া, পাতায় সূত্রের লিঙ্ক ও নথির তারিখ দেওয়া। নথিতে কোনো সংখ্যা না থাকলে — যেমন WBSSC-এর সময় — পাতা তা বানিয়ে না লিখে ‘অজানা’ বলে।",
        ],
      },
      {
        heading: "Can I use it in Bengali?",
        headingBn: "বাংলায় ব্যবহার করা যাবে?",
        body: ["Yes. Use the EN / বাং switch in the header, or inside a running test to change only the interface."],
        bodyBn: ["হ্যাঁ। হেডারের EN / বাং সুইচ ব্যবহার করো, অথবা চালু পরীক্ষার ভিতরে শুধু ইন্টারফেস বদলাতে পারো।"],
      },
      {
        heading: "Do I need an account?",
        headingBn: "অ্যাকাউন্ট লাগবে?",
        body: [
          "You need one to save attempts, see results and build a streak. Browsing exams, notes and current affairs works without signing in.",
        ],
        bodyBn: [
          "প্রচেষ্টা সংরক্ষণ, ফলাফল দেখা ও স্ট্রিক গড়তে অ্যাকাউন্ট লাগে। সাইন-ইন না করেও পরীক্ষা, নোট ও কারেন্ট অ্যাফেয়ার্স দেখা যায়।",
        ],
      },
      {
        heading: "How do I delete my account?",
        headingBn: "অ্যাকাউন্ট কীভাবে মুছব?",
        body: [`Mail ${CONTACT_EMAIL} from the address you signed up with and say you want the account deleted.`],
        bodyBn: [`যে ঠিকানা দিয়ে সাইন-আপ করেছ, সেখান থেকে ${CONTACT_EMAIL} এ লিখে অ্যাকাউন্ট মুছে ফেলার অনুরোধ করো।`],
      },
      {
        heading: "Is there a mobile app?",
        headingBn: "মোবাইল অ্যাপ আছে?",
        body: ["No app. The site works in a browser on a phone; tests, notes and current affairs are all usable there."],
        bodyBn: ["অ্যাপ নেই। ফোনের ব্রাউজারেই সাইট চলে; পরীক্ষা, নোট ও কারেন্ট অ্যাফেয়ার্স সবই ব্যবহার করা যায়।"],
      },
    ],
  },
};
