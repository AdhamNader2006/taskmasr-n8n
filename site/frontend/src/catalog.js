// The fields of work on TaskMasr and the job branches inside each one.
// keys are the words looked for in a freelancer's skills and in past briefs.
export const CATALOG = [
  { name: 'Design', tone: 'blue', jobs: [
    { name: 'Logos and brand identity', about: 'A logo, colours and a brand guide.', keys: 'logo,brand,identity,لوجو,شعار,هوية' },
    { name: 'Social media design', about: 'Posts, covers and ad designs.', keys: 'social media design,post,banner,سوشيال' },
    { name: 'UI and UX design', about: 'Screens for websites and apps.', keys: 'ui,ux,figma,واجهات' },
    { name: 'Print and packaging', about: 'Menus, flyers, cards and boxes.', keys: 'print,packag,flyer,brochure,مطبوعات' },
  ] },
  { name: 'Websites and coding', tone: 'violet', jobs: [
    { name: 'Company websites', about: 'A site that presents your business.', keys: 'website,web design,web develop,wordpress,landing,موقع' },
    { name: 'Online stores', about: 'Products, a cart and local payment.', keys: 'store,ecommerce,e-commerce,shopify,woocommerce,متجر' },
    { name: 'Mobile apps', about: 'Android and iPhone apps.', keys: 'mobile,android,ios,flutter,react native,تطبيق' },
    { name: 'Custom systems and fixes', about: 'Dashboards, booking systems and bug fixes.', keys: 'backend,python,php,laravel,node,django,fastapi,api,bug,برمجة' },
  ] },
  { name: 'AI and automation', tone: 'green', jobs: [
    { name: 'Chatbots and AI agents', about: 'Assistants that answer your customers.', keys: 'chatbot,ai agent,agent,بوت' },
    { name: 'Automated workflows', about: 'Repeated work that runs by itself.', keys: 'n8n,automation,zapier,workflow,أتمتة' },
    { name: 'AI content and images', about: 'Text and images made with AI tools.', keys: 'ai content,ai image,midjourney,prompt,generative' },
    { name: 'AI trained on your data', about: 'Assistants that know your own files.', keys: 'machine learning,llm,rag,fine-tun,model,ذكاء' },
  ] },
  { name: 'Data', tone: 'amber', jobs: [
    { name: 'Data entry', about: 'Typing and organising data in sheets.', keys: 'data entry,typing,إدخال' },
    { name: 'Data analysis', about: 'What your numbers say, with charts.', keys: 'data analy,analyst,statistic,sql,تحليل' },
    { name: 'Dashboards and reports', about: 'Live reports in Power BI or Excel.', keys: 'dashboard,power bi,tableau,report,تقارير' },
    { name: 'Web research and scraping', about: 'Lists and prices collected into one file.', keys: 'scrap,web research,lead list' },
  ] },
  { name: 'Writing and translation', tone: 'blue', jobs: [
    { name: 'Arabic and English translation', about: 'Documents, sites and contracts.', keys: 'translat,ترجمة' },
    { name: 'Articles and web content', about: 'Articles, product text and posts.', keys: 'content writ,article,blog,copywrit,محتوى,كتابة' },
    { name: 'CVs and LinkedIn profiles', about: 'A CV that gets you the interview.', keys: 'cv,resume,linkedin,سيرة' },
    { name: 'Proofreading and editing', about: 'Clean, correct Arabic and English.', keys: 'proofread,copy edit,تدقيق' },
  ] },
  { name: 'Marketing', tone: 'violet', jobs: [
    { name: 'Social media management', about: 'Your pages planned, posted and answered.', keys: 'social media manag,community,moderat,إدارة صفحات' },
    { name: 'Paid ads', about: 'Facebook, Instagram, TikTok and Google.', keys: 'ads,media buy,campaign,إعلانات' },
    { name: 'Search ranking (SEO)', about: 'Show up higher on Google.', keys: 'seo,search engine' },
    { name: 'Marketing plans', about: 'Who to reach, where and with what.', keys: 'marketing plan,marketing strateg,market research,تسويق' },
  ] },
  { name: 'Video and audio', tone: 'green', jobs: [
    { name: 'Video editing', about: 'Cutting, colour and subtitles.', keys: 'video edit,montage,premiere,مونتاج' },
    { name: 'Motion graphics', about: 'Animated explainers and logos.', keys: 'motion,after effects,animation,موشن' },
    { name: 'Voice-over', about: 'Arabic and English voices.', keys: 'voice,تعليق صوتي' },
    { name: 'Reels and short videos', about: 'Ready for TikTok and Instagram.', keys: 'reel,tiktok,short video,ريلز' },
  ] },
  { name: 'Business support', tone: 'amber', jobs: [
    { name: 'Presentations', about: 'Slides for a pitch or a meeting.', keys: 'presentation,powerpoint,pitch deck,عروض' },
    { name: 'Virtual assistance', about: 'Email, scheduling and customer replies.', keys: 'virtual assist,admin support,customer service,مساعد' },
    { name: 'Accounting and bookkeeping', about: 'Books, invoices and monthly reports.', keys: 'accounting,bookkeep,محاسبة' },
    { name: 'Feasibility studies', about: 'Costs, market and expected profit.', keys: 'feasibility,business plan,دراسة جدوى' },
  ] },
];

// The search words for what was picked: one job, a whole field, or everything.
export const keysOf = (pick) => (pick.job ? pick.job.keys : pick.field ? pick.field.jobs.map((job) => job.keys).join(',') : '');
