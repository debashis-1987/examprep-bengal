import { DEFAULT_LANG, type Lang } from "./i18n";

/**
 * Interface dictionary (chrome + main pages).
 *
 * `UI_STRINGS` is a single exhaustive map: every key MUST carry both an English
 * and a Bengali value, enforced by `satisfies Record<string, { en: string; bn: string }>`.
 * Adding a key without a Bengali string is a type error, and `t()` only accepts
 * keys that exist in the map, so a typo is a compile error too.
 *
 * Placeholders use `{name}` and are filled by `tf()`.
 *
 * Fallback policy: the dictionary is typed as complete, so a missing Bengali
 * string should be impossible. If one were ever absent at runtime (e.g. data
 * loaded from an older build), the UI falls back to English silently rather
 * than showing a raw key or an empty label.
 */
export const UI_STRINGS = {
  // ---------------------------------------------------------------- header
  "nav.today": { en: "Today", bn: "আজ" },
  "nav.currentAffairs": { en: "Current affairs", bn: "সমসাময়িক" },
  "nav.mocks": { en: "Weekly mocks", bn: "মক টেস্ট" },
  "nav.exams": { en: "Exams", bn: "পরীক্ষা" },
  "nav.notes": { en: "Study Notes", bn: "নোটস" },
  "nav.dashboard": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "nav.todayQuiz": { en: "Today's quiz", bn: "আজকের কুইজ" },
  "nav.admin": { en: "Admin", bn: "অ্যাডমিন" },
  "nav.login": { en: "Log in", bn: "লগ ইন" },
  "nav.logout": { en: "Log out", bn: "লগ আউট" },
  "nav.getStarted": { en: "Get started", bn: "শুরু করুন" },
  "nav.createAccount": { en: "Create account", bn: "অ্যাকাউন্ট খুলুন" },
  "nav.primary": { en: "Primary", bn: "প্রধান মেনু" },
  "nav.openMenu": { en: "Toggle menu", bn: "মেনু খুলুন বা বন্ধ করুন" },
  "lang.label": { en: "Language", bn: "ভাষা" },
  "lang.english": { en: "English", bn: "ইংরেজি" },
  "lang.bengali": { en: "Bengali", bn: "বাংলা" },

  // ---------------------------------------------------------------- footer
  "footer.tagline": {
    en: "Practice smarter for WBSSC and Railway recruitment exams.",
    bn: "WBSSC ও রেলওয়ে নিয়োগ পরীক্ষার জন্য আরও স্মার্ট প্রস্তুতি।",
  },
  "footer.prepare": { en: "Prepare", bn: "প্রস্তুতি" },
  "footer.todaysQuiz": { en: "Today’s quiz", bn: "আজকের কুইজ" },
  "footer.weeklyMocks": { en: "Weekly mocks", bn: "সাপ্তাহিক মক টেস্ট" },
  "footer.currentAffairs": { en: "Current affairs", bn: "সমসাময়িক বিষয়াবলি" },
  "footer.allExams": { en: "All exams", bn: "সব পরীক্ষা" },
  "footer.studyNotes": { en: "Study notes", bn: "স্টাডি নোটস" },
  "footer.myDashboard": { en: "My dashboard", bn: "আমার ড্যাশবোর্ড" },
  "footer.examTracks": { en: "Exam tracks", bn: "পরীক্ষার ট্র্যাক" },
  "footer.wbcsPrelims": { en: "WBCS Prelims", bn: "WBCS প্রিলিমিন্স" },
  "footer.wbsscGroupCD": { en: "WBSSC Group C & D", bn: "WBSSC গ্রুপ C ও D" },
  "footer.ibpsPoClerk": { en: "IBPS PO / Clerk", bn: "IBPS PO / Clerk" },
  "footer.account": { en: "Account", bn: "অ্যাকাউন্ট" },
  "footer.bookmarked": { en: "Bookmarked questions", bn: "বুকমার্ক করা প্রশ্ন" },
  "footer.createAccount": { en: "Create account", bn: "অ্যাকাউন্ট খুলুন" },
  "footer.copyright": {
    en: "© {year} ExamPrep Bengal. A practice platform for aspirants.",
    bn: "© {year} ExamPrep Bengal. প্রতিযোগী পরীক্ষার্থীদের জন্য একটি প্রস্তুতি প্ল্যাটফর্ম।",
  },
  "footer.disclaimer": {
    en: "Not affiliated with WBSSC or the Railway Recruitment Board.",
    bn: "WBSSC বা রেলওয়ে রিক্রুটমেন্ট বোর্ডের সঙ্গে কোনোভাবে যুক্ত নয়।",
  },

  // ------------------------------------------------------------------ home
  "home.badge": { en: "Built for West Bengal aspirants", bn: "পশ্চিমবঙ্গের পরীক্ষার্থীদের জন্য তৈরি" },
  "home.heroPre": { en: "Prepare for", bn: "প্রস্তুতি নিন" },
  "home.heroHighlight": { en: "WBSSC & Railway", bn: "WBSSC ও রেলওয়ে" },
  "home.heroPost": {
    en: "exams with real mock tests.",
    bn: "পরীক্ষার জন্য — আসল মক টেস্টের সঙ্গে।",
  },
  "home.sampleLabel": { en: "Sample", bn: "নমুনা" },
  "home.heroSub": {
    en: "Time-bound full-length mocks, sectional practice, detailed solutions and concise study notes — all mapped to the actual exam pattern with negative marking.",
    bn: "নির্দিষ্ট সময়সীমার পূর্ণাঙ্গ মক টেস্ট, সেকশনভিত্তিক প্র্যাকটিস, বিস্তারিত সমাধান ও সংক্ষিপ্ত স্টাডি নোটস — সবই নেগেটিভ মার্কিং-সহ আসল পরীক্ষার প্যাটার্ন অনুযায়ী সাজানো।",
  },
  "home.ctaDashboard": { en: "Go to dashboard", bn: "ড্যাশবোর্ডে যান" },
  "home.ctaStartFree": { en: "Start practising free", bn: "বিনামূল্যে প্র্যাকটিস শুরু করুন" },
  "home.ctaBrowseExams": { en: "Browse exams", bn: "পরীক্ষাগুলি দেখুন" },
  "stat.questions": { en: "Questions", bn: "প্রশ্ন" },
  "stat.mockTests": { en: "Mock tests", bn: "মক টেস্ট" },
  "stat.studyNotes": { en: "Study notes", bn: "স্টাডি নোটস" },
  "exam.questionsShort": { en: "{count} questions", bn: "{count}টি প্রশ্ন" },
  "exam.mocksShort": { en: "{count} mocks", bn: "{count}টি মক" },
  "exam.mocksShortOne": { en: "1 mock", bn: "১টি মক" },
  "exam.notesShort": { en: "{count} notes", bn: "{count}টি নোট" },
  "home.tracksEyebrow": { en: "Exam tracks", bn: "পরীক্ষার ট্র্যাক" },
  "home.tracksTitle": { en: "Pick your examination", bn: "আপনার পরীক্ষা বেছে নিন" },
  "home.tracksDescription": {
    en: "Each track carries its own subjects, question bank, mocks and revision notes.",
    bn: "প্রতিটি ট্র্যাকে রয়েছে নিজস্ব বিষয়, প্রশ্নব্যাংক, মক টেস্ট ও রিভিশন নোটস।",
  },
  "home.viewAll": { en: "View all", bn: "সব দেখুন" },
  "home.whyEyebrow": { en: "Why exam aspirants use it", bn: "কেন পরীক্ষার্থীরা এটি ব্যবহার করেন" },
  "home.whyTitle": { en: "Practice that mirrors the real paper", bn: "আসল প্রশ্নপত্রের মতোই প্র্যাকটিস" },
  "home.whyDescription": {
    en: "Exam-accurate timing, negative marking and instant analytics so you know exactly where you stand.",
    bn: "পরীক্ষার মতোই সময়, নেগেটিভ মার্কিং আর সঙ্গে সঙ্গে বিশ্লেষণ — কোথায় দাঁড়িয়ে আছেন তা স্পষ্ট বোঝা যায়।",
  },
  "home.feature1Title": { en: "Real exam pattern", bn: "আসল পরীক্ষার প্যাটার্ন" },
  "home.feature1Body": {
    en: "Negative marking, sectional timing and a question palette just like the actual CBT interface.",
    bn: "নেগেটিভ মার্কিং, সেকশনভিত্তিক সময় এবং আসল CBT ইন্টারফেসের মতো প্রশ্ন প্যালেট।",
  },
  "home.feature2Title": { en: "Instant analytics", bn: "তৎক্ষণাৎ বিশ্লেষণ" },
  "home.feature2Body": {
    en: "Accuracy, attempt rate and per-exam history after every submission.",
    bn: "প্রতিটি জমা দেওয়ার পর নির্ভুলতা, অ্যাটেম্পট রেট ও পরীক্ষাভিত্তিক ইতিহাস।",
  },
  "home.feature3Title": { en: "Detailed solutions", bn: "বিস্তারিত সমাধান" },
  "home.feature3Body": {
    en: "Every question ships with the correct answer and a clear explanation.",
    bn: "প্রতিটি প্রশ্নের সঙ্গে থাকে সঠিক উত্তর ও স্পষ্ট ব্যাখ্যা।",
  },
  "home.feature4Title": { en: "Curated notes", bn: "বাছাই করা নোটস" },
  "home.feature4Body": {
    en: "Short, revision-ready notes for polity, arithmetic, general awareness and more.",
    bn: "পলিটি, অঙ্ক, সাধারণ জ্ঞান-সহ বিভিন্ন বিষয়ের সংক্ষিপ্ত, রিভিশনের উপযোগী নোটস।",
  },
  "home.ctaTitle": { en: "Your next attempt deserves a smarter mock.", bn: "আপনার পরবর্তী পরীক্ষার জন্য দরকার আরও স্মার্ট মক।" },
  "home.ctaBody": {
    en: "Create a free account, take your first full-length test and get a clear read on your strengths.",
    bn: "বিনামূল্যে অ্যাকাউন্ট খুলুন, প্রথম পূর্ণাঙ্গ টেস্ট দিন এবং নিজের শক্তি-দুর্বলতার স্পষ্ট ধারণা পান।",
  },
  "home.ctaTakeMock": { en: "Take a mock test", bn: "মক টেস্ট দিন" },
  "home.ctaCreateAccount": { en: "Create free account", bn: "বিনামূল্যে অ্যাকাউন্ট খুলুন" },
  "home.ctaReadNotes": { en: "Read study notes", bn: "স্টাডি নোটস পড়ুন" },

  // ------------------------------------------------------- mock preview card
  "mock.remaining": { en: "{time} remaining", bn: "{time} বাকি" },
  "mock.questionOf": { en: "Question {current} of {total}", bn: "প্রশ্ন {current} / {total}" },
  "mock.subject": { en: "General Studies", bn: "সাধারণ অধ্যয়ন" },
  "mock.previous": { en: "Previous", bn: "আগের" },
  "mock.saveNext": { en: "Save & Next", bn: "সেভ করে পরেরটি" },
  "mock.markForReview": { en: "Mark for review", bn: "রিভিউয়ের জন্য চিহ্নিত করুন" },

  // ----------------------------------------------------------------- exams
  "exams.eyebrow": { en: "Exam catalogue", bn: "পরীক্ষার তালিকা" },
  "exams.title": { en: "All exam tracks", bn: "সব পরীক্ষার ট্র্যাক" },
  "exams.description": {
    en: "Choose your examination to see its mock tests, question bank and study notes.",
    bn: "আপনার পরীক্ষা বেছে নিন — তার মক টেস্ট, প্রশ্নব্যাংক ও স্টাডি নোটস দেখুন।",
  },
  "exams.cardQuestions": { en: "Questions", bn: "প্রশ্ন" },
  "exams.cardMocks": { en: "Mocks", bn: "মক" },
  "exams.cardNotes": { en: "Notes", bn: "নোটস" },
  "category.PSC": { en: "State PSC", bn: "রাজ্য PSC" },
  "category.SSC": { en: "Staff Selection", bn: "স্টাফ সিলেকশন" },
  "category.BANKING": { en: "Banking", bn: "ব্যাঙ্কিং" },
  "category.RAILWAY": { en: "Railway", bn: "রেলপথ" },

  // ----------------------------------------------------------------- today
  "today.title": { en: "Today's quiz", bn: "আজকের কুইজ" },
  "today.description": {
    en: "A short set per exam, chosen automatically and never repeated. A couple of minutes a day keeps the streak alive.",
    bn: "প্রতিটি পরীক্ষার জন্য কিছু প্রশ্ন, স্বয়ংক্রিয়ভাবে বাছাই করা এবং কখনও পুনরাবৃত্ত হয় না। দিনে দুই মিনিটেই স্ট্রিক টিকে থাকে।",
  },
  "today.streak": { en: "{days}-day streak — don’t break it", bn: "{days} দিনের স্ট্রিক — ছাড়বেন না" },
  "today.personalBest": { en: "Personal best {days} day(s)", bn: "সর্বোচ্চ {days} দিন" },
  "today.viewDashboard": { en: "View dashboard →", bn: "ড্যাশবোর্ড দেখুন →" },
  "today.emptyTitle": { en: "Today's quizzes aren't ready yet", bn: "আজকের কুইজ এখনও তৈরি হয়নি" },
  "today.emptyDescription": {
    en: "The daily quiz is generated automatically every morning. Check back shortly, or explore the exam catalogue in the meantime.",
    bn: "প্রতিদিন সকালে ডেইলি কুইজ স্বয়ংক্রিয়ভাবে তৈরি হয়। কিছুক্ষণ পরে আবার দেখুন, অথবা ততক্ষণে পরীক্ষার তালিকা ঘুরে দেখুন।",
  },
  "today.emptyAction": { en: "Browse exams", bn: "পরীক্ষাগুলি দেখুন" },
  "today.qDuration": { en: "{count} Q · {minutes} min", bn: "{count}টি প্রশ্ন · {minutes} মিনিট" },
  "today.solvedScore": {
    en: "You scored {score}/{max} in today's quiz.",
    bn: "আজকের কুইজে আপনি {score}/{max} পেয়েছেন।",
  },
  "today.startHint": {
    en: "One tap to start. Answers are explained after you submit.",
    bn: "এক ট্যাপেই শুরু। জমা দেওয়ার পর উত্তরগুলির ব্যাখ্যা পাবেন।",
  },
  "today.yesterdayRank": {
    en: "Yesterday you ranked #{rank} of {total} on this exam.",
    bn: "গতকাল এই পরীক্ষায় {total}-জনের মধ্যে আপনি #{rank} স্থানে ছিলেন।",
  },
  "today.reviewResult": { en: "Review result", bn: "ফলাফল দেখুন" },
  "today.dashboard": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "today.loginToStart": { en: "Log in to start", bn: "শুরু করতে লগ ইন করুন" },
  "today.footnote": {
    en: "Streaks count once per day when you submit a daily quiz or a weekly mock. A new quiz is generated every morning.",
    bn: "ডেইলি কুইজ বা সাপ্তাহিক মক জমা দিলে দিনে একবার স্ট্রিক গণনা হয়। প্রতিদিন সকালে নতুন কুইজ তৈরি হয়।",
  },

  // ------------------------------------------------------- exam detail page
  "examDetail.breadcrumbExams": { en: "Exams", bn: "পরীক্ষা" },
  "examDetail.statQuestions": { en: "Questions", bn: "প্রশ্ন" },
  "examDetail.statMockTests": { en: "Mock tests", bn: "মক টেস্ট" },
  "examDetail.statNotes": { en: "Notes", bn: "নোটস" },
  "examDetail.statSubjects": { en: "Subjects", bn: "বিষয়" },
  "examDetail.stagesHeading": { en: "Exam stages", bn: "পরীক্ষার ধাপ" },
  "examDetail.stageCount": { en: "{count} stage(s)", bn: "{count}টি ধাপ" },
  "examDetail.duration": { en: "Duration", bn: "সময়" },
  "examDetail.durationValue": { en: "{minutes} min", bn: "{minutes} মিনিট" },
  "examDetail.questions": { en: "Questions", bn: "প্রশ্ন" },
  "examDetail.marksPerQuestion": { en: "Marks/question", bn: "প্রশ্নপ্রতি নম্বর" },
  "examDetail.negativeMarking": { en: "Negative marking", bn: "নেগেটিভ মার্কিং" },
  "examDetail.none": { en: "None", bn: "নেই" },
  "examDetail.topicsHeading": { en: "Topics", bn: "বিষয়" },
  "examDetail.topicCount": { en: "{count} topics", bn: "{count}টি বিষয়" },
  "examDetail.syllabusLink": { en: "Syllabus & pattern", bn: "সিলেবাস ও ধরন" },

  // ---------------------------------------------------------------- info pages
  "info.updated": { en: "Last updated", bn: "শেষ হালনাগাদ" },
  "info.contact": { en: "Contact", bn: "যোগাযোগ" },
  "footer.about": { en: "About", bn: "সম্পর্কে" },
  "footer.contact": { en: "Contact", bn: "যোগাযোগ" },
  "footer.privacy": { en: "Privacy", bn: "গোপনীয়তা" },
  "footer.terms": { en: "Terms", bn: "শর্তাবলি" },
  "footer.faq": { en: "FAQ", bn: "প্রশ্নোত্তর" },
  "footer.siteLinks": { en: "Site information", bn: "সাইটের তথ্য" },

  // ---------------------------------------------------------------- report a question
  "report.trigger": { en: "Report", bn: "রিপোর্ট" },
  "report.cancel": { en: "Close", bn: "বন্ধ" },
  "report.heading": { en: "What is wrong with this question?", bn: "এই প্রশ্নে সমস্যা কী?" },
  "report.reasonWrong": { en: "The answer key is wrong", bn: "উত্তরটি ভুল" },
  "report.reasonAmbiguous": { en: "More than one option is correct / it is unclear", bn: "একাধিক অপশন সঠিক / অস্পষ্ট" },
  "report.reasonTypo": { en: "Typo or broken text", bn: "বানান বা লেখায় ত্রুটি" },
  "report.reasonOut": { en: "Not in the syllabus for this exam", bn: "এই পরীক্ষার সিলেবাসে নেই" },
  "report.reasonOther": { en: "Something else", bn: "অন্য কিছু" },
  "report.detailPlaceholder": { en: "Optional: what should the answer be?", bn: "ঐচ্ছিক: সঠিক উত্তর কী হওয়া উচিত?" },
  "report.submit": { en: "Send report", bn: "রিপোর্ট পাঠাও" },
  "report.sending": { en: "Sending…", bn: "পাঠানো হচ্ছে…" },
  "report.sent": { en: "Report received — thank you. It is checked today.", bn: "রিপোর্ট পাওয়া গেছে — ধন্যবাদ। আজই যাচাই করা হবে।" },
  "report.error": { en: "Could not send. Try again.", bn: "পাঠানো যায়নি। আবার চেষ্টা করো।" },

  // ---------------------------------------------------------------- notes
  "notes.practiceHeading": { en: "Practice what you read", bn: "যা পড়লে, তার প্র্যাকটিস" },
  "notes.practiceBody": {
    en: "Attempt a mock to check these concepts under exam timing.",
    bn: "এই ধারণাগুলো পরীক্ষার সময়ের মধ্যে মক টেস্টে যাচাই করো।",
  },
  "notes.goToExam": { en: "Go to exam", bn: "পরীক্ষায় যাও" },
  "notes.examLabel": { en: "Exam", bn: "পরীক্ষা" },

  // ---------------------------------------------------------------- syllabus page
  "syllabus.metaTitle": { en: "{exam} syllabus", bn: "{exam} সিলেবাস" },
  "syllabus.metaDescription": {
    en: "{exam}: official syllabus, paper pattern, sections and topics, with the notification link.",
    bn: "{exam}: সরকারি সিলেবাস, প্রশ্নের ধরন, বিভাগ ও বিষয়, বিজ্ঞপ্তির লিঙ্ক সহ।",
  },
  "syllabus.title": { en: "Syllabus & exam pattern", bn: "সিলেবাস ও পরীক্ষার ধরন" },
  "syllabus.eyebrow": { en: "Official notification", bn: "সরকারি বিজ্ঞপ্তি" },
  "syllabus.intro": {
    en: "Every figure below comes from the official notification or syllabus sheet. Where the document says nothing, the page says “not notified” — nothing is filled in from coaching sites.",
    bn: "নীচের প্রতিটি সংখ্যা সংশ্লিষ্ট সরকারি বিজ্ঞপ্তি বা সিলেবাস পত্র থেকে নেওয়া। যেখানে নথিতে কিছু বলা নেই, সেখানে ‘অজানা’ লেখা আছে — কোনো কোচিং সাইট থেকে তথ্য ভরা হয়নি।",
  },
  "syllabus.backToExam": { en: "Back to {exam}", bn: "{exam}-এ ফিরে যান" },
  "syllabus.duration": { en: "Duration", bn: "সময়" },
  "syllabus.negative": { en: "Negative marking", bn: "নেগেটিভ মার্কিং" },
  "syllabus.sections": { en: "Sections", bn: "বিভাগ" },
  "syllabus.sourceDate": { en: "Document date", bn: "নথির তারিখ" },
  "syllabus.notNotified": { en: "Not notified", bn: "অজানা" },
  "syllabus.minutes": { en: "{minutes} min", bn: "{minutes} মিনিট" },
  "syllabus.none": { en: "None", bn: "নেই" },
  "syllabus.oneThird": { en: "1/3 per wrong answer", bn: "প্রতি ভুলে ১/৩" },
  "syllabus.countNotNotified": { en: "Question count not notified", bn: "প্রশ্নসংখ্যা বিজ্ঞপ্তিতে নেই" },
  "syllabus.questionCount": { en: "{count} questions", bn: "{count}টি প্রশ্ন" },
  "syllabus.broadOnly": {
    en: "The notification names only the broad area for this section, not a chapter list.",
    bn: "বিজ্ঞপ্তিতে এই বিভাগের শুধু সাধারণ বিষয়ক্ষেত্রের নাম আছে, অধ্যায়ভিত্তিক তালিকা নেই।",
  },
  "syllabus.source": { en: "Official source", bn: "সরকারি সূত্র" },
  "syllabus.unverified": { en: "Could not be verified", bn: "যাচাই করা যায়নি" },
  "syllabus.practiceNote": {
    en: "The mock tests on this site use a practice split, which may differ from the official one shown above.",
    bn: "এই সাইটের মক টেস্ট একটি প্র্যাকটিস প্যাটার্নে তৈরি — উপরে দেখানো সরকারি ভাগের সঙ্গে হুবহু মিল না-ও থাকতে পারে।",
  },
  "syllabus.disclaimer": {
    en: "“Not notified” means the official document does not state that figure. No number on this page was estimated.",
    bn: "‘অজানা’ মানে সংশ্লিষ্ট সরকারি নথিতে সংখ্যাটি নেই। এই পাতায় কোনো সংখ্যা অনুমান করে বসানো হয়নি।",
  },
  "examDetail.mockTests": { en: "Mock tests", bn: "মক টেস্ট" },
  "examDetail.available": { en: "{count} available", bn: "{count}টি উপলব্ধ" },
  "examDetail.testQuestions": { en: "{count} questions", bn: "{count}টি প্রশ্ন" },
  "examDetail.testMinutes": { en: "{minutes} min", bn: "{minutes} মিনিট" },
  "examDetail.testMarks": { en: "{marks} mark/question", bn: "প্রশ্নপ্রতি {marks} নম্বর" },
  "examDetail.testNegative": { en: "−{marks} negative", bn: "−{marks} নেগেটিভ" },
  "examDetail.loginToAttempt": { en: "Log in to attempt", bn: "চেষ্টা করতে লগ ইন করুন" },
  "examDetail.studyNotes": { en: "Study notes", bn: "স্টাডি নোটস" },
  "examDetail.allNotes": { en: "All notes", bn: "সব নোটস" },
  "examDetail.general": { en: "General", bn: "সাধারণ" },
  "examDetail.minRead": { en: "{count} min read", bn: "{count} মিনিটে পড়ুন" },
  "examDetail.updated": { en: "Updated {date}", bn: "আপডেট {date}" },
  "examDetail.examPattern": { en: "Exam pattern", bn: "পরীক্ষার প্যাটার্ন" },
  "examDetail.notesCount": { en: "{count} notes", bn: "{count}টি নোট" },
  "examDetail.attemptingMock": { en: "Attempting a mock", bn: "মক দেওয়ার নিয়ম" },
  "examDetail.attemptingMockBody": {
    en: "Each test is timed and scored with negative marking. Your answers save as you go, so you can safely refresh or step away.",
    bn: "প্রতিটি টেস্ট সময়সীমাবদ্ধ এবং নেগেটিভ মার্কিং-সহ স্কোর হয়। উত্তর দেওয়ার সঙ্গে সঙ্গে সেভ হয়ে যায়, তাই নিশ্চিন্তে রিফ্রেশ করতে বা বিরতি নিতে পারেন।",
  },
  "examDetail.startTest": { en: "Start test", bn: "টেস্ট শুরু করুন" },
  "examDetail.starting": { en: "Starting…", bn: "শুরু হচ্ছে…" },

  // ----------------------------------------------------------- auth screens
  "auth.backHome": { en: "Back to home", bn: "হোমে ফিরুন" },
  "login.title": { en: "Welcome back", bn: "আবার স্বাগতম" },
  "login.subtitle": { en: "Log in to continue your preparation.", bn: "প্রস্তুতি চালিয়ে যেতে লগ ইন করুন।" },
  "login.email": { en: "Email", bn: "ইমেল" },
  "login.password": { en: "Password", bn: "পাসওয়ার্ড" },
  "login.submit": { en: "Log in", bn: "লগ ইন" },
  "login.newHere": { en: "New here?", bn: "নতুন ব্যবহারকারী?" },
  "login.createAccount": { en: "Create an account", bn: "অ্যাকাউন্ট খুলুন" },
  "login.demoAccounts": { en: "Demo accounts", bn: "ডেমো অ্যাকাউন্ট" },
  "login.demoStudent": { en: "Student — student@examprep.in / student1234", bn: "শিক্ষার্থী — student@examprep.in / student1234" },
  "login.demoAdmin": { en: "Admin — admin@examprep.in / admin1234", bn: "অ্যাডমিন — admin@examprep.in / admin1234" },
  "signup.title": { en: "Create your account", bn: "আপনার অ্যাকাউন্ট তৈরি করুন" },
  "signup.subtitle": {
    en: "Free to start — take mock tests and track your progress.",
    bn: "শুরু করা সম্পূর্ণ বিনামূল্যে — মক টেস্ট দিন এবং নিজের অগ্রগতি ট্র্যাক করুন।",
  },
  "signup.name": { en: "Full name", bn: "পুরো নাম" },
  "signup.namePlaceholder": { en: "Your name", bn: "আপনার নাম" },
  "signup.passwordPlaceholder": { en: "At least 6 characters", bn: "কমপক্ষে ৬ অক্ষর" },
  "signup.submit": { en: "Create account", bn: "অ্যাকাউন্ট তৈরি করুন" },
  "signup.haveAccount": { en: "Already have an account?", bn: "ইতিমধ্যে অ্যাকাউন্ট আছে?" },
  "signup.login": { en: "Log in", bn: "লগ ইন" },
  "auth.errName": { en: "Please enter your name", bn: "আপনার নাম লিখুন" },
  "auth.errEmail": { en: "Enter a valid email address", bn: "সঠিক ইমেল ঠিকানা লিখুন" },
  "auth.errPasswordMin": { en: "Password must be at least 8 characters", bn: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে" },
  "auth.errPasswordRequired": { en: "Enter your password", bn: "পাসওয়ার্ড লিখুন" },
  "auth.errInvalid": { en: "Invalid details", bn: "তথ্য সঠিক নয়" },
  "auth.signupCheckInbox": {
    en: "Check your inbox for the next step. If you already have an account, log in instead.",
    bn: "পরের ধাপের জন্য ইনবক্স দেখো। আগে থেকে অ্যাকাউন্ট থাকলে লগ ইন করো।",
  },
  "auth.errEmailExists": {
    en: "An account with this email already exists.",
    bn: "এই ইমেল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।",
  },
  "auth.errInvalidCredentials": { en: "Invalid email or password.", bn: "ইমেল বা পাসওয়ার্ড ভুল।" },
  "auth.forgotLink": { en: "Forgot password?", bn: "পাসওয়ার্ড ভুলে গেছেন?" },
  "auth.forgotTitle": { en: "Reset your password", bn: "পাসওয়ার্ড রিসেট করুন" },
  "auth.forgotSubtitle": {
    en: "Enter the email you signed up with and we will mail you a link to set a new password.",
    bn: "যে ইমেলে নিবন্ধন করেছিলেন সেটি লিখুন, আমরা নতুন পাসওয়ার্ড বসানোর লিংক পাঠাব।",
  },
  "auth.forgotSubmit": { en: "Send reset link", bn: "রিসেট লিংক পাঠান" },
  "auth.resetTitle": { en: "Set a new password", bn: "নতুন পাসওয়ার্ড দিন" },
  "auth.resetSubtitle": {
    en: "Choose a password you have not used here before.",
    bn: "এমন পাসওয়ার্ড দিন যা আগে ব্যবহার করেননি।",
  },
  "auth.resetSubmit": { en: "Save password", bn: "পাসওয়ার্ড সেভ করুন" },
  "auth.newPassword": { en: "New password", bn: "নতুন পাসওয়ার্ড" },
  "auth.mailSent": {
    en: "If that address is registered, a link is on its way. Check the spam folder too.",
    bn: "যদি ওই ঠিকানাটি নিবন্ধিত হয়, লিংক পাঠানো হয়েছে। স্প্যাম ফোল্ডারও দেখুন।",
  },
  "auth.mailFailed": {
    en: "We could not send the mail just now. Please try again in a few minutes.",
    bn: "এখন মেল পাঠানো গেল না। কয়েক মিনিট পরে আবার চেষ্টা করুন।",
  },
  "auth.mailAlreadyVerified": { en: "Your email is already verified.", bn: "আপনার ইমেল আগেই যাচাই হয়েছে।" },
  "auth.errLinkExpired": {
    en: "That link has expired or was already used. Request a new one.",
    bn: "লিংকটির মেয়াদ শেষ বা আগেই ব্যবহৃত। নতুন লিংক চান।",
  },
  "auth.verifyTitle": { en: "Verifying your email", bn: "ইমেল যাচাই হচ্ছে" },
  "auth.verifyPending": {
    en: "Open the link from your inbox to verify this address.",
    bn: "যাচাই করতে ইনবক্সের লিংকটি খুলুন।",
  },
  "auth.verifyOk": { en: "Email verified. You are all set.", bn: "ইমেল যাচাই হয়েছে। সব ঠিক আছে।" },
  "auth.verifyBad": {
    en: "This link has already been used or has expired. If you only just clicked it, your address is probably already verified — sign in. Otherwise sign in and ask for a new link.",
    bn: "এই লিংকটি আগেই ব্যবহৃত হয়েছে বা মেয়াদ শেষ। এইমাত্র ক্লিক করে থাকলে আপনার ঠিকানাটি সম্ভবত আগেই যাচাই হয়ে গেছে — লগ ইন করুন। না হলে লগ ইন করে নতুন লিংক চান।",
  },
  "auth.verifyBanner": {
    en: "Verify your email so you can reset your password later.",
    bn: "ইমেল যাচাই করুন, যাতে পরে পাসওয়ার্ড রিসেট করতে পারেন।",
  },
  "auth.verifyButton": { en: "Send verification mail", bn: "যাচাই মেল পাঠান" },
  "auth.backToLogin": { en: "Back to log in", bn: "লগ ইনে ফিরুন" },
  "auth.resetDone": { en: "Password changed. Please log in.", bn: "পাসওয়ার্ড বদলানো হয়েছে। লগ ইন করুন।" },
  "auth.errThrottled": {
    en: "Too many failed attempts. Please try again in 15 minutes.",
    bn: "অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।",
  },

  // --------------------------------------------------------- shared snippets
  "common.explanation": { en: "Explanation", bn: "ব্যাখ্যা" },
  "common.source": { en: "Source", bn: "সূত্র" },
  "common.print": { en: "Print / save PDF", bn: "প্রিন্ট / PDF সেভ" },
  "common.closed": { en: "closed", bn: "বন্ধ" },
  "common.questionsCount": { en: "{count} questions", bn: "{count}টি প্রশ্ন" },

  // ------------------------------------------------------------- dashboard
  "dashboard.welcome": { en: "Welcome back", bn: "আবার স্বাগতম" },
  "dashboard.title": { en: "{name}’s dashboard", bn: "{name}-এর ড্যাশবোর্ড" },
  "dashboard.takeMock": { en: "Take a mock test", bn: "মক টেস্ট দিন" },
  "dashboard.testsTaken": { en: "Tests taken", bn: "দেওয়া টেস্ট" },
  "dashboard.testsTakenHint": { en: "Submitted attempts", bn: "জমা দেওয়া পরীক্ষা" },
  "dashboard.avgScore": { en: "Average score", bn: "গড় নম্বর" },
  "dashboard.avgScoreHint": { en: "Across all mocks", bn: "সব মক মিলিয়ে" },
  "dashboard.bestScore": { en: "Best score", bn: "সর্বোচ্চ নম্বর" },
  "dashboard.bestScoreHint": { en: "Personal best", bn: "ব্যক্তিগত সেরা" },
  "dashboard.streak": { en: "Streak", bn: "স্ট্রিক" },
  "dashboard.longestHint": { en: "Longest {days} day(s)", bn: "টানা সর্বোচ্চ {days} দিন" },
  "dashboard.startStreak": {
    en: "Start a streak today — take the daily quiz",
    bn: "আজই স্ট্রিক শুরু করুন — ডেইলি কুইজ দিন",
  },
  "dashboard.weeklyMock": { en: "Weekly mock", bn: "সাপ্তাহিক মক" },
  "dashboard.recent": { en: "Recent attempts", bn: "সাম্প্রতিক পরীক্ষা" },
  "dashboard.emptyTitle": { en: "No attempts yet", bn: "এখনও কোনো পরীক্ষা দেননি" },
  "dashboard.emptyBody": {
    en: "Take your first mock test to see your scores and analytics here.",
    bn: "প্রথম মক টেস্ট দিন — আপনার নম্বর ও বিশ্লেষণ এখানে দেখা যাবে।",
  },
  "dashboard.browseExams": { en: "Browse exams", bn: "পরীক্ষাগুলি দেখুন" },
  "dashboard.inProgress": { en: "In progress", bn: "চলছে" },
  "dashboard.unfinished": { en: "You have an unfinished test", bn: "একটি অসমাপ্ত পরীক্ষা রয়েছে" },
  "dashboard.unfinishedBody": {
    en: "Resume “{title}” and submit it to record your score.",
    bn: "“{title}” আবার শুরু করে জমা দিন, তবেই নম্বর হিসাব হবে।",
  },
  "dashboard.resume": { en: "Resume test", bn: "টেস্ট চালিয়ে যান" },
  "dashboard.accuracyBreakdown": { en: "Accuracy breakdown", bn: "নির্ভুলতার বিশ্লেষণ" },
  "dashboard.correctAnswers": { en: "Correct answers", bn: "সঠিক উত্তর" },
  "dashboard.wrongAnswers": { en: "Wrong answers", bn: "ভুল উত্তর" },
  "dashboard.accuracyLine": {
    en: "Accuracy across all submitted attempts: {pct}%",
    bn: "সব জমা দেওয়া পরীক্ষায় নির্ভুলতা: {pct}%",
  },
  "dashboard.quickLinks": { en: "Quick links", bn: "দ্রুত লিঙ্ক" },
  "dashboard.linkExams": { en: "Browse exam tracks", bn: "পরীক্ষার ট্র্যাক দেখুন" },
  "dashboard.linkNotes": { en: "Read study notes", bn: "স্টাডি নোটস পড়ুন" },
  "dashboard.linkBookmarks": { en: "Bookmarked questions", bn: "বুকমার্ক করা প্রশ্ন" },
  "dashboard.tip": { en: "Tip", bn: "টিপস" },
  "dashboard.tipBody": {
    en: "Attempt at least one full-length mock each week. Review every wrong answer the same day — that is where the real improvement happens.",
    bn: "সপ্তাহে অন্তত একটি পূর্ণাঙ্গ মক দিন। ভুল উত্তরগুলি একই দিনে দেখে নিন — আসল উন্নতি সেখানেই হয়।",
  },

  // ---------------------------------------------------------- weekly mocks
  "mocks.eyebrow": { en: "Auto-built each week", bn: "প্রতি সপ্তাহে স্বয়ংক্রিয়ভাবে তৈরি" },
  "mocks.title": { en: "Weekly mocks", bn: "সাপ্তাহিক মক টেস্ট" },
  "mocks.description": {
    en: "One full-length mock per exam per week, assembled to the real paper pattern — section counts, difficulty mix, duration and negative marking.",
    bn: "প্রতি সপ্তাহে প্রতিটি পরীক্ষার জন্য একটি পূর্ণাঙ্গ মক — আসল প্রশ্নপত্রের প্যাটার্ন অনুযায়ী সেকশন সংখ্যা, কাঠিন্যের মিশ্রণ, সময় ও নেগেটিভ মার্কিং মিলিয়ে সাজানো।",
  },
  "mocks.emptyTitle": { en: "No weekly mocks yet", bn: "এখনও সাপ্তাহিক মক তৈরি হয়নি" },
  "mocks.emptyBody": {
    en: "Weekly mocks are generated at the start of each week. Browse exams to practise in the meantime.",
    bn: "প্রতি সপ্তাহের শুরুতে সাপ্তাহিক মক তৈরি হয়। ততক্ষণে পরীক্ষার তালিকা থেকে প্র্যাকটিস করুন।",
  },
  "mocks.week": { en: "Week {week}", bn: "সপ্তাহ {week}" },
  "mocks.resumeTest": { en: "Resume test", bn: "টেস্ট চালু রাখো" },
  "mocks.notBuilt": { en: "Not yet built", bn: "এখনও তৈরি হয়নি" },
  "mocks.stagePattern": { en: "{stage} pattern", bn: "{stage} প্যাটার্ন" },
  "mocks.weeklyPattern": { en: "Weekly pattern", bn: "সাপ্তাহিক প্যাটার্ন" },
  "mocks.questions": { en: "Questions", bn: "প্রশ্ন" },
  "mocks.minutes": { en: "Minutes", bn: "মিনিট" },
  "mocks.negative": { en: "Negative", bn: "নেগেটিভ" },
  "mocks.none": { en: "None", bn: "নেই" },
  "mocks.closesIn": { en: "Closes in {time}", bn: "{time} পরে বন্ধ হবে" },
  "mocks.nextBuild": {
    en: "Next weekly mock builds at the start of the week",
    bn: "পরবর্তী সাপ্তাহিক মক সপ্তাহের শুরুতে তৈরি হবে",
  },
  "mocks.practiseExam": { en: "Practise this exam", bn: "এই পরীক্ষার প্র্যাকটিস করুন" },
  "mocks.pastResults": { en: "Past weekly results", bn: "আগের সাপ্তাহিক ফলাফল" },
  "mocks.pastEmpty": {
    en: "Submit a weekly mock and your results will appear here.",
    bn: "একটি সাপ্তাহিক মক জমা দিন, ফলাফল এখানে দেখা যাবে।",
  },
  "mocks.pastEmptyAnon": {
    en: "Log in to see your past weekly mock results.",
    bn: "আগের সাপ্তাহিক মকের ফলাফল দেখতে লগ ইন করুন।",
  },
  "mocks.isoWeek": { en: "ISO week {week}", bn: "ISO সপ্তাহ {week}" },

  // -------------------------------------------------------- current affairs
  "ca.eyebrow": { en: "Updated daily", bn: "প্রতিদিন আপডেট" },
  "ca.title": { en: "Current affairs", bn: "সমসাময়িক বিষয়" },
  "ca.description": {
    en: "A digest of what matters this week, with the headlines you should remember and questions to test yourself.",
    bn: "এই সপ্তাহের গুরুত্বপূর্ণ ঘটনাগুলির ডাইজেস্ট — মনে রাখার মতো শিরোনাম আর নিজেকে যাচাই করার প্রশ্ন।",
  },
  "ca.allMonths": { en: "All months", bn: "সব মাস" },
  "ca.rss": { en: "RSS feed", bn: "RSS ফিড" },
  "ca.emptyTitle": { en: "No digests yet", bn: "এখনও কোনো ডাইজেস্ট তৈরি হয়নি" },
  "ca.emptyBody": {
    en: "Current-affairs digests will appear here as they are published.",
    bn: "প্রকাশিত হলে সমসাময়িকের ডাইজেস্ট এখানেই দেখা যাবে।",
  },
  "ca.badge": { en: "Current affairs", bn: "সমসাময়িক" },
  "ca.readDigest": { en: "Read digest", bn: "ডাইজেস্ট পড়ুন" },
  "ca.topHeadlines": { en: "Top headlines", bn: "প্রধান শিরোনাম" },
  "ca.sourceWith": { en: "Source: {source}", bn: "সূত্র: {source}" },
  "ca.linkedQuiz": { en: "Linked quiz", bn: "সংযুক্ত কুইজ" },
  "ca.keepStreak": { en: "Keep the streak going", bn: "স্ট্রিক চালিয়ে যান" },
  "ca.keepStreakBody": {
    en: "Take today’s 10-question quiz for your exam.",
    bn: "আপনার পরীক্ষার আজকের ১০ প্রশ্নের কুইজ দিন।",
  },
  "ca.goToday": { en: "Go to today’s quiz →", bn: "আজকের কুইজে যান →" },
  "ca.noLinked": {
    en: "No linked questions for this digest yet.",
    bn: "এই ডাইজেস্টের সঙ্গে এখনও কোনো প্রশ্ন যুক্ত হয়নি।",
  },
  "ca.showAnswer": { en: "Answer", bn: "উত্তর" },
  "ca.hideAnswer": { en: "Hide", bn: "লুকান" },

  // ------------------------------------------------------------ test runner
  "runner.examMeta": { en: "{exam} · {count} questions", bn: "{exam} · {count}টি প্রশ্ন" },
  "runner.timeRemaining": { en: "Time remaining", bn: "বাকি সময়" },
  "runner.submitTest": { en: "Submit test", bn: "টেস্ট জমা দিন" },
  "runner.palette": { en: "Palette", bn: "প্যালেট" },
  "runner.close": { en: "Close", bn: "বন্ধ" },
  "runner.timeUpBanner": {
    en: "Time up — answers after the deadline were not accepted.",
    bn: "সময় শেষ — নির্ধারিত সময়ের পরে দেওয়া উত্তর গ্রহণ করা হয়নি।",
  },
  "runner.saveError": {
    en: "Could not save an answer. Check your connection — we will retry.",
    bn: "একটি উত্তর সেভ করা যায়নি। ইন্টারনেট সংযোগ দেখুন — আবার চেষ্টা করা হচ্ছে।",
  },
  "runner.questionOf": { en: "Question {current} of {total}", bn: "প্রশ্ন {current} / {total}" },
  "runner.saving": { en: "Saving…", bn: "সেভ হচ্ছে…" },
  "runner.saved": { en: "Saved", bn: "সেভ হয়েছে" },
  "runner.notSaved": { en: "Not saved — retrying", bn: "সেভ হয়নি — আবার চেষ্টা চলছে" },
  "runner.questionFigure": { en: "Question figure", bn: "প্রশ্নের চিত্র" },
  "runner.optionsFor": { en: "Options for question {current}", bn: "প্রশ্ন {current}-এর অপশন" },
  "runner.next": { en: "Next", bn: "পরের" },
  "runner.previous": { en: "Previous", bn: "আগের" },
  "runner.saveNext": { en: "Save & Next", bn: "সেভ করে পরের প্রশ্ন" },
  "runner.clear": { en: "Clear", bn: "মুছুন" },
  "runner.markForReview": { en: "Mark for review", bn: "রিভিউয়ের জন্য চিহ্নিত করুন" },
  "runner.marked": { en: "Marked", bn: "চিহ্নিত" },
  "runner.fiveMinuteWarning": { en: "5 minutes left", bn: "৫ মিনিট বাকি" },
  "runner.showOtherLanguage": {
    en: "Show the other language too",
    bn: "অন্য ভাষাটাও দেখাও",
  },
  "runner.questionPalette": { en: "Question palette", bn: "প্রশ্ন প্যালেট" },
  "runner.answeredOf": {
    en: "{answered}/{total} answered",
    bn: "{answered}/{total}টির উত্তর দেওয়া হয়েছে",
  },
  "runner.paletteAria": { en: "Question {number}", bn: "প্রশ্ন {number}" },
  "runner.ariaAnswered": { en: "answered", bn: "উত্তর দেওয়া হয়েছে" },
  "runner.ariaMarked": { en: "marked for review", bn: "রিভিউয়ের জন্য চিহ্নিত" },
  "runner.ariaCurrent": { en: "current", bn: "বর্তমান" },
  "runner.legendAnswered": { en: "Answered ({count})", bn: "উত্তর দেওয়া ({count})" },
  "runner.legendMarked": { en: "Marked ({count})", bn: "চিহ্নিত ({count})" },
  "runner.legendNotAnswered": {
    en: "Not answered ({count})",
    bn: "উত্তর দেওয়া হয়নি ({count})",
  },
  "runner.marking": {
    en: "+{marks} for correct · −{negative} for wrong",
    bn: "সঠিক উত্তরে +{marks} · ভুল উত্তরে −{negative}",
  },
  "runner.submitTitle": { en: "Submit this test?", bn: "এই টেস্ট জমা দেবেন?" },
  "runner.submitNone": {
    en: "You have not answered a single question. Submitting now scores zero — go back if that was a mis-tap.",
    bn: "আপনি একটি প্রশ্নেরও উত্তর দেননি। এখন জমা দিলে স্কোর শূন্য হবে — ভুলে চাপ দিয়ে থাকলে ফিরে যান।",
  },
  "runner.submitBody": {
    en: "You have answered {answered} of {total} questions. Once submitted you cannot change your answers.",
    bn: "আপনি {total}টি প্রশ্নের মধ্যে {answered}টির উত্তর দিয়েছেন। জমা দেওয়ার পরে উত্তর আর বদলানো যাবে না।",
  },
  "runner.dialogAnswered": { en: "Answered", bn: "উত্তর দেওয়া" },
  "runner.dialogMarked": { en: "Marked", bn: "চিহ্নিত" },
  "runner.dialogSkipped": { en: "Skipped", bn: "বাদ দেওয়া" },
  "runner.keepGoing": { en: "Keep going", bn: "চালিয়ে যান" },
  "runner.submitNow": { en: "Submit now", bn: "এখনই জমা দিন" },
  "runner.submitting": { en: "Saving & submitting…", bn: "সেভ করে জমা দেওয়া হচ্ছে…" },
  "runner.announceTimeUp": {
    en: "Time is up. Your test is being submitted.",
    bn: "সময় শেষ। আপনার টেস্ট জমা দেওয়া হচ্ছে।",
  },
  "runner.announceOneMinute": { en: "One minute remaining.", bn: "আর এক মিনিট বাকি।" },
  "runner.announceFiveMinutes": { en: "Five minutes remaining.", bn: "আর পাঁচ মিনিট বাকি।" },
  "runner.announceTenMinutes": { en: "Ten minutes remaining.", bn: "আর দশ মিনিট বাকি।" },
  "runner.langToggle": { en: "Interface language", bn: "ইন্টারফেসের ভাষা" },
  "runner.langHint": {
    en: "Changes the buttons and labels only — the question paper stays as it is.",
    bn: "শুধু বোতাম ও লেবেলের ভাষা বদলায় — প্রশ্নপত্র আগের মতোই থাকে।",
  },

  // ----------------------------------------------------------- result screen
  "result.breadcrumb": { en: "Result", bn: "ফলাফল" },
  "result.scoreCaption": { en: "score", bn: "স্কোর" },
  "result.strong": { en: "Strong performance", bn: "দুর্দান্ত ফলাফল" },
  "result.keepPushing": { en: "Keep pushing", bn: "আরও এগিয়ে যান" },
  "result.needsPractice": { en: "Needs practice", bn: "আরও প্র্যাকটিস দরকার" },
  "result.metaLine": {
    en: "{exam} · {count} questions · {minutes} min",
    bn: "{exam} · {count}টি প্রশ্ন · {minutes} মিনিট",
  },
  "result.retake": { en: "Retake / other mocks", bn: "আবার দিন / অন্য মক" },
  "result.backToDashboard": { en: "Back to dashboard", bn: "ড্যাশবোর্ডে ফিরুন" },
  "result.score": { en: "Score", bn: "নম্বর" },
  "result.correct": { en: "Correct", bn: "সঠিক" },
  "result.wrong": { en: "Wrong", bn: "ভুল" },
  "result.unattempted": { en: "Unattempted", bn: "উত্তর দেওয়া হয়নি" },
  "result.accuracy": { en: "Accuracy (of attempted)", bn: "নির্ভুলতা (উত্তর দেওয়া প্রশ্নের ভিত্তিতে)" },
  "result.attemptedLine": {
    en: "You attempted {attempted} of {total} questions ({pct}%).",
    bn: "আপনি {total}টি প্রশ্নের মধ্যে {attempted}টির উত্তর দিয়েছেন ({pct}%)।",
  },
  "result.answerReview": { en: "Answer review", bn: "উত্তর পর্যালোচনা" },
  "result.skipped": { en: "Skipped", bn: "বাদ দেওয়া" },
  "result.correctMark": { en: "correct", bn: "সঠিক" },
  "result.yourPick": { en: "your pick", bn: "আপনার উত্তর" },
  "bookmark.add": { en: "Bookmark", bn: "বুকমার্ক" },
  "bookmark.saved": { en: "Bookmarked", bn: "বুকমার্ক করা" },

  // -------------------------------------------------------------- metadata
  "meta.dashboard.title": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "meta.dashboard.description": {
    en: "Your scores, streaks and recent mock attempts at a glance.",
    bn: "আপনার নম্বর, স্ট্রিক ও সাম্প্রতিক মক পরীক্ষার সংক্ষিপ্ত চিত্র।",
  },
  "meta.mocks.title": { en: "Weekly mocks", bn: "সাপ্তাহিক মক টেস্ট" },
  "meta.mocks.description": {
    en: "An auto-built weekly mock for every exam, following the real exam pattern.",
    bn: "প্রতিটি পরীক্ষার জন্য আসল প্যাটার্ন অনুযায়ী স্বয়ংক্রিয়ভাবে তৈরি সাপ্তাহিক মক।",
  },
  "meta.currentAffairs.title": { en: "Current affairs", bn: "সমসাময়িক বিষয়" },
  "meta.currentAffairs.description": {
    en: "Daily current-affairs digests for WBSSC and Railway exams — headlines, dates and linked quiz questions.",
    bn: "WBSSC ও রেলওয়ে পরীক্ষার জন্য প্রতিদিনের সমসাময়িক ডাইজেস্ট — প্রধান শিরোনাম, তারিখ ও সংযুক্ত কুইজ প্রশ্ন।",
  },
  "meta.attempt.title": { en: "Mock test", bn: "মক টেস্ট" },
  "meta.attempt.description": {
    en: "Attempt the paper in the real exam interface — timer, question palette and negative marking.",
    bn: "আসল পরীক্ষার ইন্টারফেসে প্রশ্নপত্র দিন — টাইমার, প্রশ্ন প্যালেট ও নেগেটিভ মার্কিং।",
  },
  "meta.result.title": { en: "Test result", bn: "পরীক্ষার ফলাফল" },
  "meta.result.description": {
    en: "Score, accuracy and a full answer review for this attempt.",
    bn: "এই পরীক্ষার নম্বর, নির্ভুলতা ও প্রতিটি উত্তরের পর্যালোচনা।",
  },
} as const satisfies Record<string, { en: string; bn: string }>;

export type UiKey = keyof typeof UI_STRINGS;

/** Every key present in the dictionary (used by tests/verification). */
export const UI_KEYS = Object.keys(UI_STRINGS) as UiKey[];

export function isUiKey(value: unknown): value is UiKey {
  return typeof value === "string" && value in UI_STRINGS;
}

/**
 * Translate a UI key. Falls back to English silently if a Bengali string is
 * missing at runtime — impossible for the typed dictionary above, which is
 * exhaustive by construction.
 */
export function t(lang: Lang, key: UiKey): string {
  const entry: Partial<Record<Lang, string>> = UI_STRINGS[key];
  return entry[lang] ?? entry[DEFAULT_LANG] ?? key;
}

/** Translate and interpolate `{name}` placeholders. */
export function tf(
  lang: Lang,
  key: UiKey,
  vars: Record<string, string | number>
): string {
  return t(lang, key).replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match
  );
}

/** Category badge label for an exam category, in the active language. */
export function categoryLabel(category: string, lang: Lang): string {
  return isUiKey(`category.${category}`)
    ? t(lang, `category.${category}` as UiKey)
    : category;
}

/**
 * Split a `{name}` pattern into the text before and after the placeholder, for
 * the case where a React component (a ticking countdown) has to sit inside the
 * sentence. Bengali puts the value in a different position than English, so the
 * components must come from the dictionary, not from string concatenation.
 */
export function splitAt(lang: Lang, key: UiKey, name: string): [string, string] {
  const pattern = t(lang, key);
  const token = `{${name}}`;
  const at = pattern.indexOf(token);
  if (at === -1) return [pattern, ""];
  return [pattern.slice(0, at), pattern.slice(at + token.length)];
}
