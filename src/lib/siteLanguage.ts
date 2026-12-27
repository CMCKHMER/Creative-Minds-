import { useEffect, useState } from 'react';

/**
 * Site-wide Khmer language option, mirroring the Khmer Archive's draft
 * switch (`public/subjects/archive-language-toggle.js`): an exact-match
 * dictionary applied to DOM text nodes (and aria-label/title/placeholder),
 * with originals remembered so switching back restores the English.
 *
 * Coverage is intentionally partial (like the archive's draft policy):
 * navigation, section titles and the welcome panel are translated; long
 * page bodies remain English until their strings join the dictionary.
 * The TOEFL bi-weekly planner, Kid and GEP/ISEC pages are excluded and
 * always render in English — the toggle hides there.
 */

export type SiteLang = 'en' | 'km';

/** Same storage key as the archive toggle, so the choice carries across. */
export const SITE_LANG_STORAGE_KEY = 'cm-archive-language';
const LANG_CHANGE_EVENT = 'cmc-lang-change';

/** Pages that stay in English even when Khmer is selected. */
export const LANG_EXCLUDED_PAGES: ReadonlySet<string> = new Set([
  'toefl-itp-planner', // Tests & Practice → TOEFL bi-weekly planner + tests
  'kid-grades', // Programs → Kid 5–12 pathway
  'gep-isec', // Programs → GEP & ISEC
]);

/** Exact English UI strings → Khmer (draft translations). */
export const SITE_KM_DICTIONARY: Readonly<Record<string, string>> = {
  // Header navigation (raw casing; CSS uppercases them visually)
  Menu: 'ម៉ឺនុយ',
  Assessments: 'ការវាយតម្លៃ',
  'TOEFL iBT Full Mock Test': 'ការប្រឡង TOEFL iBT ពេញលេញ',
  Games: 'ហ្គេម',
  'Brain Lounge': 'លំហាត់ខួរក្បាល',
  'The Brain Lounge · CMC arcade games': 'លំហាត់ខួរក្បាល · ហ្គេមអាកាដ CMC',
  'Khmer History': 'ប្រវត្តិសាស្ត្រខ្មែរ',
  Science: 'វិទ្យាសាស្ត្រ',
  'TOEFL Junior Assessments': 'ការវាយតម្លៃ TOEFL Junior',
  'The Brain Lounge · Arcade': 'លំហាត់ខួរក្បាល · ហ្គេម',
  New: 'ថ្មី',
  'Hi,': 'សួស្តី,',
  Close: 'បិទ',
  // Mobile menu labels
  'Quick Links Hub': 'មជ្ឈមណ្ឌលតំណភ្ជាប់រហ័ស',
  'Platform Features': 'លក្ខណៈពិសេសវេទិកា',
  'Live Interactive Sandbox': 'ប្រអប់សាកល្បងអន្តរកម្មផ្ទាល់',
  'Try Live': 'សាកល្បងផ្ទាល់',
  '15 sets': '១៥ ឈុត',
  'Learning Games': 'ហ្គេមសិក្សា',
  'Play Lab': 'មន្ទីរពិសោធន៍ហ្គេម',
  'Teacher Tools · Dice & Wheel': 'ឧបករណ៍គ្រូ · គ្រាប់ឡៅ និងកង់',
  Live: 'ផ្ទាល់',
  'Daily Student Assessment': 'ការវាយតម្លៃសិស្សប្រចាំថ្ងៃ',
  Records: 'កំណត់ត្រា',
  // Section groups (directory) and their hints
  'News & Updates': 'ព័ត៌មាន និងការធ្វើបច្ចុប្បន្នភាព',
  'What is new at CMC and in Cambodian education': 'អ្វីដែលថ្មីនៅ CMC និងក្នុងការអប់រំកម្ពុជា',
  'Tests & Practice': 'ការធ្វើតេស្ត និងការអនុវត្ត',
  'TOEFL mock tests, assessments and daily records': 'ការប្រឡងក្លែង TOEFL ការវាយតម្លៃ និងកំណត់ត្រាប្រចាំថ្ងៃ',
  'Programs & Materials': 'កម្មវិធី និងសម្ភារៈសិក្សា',
  'Kid, GEP and ISEC pathways, handouts and games': 'ផ្លូវសិក្សា Kid, GEP និង ISEC ឯកសារបង្រៀន និងហ្គេម',
  Classroom: 'ថ្នាក់រៀន',
  'Tools for the lesson and live class results': 'ឧបករណ៍សម្រាប់មេរៀន និងលទ្ធផលថ្នាក់រៀនផ្ទាល់',
  'About CMC': 'អំពី CMC',
  'What is inside, plans and answers': 'មានអ្វីនៅខាងក្នុង ផែនការ និងចម្លើយ',
  // Page titles (excluded pages' titles deliberately absent)
  Announcements: 'សេចក្ដីជូនដំណឹង',
  'Cambodia education news': 'ព័ត៌មានអប់រំនៅកម្ពុជា',
  'TOEFL iBT full mock test': 'ការប្រឡង TOEFL iBT ពេញលេញ',
  'TOEFL mini mock': 'ការប្រឡង TOEFL ខ្លី',
  'TOEFL Junior assessments': 'ការវាយតម្លៃ TOEFL Junior',
  'Daily assessment records': 'កំណត់ត្រាការវាយតម្លៃប្រចាំថ្ងៃ',
  'Resource library': 'បណ្ណាល័យធនធាន',
  'Reading room': 'បន្ទប់អានសៀវភៅ',
  'Learning games': 'ហ្គេមសិក្សា',
  'The Brain Lounge': 'លំហាត់ខួរក្បាល',
  'Teacher tools': 'ឧបករណ៍គ្រូ',
  'Creative Minds Studio': 'ស្ទូឌីយ៉ូ Creative Minds',
  'Live class results': 'លទ្ធផលថ្នាក់រៀនផ្ទាល់',
  'Try it live': 'សាកល្បងផ្ទាល់',
  Features: 'លក្ខណៈពិសេស',
  'A look inside': 'មើលនៅខាងក្នុង',
  'What is live': 'អ្វីដែលបានដំណើរការ',
  'Useful practice': 'ការអនុវត្តមានប្រយោជន៍',
  'Time calculator': 'ម៉ាស៊ីនគណនាពេលវេលា',
  Pricing: 'តម្លៃ',
  'Questions & answers': 'សំណួរ និងចម្លើយ',
  'Get a teacher account': 'បង្កើតគណនីគ្រូ',
  'Users & teachers': 'អ្នកប្រើប្រាស់ និងគ្រូបង្រៀន',
  // Welcome panel (home hero + compact dialog + mission details)
  'CREATIVE MINDS NETWORK': 'បណ្តាញ Creative Minds',
  'Welcome to': 'សូមស្វាគមន៍មកកាន់',
  'Welcome to Creative Minds': 'សូមស្វាគមន៍មកកាន់ Creative Minds',
  'Explore. Discover. Learn. Create.': 'រុករក។ ស្វែងរក។ រៀន។ បង្កើត។',
  'Creative Minds is an interactive educational platform where curiosity meets innovation.':
    'Creative Minds គឺជាវេទិកាអប់រំអន្តរកម្ម ដែលការចង់ដឹងចង់ឃើញជួបនឹងការច្នៃប្រឌិត។',
  'Explore immersive learning experiences, interactive science, Cambodian history, educational games, digital archives, and creative discoveries.':
    'រុករកបទពិសោធន៍សិក្សាដ៏សម្បូរបែប វិទ្យាសាស្ត្រអន្តរកម្ម ប្រវត្តិសាស្ត្រកម្ពុជា ហ្គេមអប់រំ បណ្ណាល័យឌីជីថល និងការរកឃើញប្រកបដោយភាពច្នៃប្រឌិត។',
  'Our mission is to make learning engaging, accessible, and meaningful for everyone.':
    'បេសកកម្មរបស់យើងគឺធ្វើឱ្យការសិក្សាកាន់តែទាក់ទាញ អាចចូលដំណើរការបាន និងមានអត្ថន័យសម្រាប់មនុស្សគ្រប់គ្នា។',
  'Creative Minds is an interactive educational platform where curiosity meets innovation. Explore immersive learning experiences, interactive science, Cambodian history, educational games, digital archives, and creative discoveries. Our mission is to make learning engaging, accessible, and meaningful for everyone.':
    'Creative Minds គឺជាវេទិកាអប់រំអន្តរកម្ម ដែលការចង់ដឹងចង់ឃើញជួបនឹងការច្នៃប្រឌិត។ រុករកបទពិសោធន៍សិក្សាដ៏សម្បូរបែប វិទ្យាសាស្ត្រអន្តរកម្ម ប្រវត្តិសាស្ត្រកម្ពុជា ហ្គេមអប់រំ បណ្ណាល័យឌីជីថល និងការរកឃើញប្រកបដោយភាពច្នៃប្រឌិត។ បេសកកម្មរបស់យើងគឺធ្វើឱ្យការសិក្សាកាន់តែទាក់ទាញ អាចចូលដំណើរការបាន និងមានអត្ថន័យសម្រាប់មនុស្សគ្រប់គ្នា។',
  'Start exploring': 'ចាប់ផ្តើមរុករក',
  'Discover our mission +': 'ស្វែងយល់ពីបេសកកម្មរបស់យើង +',
  'Close mission': 'បិទបេសកកម្ម',
  'Close mission details': 'បិទព័ត៌មានលម្អិតអំពីបេសកកម្ម',
  'Our mission': 'បេសកកម្មរបស់យើង',
  'We believe learning should inspire curiosity, creativity, critical thinking, and discovery.':
    'យើងជឿថាការសិក្សាគួរតែបំផុសការចង់ដឹងចង់ឃើញ ភាពច្នៃប្រឌិត ការគិតប្រកបដោយការវិភាគ និងការរកឃើញ។',
  'What you can explore': 'អ្វីដែលអ្នកអាចរុករក',
  'Interactive educational experiences': 'បទពិសោធន៍អប់រំអន្តរកម្ម',
  'Science laboratories and simulations': 'មន្ទីរពិសោធន៍វិទ្យាសាស្ត្រ និងការក្លែងធ្វើ',
  'Cambodian history and heritage': 'ប្រវត្តិសាស្ត្រ និងបេតិកភណ្ឌកម្ពុជា',
  'Educational games and activities': 'ហ្គេម និងសកម្មភាពអប់រំ',
  'Digital archives and interactive books': 'បណ្ណាល័យឌីជីថល និងសៀវភៅអន្តរកម្ម',
  'Research and learning resources': 'ធនធានស្រាវជ្រាវ និងសិក្សា',
  'How to navigate': 'របៀបរុករក',
  'Use the main navigation menu to explore different educational sections. Select a subject or experience to begin.':
    'ប្រើម៉ឺនុយរុករកសំខាន់ ដើម្បីរុករកផ្នែកអប់រំផ្សេងៗ។ ជ្រើសរើសមុខវិជ្ជា ឬបទពិសោធន៍មួយដើម្បីចាប់ផ្តើម។',
  'Teachers can access dedicated educational tools and classroom resources. Students can explore available learning activities and participate in teacher-assigned assessments.':
    'គ្រូបង្រៀនអាចចូលប្រើឧបករណ៍អប់រំ និងធនធានថ្នាក់រៀនជាក់លាក់។ សិស្សអាចរុករកសកម្មភាពសិក្សាដែលមាន និងចូលរួមការវាយតម្លៃដែលគ្រូបានมอบ។',
  'Our vision': 'ចក្ខុវិស័យរបស់យើង',
  'To build an engaging digital learning environment that encourages exploration, creativity, independent thinking, and lifelong learning.':
    'ដើម្បីកសាងបរិយាកាសសិក្សាឌីជីថលដ៏ទាក់ទាញ ដែលលើកទឹកចិត្តដល់ការរុករក ភាពច្នៃប្រឌិត ការគិតឯករាជ្យ និងការសិក្សាពេញមួយជីវិត។',
  'NETWORK BRIEFING · 01': 'ព័ត៌មានបណ្តាញ · ០១',
  // Announcement smart card chrome (its own script also reads the same key;
  // these entries cover any cached older copy of the card script)
  'Latest announcements': 'សេចក្ដីជូនដំណឹងថ្មីៗ',
  Pinned: 'បានភ្ជាប់',
  'Open announcements →': 'បើកសេចក្ដីជូនដំណឹង →',
  'New announcement': 'សេចក្ដីជូនដំណឹងថ្មី',
  'Dismiss announcement card': 'បិទកាតសេចក្ដីជូនដំណឹង',
  'Previous announcement': 'សេចក្ដីជូនដំណឹងមុន',
  'Next announcement': 'សេចក្ដីជូនដំណឹងបន្ទាប់',
  'Open the announcements area': 'បើកផ្នែកសេចក្ដីជូនដំណឹង',
  // Live activity ticker (TickerBanner): sources, stat labels, tray, controls.
  // Highlight titles are feature names and stay as published.
  'Universe Activity': 'សកម្មភាពសកលលោក',
  Universe: 'សកលលោក',
  Activity: 'សកម្មភាព',
  'Network activity': 'សកម្មភាពបណ្តាញ',
  'Teacher activity': 'សកម្មភាពគ្រូ',
  'This session': 'វគ្គនេះ',
  'Public dispatch': 'សេចក្ដីផ្សាយសាធារណៈ',
  'Featured dispatch': 'សេចក្ដីផ្សាយពិសេស',
  'recorded practice submission today': 'ការដាក់ស្នើអនុវត្តដែលបានកត់ត្រានៅថ្ងៃនេះ',
  'recorded practice submissions today': 'ការដាក់ស្នើអនុវត្តដែលបានកត់ត្រានៅថ្ងៃនេះ',
  'recorded practice submission in the last 7 days': 'ការដាក់ស្នើអនុវត្តដែលបានកត់ត្រាក្នុងរយៈពេល ៧ ថ្ងៃចុងក្រោយ',
  'recorded practice submissions in the last 7 days': 'ការដាក់ស្នើអនុវត្តដែលបានកត់ត្រាក្នុងរយៈពេល ៧ ថ្ងៃចុងក្រោយ',
  'total recorded public submission': 'ការដាក់ស្នើសាធារណៈសរុបដែលបានកត់ត្រា',
  'total recorded public submissions': 'ការដាក់ស្នើសាធារណៈសរុបដែលបានកត់ត្រា',
  'public assignment submission in the last 7 days': 'ការដាក់ស្នើកិច្ចការសាធារណៈក្នុងរយៈពេល ៧ ថ្ងៃចុងក្រោយ',
  'public assignment submissions in the last 7 days': 'ការដាក់ស្នើកិច្ចការសាធារណៈក្នុងរយៈពេល ៧ ថ្ងៃចុងក្រោយ',
  'Activity totals temporarily unavailable': 'សកម្មភាពសរុបមិនអាចបង្ហាញបានទេនៅពេលនេះ',
  'Teacher rankings not available yet': 'ចំណាត់ថ្នាក់គ្រូនៅមិនទាន់មាននៅឡើយ',
  'A classroom was created in this session': 'ថ្នាក់រៀនមួយត្រូវបានបង្កើតក្នុងវគ្គនេះ',
  'Public dispatches and aggregate recorded activity. Private test results are not shown. Teacher rankings require verified sharing and classroom attribution.':
    'សេចក្ដីផ្សាយសាធារណៈ និងសកម្មភាពដែលបានកត់ត្រាជាសរុប។ លទ្ធផលតេស្តឯកជនមិនត្រូវបានបង្ហាញទេ។ ចំណាត់ថ្នាក់គ្រូត្រូវការការចែករំលែកដែលបានផ្ទៀងផ្ទាត់ និងការកំណត់លក្ខណៈសម្បត្តិថ្នាក់រៀន។',
  'Practice (7d)': 'ការអនុវត្ត (៧ ថ្ងៃ)',
  'All-time public': 'សាធារណៈគ្រប់ពេល',
  'Practice today': 'ការអនុវត្តថ្ងៃនេះ',
  'Assignments (7d)': 'កិច្ចការ (៧ ថ្ងៃ)',
  'Rollup updated just now': 'ទិន្នន័យសរុបទើបតែធ្វើបច្ចុប្បន្នភាពឥឡូវនេះ',
  'Open teacher access': 'បើកការចូលប្រើគ្រូ',
  'Live activity ticker': 'របារសកម្មភាពផ្ទាល់',
  'Activity messages': 'សារសកម្មភាព',
  'Activity summary': 'សង្ខេបសកម្មភាព',
  'Next activity': 'សកម្មភាពបន្ទាប់',
  'Dismiss Universe Activity': 'បិទសកម្មភាពសកលលោក',
  'Pause activity rotation': 'ផ្អាកការបង្វិលសកម្មភាព',
  'Resume activity rotation': 'បន្តការបង្វិលសកម្មភាព',
  'Show all universe activity': 'បង្ហាញសកម្មភាពសកលលោកទាំងអស់',
  // Spotlight carousel chrome (slide titles/blurbs are deck content)
  'CMC SPOTLIGHT': 'ការរំលេច CMC',
  'CMC Spotlight': 'ការរំលេច CMC',
  Discover: 'រុករក',
  Explore: 'រុករក',
  'Center spotlight': 'ដាក់ការរំលេចនៅកណ្តាល',
  'Move aside': 'ផ្លាស់ទៅម្ខាង',
  'Minimize Spotlight': 'បង្រួមការរំលេច',
  'Return Spotlight to dock': 'ត្រឡប់ការរំលេចទៅកន្លែងដាក់',
  'Previous spotlight': 'ការរំលេចមុន',
  'Next spotlight': 'ការរំលេចបន្ទាប់',
  'Choose spotlight': 'ជ្រើសរើសការរំលេច',
  'Pause spotlight rotation': 'ផ្អាកការបង្វិលការរំលេច',
  'Resume spotlight rotation': 'បន្តការបង្វិលការរំលេច',
  // Header account menu + flight log (KnowledgeProfile)
  'Your account': 'គណនីរបស់អ្នក',
  '✓ Verified': '✓ បានផ្ទៀងផ្ទាត់',
  'Customize profile card': 'កែសម្រួលកាតប្រវត្តិរូប',
  'Change profile picture': 'ផ្លាស់ប្តូររូបភាពប្រវត្តិរូប',
  'Add a profile picture': 'បន្ថែមរូបភាពប្រវត្តិរូប',
  'Member practice room': 'បន្ទប់អនុវត្តសមាជិក',
  'Simple Mode': 'ទម្រង់សាមញ្ញ',
  'Teacher Tools (Dice, Wheel, Studio)': 'ឧបករណ៍គ្រូ (គ្រាប់ឡៅ កង់ ស្ទូឌីយ៉ូ)',
  'Users & Teacher Verification': 'អ្នកប្រើប្រាស់ និងការផ្ទៀងផ្ទាត់គ្រូ',
  'Confirm account type': 'បញ្ជាក់ប្រភេទគណនី',
  'Sign out': 'ចាកចេញ',
  'Sign up free': 'ចុះឈ្មោះឥតគិតថ្លៃ',
  'Close mobile navigation menu': 'បិទម៉ឺនុយរុករកទូរសព្ទ',
  'Open mobile navigation menu': 'បើកម៉ឺនុយរុករកទូរសព្ទ',
  'Flight log': 'កំណត់ត្រាហោះហើរ',
  'Knowledge Energy': 'ថាមពលចំណេះដឹង',
  'Intelligence Score': 'ពិន្ទុបញ្ញា',
  'Neural Rank': 'ចំណាត់ថ្នាក់ណឺរ៉ូន',
  'Discovery Level': 'កម្រិតរកឃើញ',
  'Event Horizon': 'ព្រំដែនហូរីហ្សុន',
  explored: 'បានរុករក',
  '/ 3 crossings': '/ ៣ ការឆ្លងកាត់',
  'Check in daily, explore new pages, and finish activities. Intelligence Score counts completions, not ability. Progress stays on this browser and does not grant account permissions.':
    'ចុះឈ្មោះចូលប្រចាំថ្ងៃ រុករកទំព័រថ្មី និងបញ្ចប់សកម្មភាព។ ពិន្ទុបញ្ញារាប់ការបញ្ចប់ មិនមែនសមត្ថភាពទេ។ វឌ្ឍនភាពនៅលើកម្មវិធីរុករកនេះ ហើយមិនផ្តល់សិទ្ធិគណនីទេ។',
  Cadet: 'កាដែត',
  Pathfinder: 'អ្នកត្រួសត្រាយ',
  Navigator: 'អ្នករុករកផ្លូវ',
  Scholar: 'អ្នកប្រាជ្ញ',
  Architect: 'ស្ថាបត្យករ',
  Luminary: 'អ្នកមានពន្លឺ',
  // Phase-1 home cockpit chrome
  'CMC · KNOWLEDGE NETWORK': 'CMC · បណ្តាញចំណេះដឹង',
  'THE EDUCATION INTERNET': 'អ៊ីនធឺណិតអប់រំ',
  'A living universe for learning. Navigate standard-aligned pathways, historical archives, and AI-assisted challenges.':
    'សកលលោករស់សម្រាប់ការសិក្សា។ រុករកផ្លូវសិក្សាត្រឹមត្រូវតាមស្តង់ដារ បណ្ណាល័យប្រវត្តិសាស្ត្រ និងការប្រកួតប្រជែងដោយជំនួយ AI។',
  'Explore Galaxy': 'រុករកកាឡាក់ស៊ី',
  'Open the CMC destination catalog': 'បើកកាតាឡុកគោលដៅ CMC',
  'Linked destinations': 'គោលដៅដែលបានភ្ជាប់',
  nodes: 'ថ្នាំង',
  Pathways: 'ផ្លូវសិក្សា',
  tracks: 'ផ្លូវ',
  'Cambodia education': 'ការអប់រំកម្ពុជា',
  'Live news and classroom stories': 'ព័ត៌មានផ្ទាល់ និងរឿងរ៉ាវថ្នាក់រៀន',
  'KHMER HISTORY ARCHIVE': 'បណ្ណាល័យប្រវត្តិសាស្ត្រខ្មែរ',
  'ABOUT CMC': 'អំពី CMC',
  'INTELLIGENCE SYSTEMS': 'ប្រព័ន្ធបញ្ញា',
  'Heritage & Civilization': 'បេតិកភណ្ឌ និងអរិយធម៌',
  'Network Architecture': 'រចនាសម្ព័ន្ធបណ្តាញ',
  'Autonomous Intelligence': 'បញ្ញាស្វ័យប្រវត្តិ',
  'Curriculum Graph': 'ក្រាហ្វកម្មវិធីសិក្សា',
  'Cambodian history collection': 'ការប្រមូលប្រវត្តិសាស្ត្រកម្ពុជា',
  'Features, resources & programs': 'លក្ខណៈពិសេស ធនធាន និងកម្មវិធី',
  'Ask the learning assistant': 'សួរដៃគូសិក្សា AI',
  'Learning & assessment pathways': 'ផ្លូវសិក្សា និងការវាយតម្លៃ',
  LIVE: 'ផ្ទាល់',
  ARCHIVE: 'បណ្ណាល័យ',
  CORE: 'ស្នូល',
  'Explore Cambodia’s history and heritage through the Khmer History Archive and its connected 3D exhibits.':
    'រុករកប្រវត្តិសាស្ត្រ និងបេតិកភណ្ឌកម្ពុជាតាមរយៈបណ្ណាល័យប្រវត្តិសាស្ត្រខ្មែរ និងការតាំងពិព័រណ៍ 3D ដែលភ្ជាប់គ្នា។',
  'Explore the learning tools, classroom resources, programs, and pathways available across the Creative Minds Network.':
    'រុករកឧបករណ៍សិក្សា ធនធានថ្នាក់រៀន កម្មវិធី និងផ្លូវសិក្សាដែលមាននៅទូទាំងបណ្តាញ Creative Minds។',
  'Open the CMC Core to search the network, ask a question, or use its available voice controls.':
    'បើក CMC Core ដើម្បីស្វែងរកក្នុងបណ្តាញ សួរសំណួរ ឬប្រើការគ្រប់គ្រងសំឡេងដែលមាន។',
  'Browse the connected assessment, learning, teacher, and knowledge pathways in the CMC network.':
    'រុករកផ្លូវវាយតម្លៃ ការសិក្សា គ្រូ និងចំណេះដឹងដែលភ្ជាប់គ្នាក្នុងបណ្តាញ CMC។',
  'Open CMC Core': 'បើក CMC Core',
  'Enter destination': 'ចូលគោលដៅ',
  'Destination details': 'ព័ត៌មានលម្អិតគោលដៅ',
  'Ask CMC Core': 'សួរ CMC Core',
  'Galaxy view controls': 'ឧបករណ៍មើលកាឡាក់ស៊ី',
  'Zoom in': 'ពង្រីក',
  'Zoom out': 'បង្រួម',
  'Reset galaxy view': 'កំណត់ទិដ្ឋភាពកាឡាក់ស៊ីឡើងវិញ',
  'CMC NEXUS home cockpit': 'បន្ទប់បញ្ជា CMC NEXUS',
  'Sector overview': 'ទិដ្ឋភាពវិស័យ',
  'Live network telemetry': 'ទូរលេខបណ្តាញផ្ទាល់',
  'Featured CMC network destinations': 'គោលដៅបណ្តាញ CMC ពិសេស',
  // Sphere frame + page bar chrome (SectionDirectory)
  'Explore Creative Minds Network sections': 'រុករកផ្នែកនានានៃបណ្តាញ Creative Minds',
  'Holographic sphere navigation for Creative Minds Network': 'ការរុករកស្វ៊ែរហូឡូក្រាហ្វិកនៃបណ្តាញ Creative Minds',
  'This page': 'ទំព័រនេះ',
  // Simple Mode shell (student-mode): dashboard, navigation, cards,
  // progress, directory, access card, locked views and teacher panel.
  // The Kid Program / GEP & ISEC *labels* stay verbatim (excluded
  // sections); their hints are ordinary chrome and translate.
  'Learning menu': 'ម៉ឺនុយសិក្សា',
  'Student navigation': 'ការរុករកសិស្ស',
  'Close navigation': 'បិទការរុករក',
  'Open navigation': 'បើកការរុករក',
  'Expand navigation': 'ពង្រីកការរុករក',
  'Collapse navigation': 'បង្រួមការរុករក',
  'Learning areas': 'តំបន់សិក្សា',
  Home: 'ទំព័រដើម',
  'All site pages': 'គ្រប់ទំព័រនៃគេហទំព័រ',
  'My Progress': 'វឌ្ឍនភាពរបស់ខ្ញុំ',
  'My progress': 'វឌ្ឍនភាពរបស់ខ្ញុំ',
  Settings: 'ការកំណត់',
  'Simple Mode — a quiet place to learn.': 'ទម្រង់សាមញ្ញ — កន្លែងស្ងប់ស្ងាត់សម្រាប់រៀន។',
  'My Lessons': 'មេរៀនរបស់ខ្ញុំ',
  Assignments: 'កិច្ចការ',
  'My Assignments': 'កិច្ចការរបស់ខ្ញុំ',
  'My assignments': 'កិច្ចការរបស់ខ្ញុំ',
  'Learning Activities': 'សកម្មភាពសិក្សា',
  'Science Laboratory': 'មន្ទីរពិសោធន៍វិទ្យាសាស្ត្រ',
  'Reading Library': 'បណ្ណាល័យអាន',
  'Reading Materials': 'សម្ភារៈអាន',
  Dashboard: 'ផ្ទាំងគ្រប់គ្រង',
  Focus: 'ផ្តោតអារម្មណ៍',
  'Exit Focus Mode': 'ចាកចេញពីរបៀបផ្តោតអារម្មណ៍',
  Back: 'ត្រឡប់ក្រោយ',
  'Focus mode controls': 'ការគ្រប់គ្រងរបៀបផ្តោតអារម្មណ៍',
  'Simple Mode dashboard': 'ផ្ទាំងគ្រប់គ្រងទម្រង់សាមញ្ញ',
  'Star Atlas': 'ផែនទីផ្កាយ',
  'Standard Mode': 'ទម្រង់ស្តង់ដារ',
  'Simple Mode settings': 'ការកំណត់ទម្រង់សាមញ្ញ',
  'Simple Mode settings — teachers only': 'ការកំណត់ទម្រង់សាមញ្ញ — សម្រាប់គ្រូតែប៉ុណ្ណោះ',
  'Simple Mode teacher settings': 'ការកំណត់គ្រូទម្រង់សាមញ្ញ',
  'Hide everything except this activity': 'លាក់អ្វីៗទាំងអស់ លើកលែងតែសកម្មភាពនេះ',
  'Browse the regular-site Star Atlas': 'រកមើលផែនទីផ្កាយនៃគេហទំព័រធម្មតា',
  'Back to the full website': 'ត្រឡប់ទៅគេហទំព័រពេញលេញ',
  'Learning activity': 'សកម្មភាពសិក្សា',
  'Use the Dashboard button above to switch activities.': 'ប្រើប៊ូតុងផ្ទាំងគ្រប់គ្រងខាងលើ ដើម្បីប្ដូរសកម្មភាព។',
  'Welcome to Simple Mode': 'សូមស្វាគមន៍មកកាន់ទម្រង់សាមញ្ញ',
  Welcome: 'សូមស្វាគមន៍',
  'Everything you need for today’s learning — nothing you don’t.': 'អ្វីៗដែលអ្នកត្រូវការសម្រាប់ការសិក្សាថ្ងៃនេះ — គ្មានអ្វីលើសទៀតទេ។',
  'Loading your activity…': 'កំពុងផ្ទុកសកម្មភាពរបស់អ្នក…',
  'Loading…': 'កំពុងផ្ទុក…',
  'Jump back in': 'បន្តពីកន្លែងដែលបានឈប់',
  'Continue learning': 'បន្តការរៀន',
  'Start learning': 'ចាប់ផ្តើមការរៀន',
  'Start your learning journey': 'ចាប់ផ្តើមដំណើរសិក្សារបស់អ្នក',
  'Start Learning': 'ចាប់ផ្តើមរៀន',
  Start: 'ចាប់ផ្តើម',
  Resume: 'បន្ត',
  'Resume Learning': 'បន្តការរៀន',
  'Learn again': 'រៀនម្តងទៀត',
  'Completed — revisit anytime': 'បានបញ្ចប់ — ត្រឡប់មកមើលវិញនៅពេលណាក៏បាន',
  'In progress — pick up where you left off': 'កំពុងរៀន — បន្តពីកន្លែងដែលបានឈប់',
  Completed: 'បានបញ្ចប់',
  'In progress': 'កំពុងធ្វើ',
  'Not started': 'មិនទាន់ចាប់ផ្តើម',
  'Recently opened': 'បានបើកថ្មីៗនេះ',
  Upcoming: 'នឹងមកដល់',
  Review: 'ពិនិត្យឡើងវិញ',
  Open: 'បើក',
  'Everything in one place': 'អ្វីៗគ្រប់យ៉ាងនៅកន្លែងតែមួយ',
  'Learning resources': 'ធនធានសិក្សា',
  'Your learning record': 'កំណត់ត្រាការសិក្សារបស់អ្នក',
  Achievements: 'សមិទ្ធផល',
  'XP earned': 'XP ដែលរកបាន',
  'No achievements yet — finish an activity to earn your first badge.': 'មិនទាន់មានសមិទ្ធផលទេ — បញ្ចប់សកម្មភាពមួយ ដើម្បីទទួលបានសញ្ញាដំបូងរបស់អ្នក។',
  'Progress appears here once you start learning.': 'វឌ្ឍនភាពនឹងបង្ហាញនៅទីនេះ នៅពេលអ្នកចាប់ផ្តើមរៀន។',
  'Sign in to save your learning': 'ចូលគណនីដើម្បីរក្សាការសិក្សារបស់អ្នក',
  'Sign in to keep your streak, scores and assignments together.': 'ចូលគណនីដើម្បីរក្សាខ្សែសង្វាក់ ពិន្ទុ និងកិច្ចការរបស់អ្នករួមគ្នា។',
  'Sign in or create an account': 'ចូលគណនី ឬបង្កើតគណនី',
  'Your teacher has turned assignments off for now.': 'គ្រូរបស់អ្នកបានបិទកិច្ចការជាបណ្ដោះអាសន្ន។',
  'Your teacher has turned this off for now.': 'គ្រូរបស់អ្នកបានបិទវាជាបណ្ដោះអាសន្ន។',
  '— your progress saves automatically.': '— វឌ្ឍនភាពរបស់អ្នកត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិ។',
  'areas explored': 'តំបន់ដែលបានរុករក',
  Level: 'កម្រិត',
  'just now': 'ទើបតែឥឡូវ',
  yesterday: 'ម្សិលមិញ',
  'a while ago': 'យូរមកហើយ',
  'Teachers only · verified staff': 'សម្រាប់គ្រូតែប៉ុណ្ណោះ · បុគ្គលិកដែលបានផ្ទៀងផ្ទាត់',
  'Control the dashboard shortcuts and Focus Mode assignments on this device. The full-site directory and every underlying page still follow each account’s role.': 'គ្រប់គ្រងផ្លូវកាត់ផ្ទាំងគ្រប់គ្រង និងកិច្ចការរបៀបផ្តោតអារម្មណ៍នៅលើឧបករណ៍នេះ។ ថតទំព័រទូទាំងគេហទំព័រ និងគ្រប់ទំព័រមូលដ្ឋាននៅតែធ្វើតាមតួនាទីនៃគណនីនីមួយៗ។',
  'Regular site · your privileges': 'គេហទំព័រធម្មតា · សិទ្ធិរបស់អ្នក',
  'No destinations are available for this account status.': 'គ្មានគោលដៅណាមួយសម្រាប់ស្ថានភាពគណនីនេះទេ។',
  Public: 'សាធារណៈ',
  Members: 'សមាជិក',
  Teachers: 'គ្រូ',
  Admin: 'អ្នកគ្រប់គ្រង',
  'Your access': 'សិទ្ធិរបស់អ្នក',
  'Account & privileges': 'គណនី និងសិទ្ធិ',
  'Browse all site pages': 'រកមើលគ្រប់ទំព័រនៃគេហទំព័រ',
  'Administrator access': 'សិទ្ធិអ្នកគ្រប់គ្រង',
  'Full regular-site access, including admin-only areas.': 'សិទ្ធិពេញលេញលើគេហទំព័រធម្មតា រួមទាំងតំបន់អ្នកគ្រប់គ្រងតែប៉ុណ្ណោះ។',
  'All student and teacher content': 'មាតិកាសិស្ស និងគ្រូទាំងអស់',
  'Teacher tools and downloads': 'ឧបករណ៍គ្រូ និងការទាញយក',
  'Admin user and teacher management': 'ការគ្រប់គ្រងអ្នកប្រើប្រាស់ និងគ្រូដោយអ្នកគ្រប់គ្រង',
  'Verified Teacher': 'គ្រូដែលបានផ្ទៀងផ្ទាត់',
  'Verified teacher access': 'សិទ្ធិគ្រូដែលបានផ្ទៀងផ្ទាត់',
  'The same non-admin teacher privileges as Standard Mode.': 'សិទ្ធិគ្រូក្រៅពីអ្នកគ្រប់គ្រង ដូចគ្នានឹងទម្រង់ស្តង់ដារ។',
  'All student and general-user content': 'មាតិកាសិស្ស និងអ្នកប្រើទូទៅទាំងអស់',
  'Teacher tools, planner and class workspaces': 'ឧបករណ៍គ្រូ ផែនការ និងកន្លែងធ្វើការថ្នាក់រៀន',
  'Teacher answer keys and downloads': 'កូនសោចម្លើយគ្រូ និងការទាញយក',
  'Teacher · Pending': 'គ្រូ · កំពុងរង់ចាំការផ្ទៀងផ្ទាត់',
  'Teacher verification pending': 'ការផ្ទៀងផ្ទាត់គ្រូកំពុងរង់ចាំ',
  'Teacher accounts have no platform access until they are verified.': 'គណនីគ្រូមិនអាចប្រើវេទិកាបានទេ រហូតទាល់តែត្រូវបានផ្ទៀងផ្ទាត់។',
  'Verification is required before using the platform': 'ត្រូវការការផ្ទៀងផ្ទាត់មុនពេលប្រើវេទិកា',
  'Teacher · Revoked': 'គ្រូ · ត្រូវបានដកហូត',
  'Teacher access revoked': 'សិទ្ធិគ្រូត្រូវបានដកហូត',
  'Teacher privileges were revoked; the account keeps its remaining student/general-user access.': 'សិទ្ធិគ្រូត្រូវបានដកហូត; គណនីនៅតែរក្សាសិទ្ធិសិស្ស/អ្នកប្រើទូទៅដែលនៅសល់។',
  'Student/general-user content remains available': 'មាតិកាសិស្ស/អ្នកប្រើទូទៅនៅតែមានឱ្យប្រើ',
  'Teacher-only and admin areas remain locked': 'តំបន់គ្រូតែប៉ុណ្ណោះ និងតំបន់អ្នកគ្រប់គ្រងនៅតែចាក់សោ',
  Unverified: 'មិនទាន់ផ្ទៀងផ្ទាត់',
  'Email verification required': 'ត្រូវការការផ្ទៀងផ្ទាត់អ៊ីមែល',
  'Verify your email before using account-restricted content.': 'ផ្ទៀងផ្ទាត់អ៊ីមែលរបស់អ្នកមុនពេលប្រើមាតិកាដែលត្រូវការគណនី។',
  'Public guest sampling remains available': 'ការសាកល្បងភ្ញៀវសាធារណៈនៅតែមានឱ្យប្រើ',
  'Account content and downloads require verification': 'មាតិកាគណនី និងការទាញយកត្រូវការការផ្ទៀងផ្ទាត់',
  User: 'អ្នកប្រើ',
  Student: 'សិស្ស',
  'General user access': 'សិទ្ធិអ្នកប្រើទូទៅ',
  'Student access': 'សិទ្ធិសិស្ស',
  'General users have the same privileges as student accounts on the main site.': 'អ្នកប្រើទូទៅមានសិទ្ធិដូចគ្នានឹងគណនីសិស្សនៅលើគេហទំព័រចម្បង។',
  'Student-accessible content and student-copy downloads are available.': 'មាតិកាសម្រាប់សិស្ស និងការទាញយកចម្លងសម្រាប់សិស្សមានឱ្យប្រើ។',
  'Full games, practice tests and student worksheets': 'ហ្គេមពេញលេញ ការប្រឡងអនុវត្ត និងសន្លឹកកិច្ចការសិស្ស',
  'Student-copy downloads': 'ការទាញយកចម្លងសម្រាប់សិស្ស',
  Guest: 'ភ្ញៀវ',
  'Guest sampling': 'ការសាកល្បងសម្រាប់ភ្ញៀវ',
  'Guests can sample selected games and browse public pages; downloads require an account.': 'ភ្ញៀវអាចសាកល្បងហ្គេមដែលបានជ្រើសរើស និងរកមើលទំព័រសាធារណៈបាន; ការទាញយកត្រូវការគណនី។',
  'Limited game samples and public content': 'គំរូហ្គេមមានកម្រិត និងមាតិកាសាធារណៈ',
  'No downloads': 'មិនអាចទាញយកបាន',
  'Sign in for full student access': 'ចូលគណនីដើម្បីទទួលបានសិទ្ធិសិស្សពេញលេញ',
  'Page unavailable in Simple Mode': 'ទំព័រនេះមិនមាននៅក្នុងទម្រង់សាមញ្ញទេ',
  'This destination is not available in the current interface. Return to Standard Mode or choose another page.': 'គោលដៅនេះមិនមាននៅក្នុងចំណុចប្រទាក់បច្ចុប្បន្នទេ។ ត្រូវត្រឡប់ទៅទម្រង់ស្តង់ដារ ឬជ្រើសរើសទំព័រផ្សេង។',
  'Teacher accounts have no platform access until their email or admin approval is verified.': 'គណនីគ្រូមិនអាចប្រើវេទិកាបានទេ រហូតទាល់តែអ៊ីមែល ឬការអនុម័តដោយអ្នកគ្រប់គ្រងត្រូវបានផ្ទៀងផ្ទាត់។',
  'Teacher access was revoked': 'សិទ្ធិគ្រូត្រូវបានដកហូត',
  'Your teacher privileges were revoked. Student/general-user content and the existing account rules remain unchanged.': 'សិទ្ធិគ្រូរបស់អ្នកត្រូវបានដកហូត។ មាតិកាសិស្ស/អ្នកប្រើទូទៅ និងច្បាប់គណនីដែលមានស្រាប់នៅដដែល។',
  'Admin access required': 'ត្រូវការសិទ្ធិអ្នកគ្រប់គ្រង',
  'This area is restricted to site administrators. No admin content has been rendered for your account.': 'តំបន់នេះត្រូវបានកម្រិតសម្រាប់តែអ្នកគ្រប់គ្រងគេហទំព័រប៉ុណ្ណោះ។ គ្មានមាតិកាអ្នកគ្រប់គ្រងត្រូវបានបង្ហាញសម្រាប់គណនីរបស់អ្នកទេ។',
  'Verified teacher access required': 'ត្រូវការសិទ្ធិគ្រូដែលបានផ្ទៀងផ្ទាត់',
  'Your general-user account has the same privileges as a student account on the main site. Teacher-only areas stay locked.': 'គណនីអ្នកប្រើទូទៅរបស់អ្នកមានសិទ្ធិដូចគ្នានឹងគណនីសិស្សនៅលើគេហទំព័រចម្បង។ តំបន់គ្រូតែប៉ុណ្ណោះនៅតែចាក់សោ។',
  'Your current account keeps student-accessible content and downloads; verified teacher areas stay locked.': 'គណនីបច្ចុប្បន្នរបស់អ្នកនៅតែរក្សាមាតិកាសម្រាប់សិស្ស និងការទាញយកបាន; តំបន់គ្រូដែលបានផ្ទៀងផ្ទាត់នៅតែចាក់សោ។',
  'Sign in with a verified teacher account to open this teacher-only area.': 'ចូលគណនីដោយគណនីគ្រូដែលបានផ្ទៀងផ្ទាត់ ដើម្បីបើកតំបន់គ្រូតែប៉ុណ្ណោះនេះ។',
  'Admin only': 'អ្នកគ្រប់គ្រងតែប៉ុណ្ណោះ',
  'Teacher only': 'គ្រូតែប៉ុណ្ណោះ',
  'View account / sign in': 'មើលគណនី / ចូលគណនី',
  'Choose what students see in Simple Mode on this device. Access to the full pages still follows each student’s account — this never unlocks teacher-only areas.': 'ជ្រើសរើសអ្វីដែលសិស្សឃើញនៅក្នុងទម្រង់សាមញ្ញនៅលើឧបករណ៍នេះ។ ការចូលទៅទំព័រពេញលេញនៅតែធ្វើតាមគណនីរបស់សិស្សម្នាក់ៗ — វាមិនដែលដោះសោតំបន់គ្រូតែប៉ុណ្ណោះឡើយ។',
  'Dashboard card students can open': 'កាតផ្ទាំងគ្រប់គ្រងដែលសិស្សអាចបើកបាន',
  'Focus Mode for assigned activities': 'របៀបផ្តោតអារម្មណ៍សម្រាប់សកម្មភាពដែលបានកំណត់',
  'Open these straight in Focus Mode — nothing else on screen': 'បើកទាំងនេះត្រង់ទៅក្នុងរបៀបផ្តោតអារម្មណ៍ — គ្មានអ្វីផ្សេងទៀតនៅលើអេក្រង់ទេ',
  'Save settings': 'រក្សាទុកការកំណត់',
  'Monitor in Standard Mode': 'តាមដាននៅក្នុងទម្រង់ស្តង់ដារ',
  "Monitor results with the standard site's teacher dashboards": 'តាមដានលទ្ធផលជាមួយផ្ទាំងគ្រប់គ្រងគ្រូនៃគេហទំព័រធម្មតា',
  'Saved. Students see the new selection right away.': 'បានរក្សាទុក។ សិស្សឃើញការជ្រើសរើសថ្មីភ្លាមៗ។',
  'Grade pathways and class materials for your program.': 'ផ្លូវសិក្សាតាមថ្នាក់ និងសម្ភារៈថ្នាក់រៀនសម្រាប់កម្មវិធីរបស់អ្នក។',
  'Assessments and homework shared with your class.': 'ការវាយតម្លៃ និងកិច្ចការផ្ទះដែលបានចែករំលែកជាមួយថ្នាក់របស់អ្នក។',
  'Games that build vocabulary, grammar and memory.': 'ហ្គេមដែលពង្រឹងពាក្យ វេយ្យាករណ៍ និងការចងចាំ។',
  'Experiments and interactive science exhibits.': 'ការពិសោធន៍ និងការតាំងបង្ហាញវិទ្យាសាស្ត្របែបអន្តរកម្ម។',
  'The reading room, books and printable handouts.': 'បន្ទប់អាន សៀវភៅ និងសន្លឹកបោះពុម្ពសម្រាប់ចែកជូន។',
  'Worksheets and homework by grade': 'សន្លឹកកិច្ចការ និងកិច្ចការផ្ទះតាមថ្នាក់',
  'World Class book and ISEC drills': 'សៀវភៅ World Class និងលំហាត់ ISEC',
  'Assessment packs with instant scoring': 'ឈុតវាយតម្លៃដែលដាក់ពិន្ទុភ្លាមៗ',
  'The full 4-section practice exam': 'ការប្រឡងអនុវត្តពេញលេញ ៤ ផ្នែក',
  'A short timed practice set': 'ឈុតអនុវត្តខ្លីដែលកំណត់ពេល',
  'Eight short curriculum games': 'ហ្គេមកម្មវិធីសិក្សាខ្លីៗចំនួន ៨',
  'Arcade games for logic and reflexes': 'ហ្គេមអាកាដសម្រាប់តក្កវិជ្ជា និងប្រតិកម្មរហ័ស',
  'Science lab': 'មន្ទីរពិសោធន៍វិទ្យាសាស្ត្រ',
  'Experiments and 3D studios': 'ការពិសោធន៍ និងស្ទូឌីយោ 3D',
  'Virtual science laboratory': 'មន្ទីរពិសោធន៍វិទ្យាសាស្ត្រនិមិត្ត',
  'Hands-on simulated lab': 'មន្ទីរពិសោធន៍ក្លែងធ្វើបែបជាក់ស្តែង',
  'Books with interactive workbooks': 'សៀវភៅជាមួយសៀវភៅលំហាត់អន្តរកម្ម',
  'Printable handouts and packs': 'សន្លឹកបោះពុម្ព និងឈុតសម្ភារៈ',
  // Simple Mode progress: level titles, achievements and stat fragments
  Visitor: 'អ្នកទស្សនា',
  Explorer: 'អ្នករុករក',
  Regular: 'អ្នកប្រើជាទៀងទាត់',
  Teacher: 'គ្រូ',
  Mentor: 'អ្នកណែនាំ',
  'day streak': 'ថ្ងៃជាប់គ្នា',
  '-day streak': ' ថ្ងៃជាប់គ្នា',
  'activities completed': 'សកម្មភាពដែលបានបញ្ចប់',
  '· top level reached': '· បានដល់កម្រិតខ្ពស់បំផុត',
  'Show recent achievements only': 'បង្ហាញតែសមិទ្ធផលថ្មីៗ',
  'First step': 'ជំហានដំបូង',
  'Open your first page': 'បើកទំព័រដំបូងរបស់អ្នក',
  'Open 5 different pages': 'បើកទំព័រផ្សេងៗគ្នាចំនួន ៥',
  Cartographer: 'អ្នកគូផែនទី',
  'Open 12 different pages': 'បើកទំព័រផ្សេងៗគ្នាចំនួន ១២',
  'Warming up': 'កំពុងឡើងកំដៅ',
  'Visit 3 days in a row': 'ចូលមើល ៣ ថ្ងៃជាប់គ្នា',
  'Week strong': 'រឹងមាំពេញមួយសប្ដាហ៍',
  'Visit 7 days in a row': 'ចូលមើល ៧ ថ្ងៃជាប់គ្នា',
  'Getting real': 'ចូលដល់ខ្លឹមសារហើយ',
  'Collect 100 Knowledge Energy': 'ប្រមូលថាមពលចំណេះដឹង ១០០',
  'Beyond the Event Horizon': 'ហួសពីព្រំដែនហូរីហ្សុន',
  'Cross all three black holes on the Event Horizon expedition': 'ឆ្លងរន្ធខ្មៅទាំងបីក្នុងបេសកកម្មព្រំដែនហូរីហ្សុន',
  'Deep in it': 'ចូលជ្រៅហើយ',
  'Collect 500 Knowledge Energy': 'ប្រមូលថាមពលចំណេះដឹង ៥០០',
  // Simple Mode directory (All site pages) group headings + intro
  News: 'ព័ត៌មាន',
  'Tests & practice': 'ការធ្វើតេស្ត និងការអនុវត្ត',
  'Programs & materials': 'កម្មវិធី និងសម្ភារៈ',
  'The same destinations as Standard Mode, filtered by your account. Public and member pages keep their existing sign-in and download rules.':
    'គោលដៅដូចគ្នានឹងទម្រង់ស្តង់ដារ ដែលបានត្រងតាមគណនីរបស់អ្នក។ ទំព័រសាធារណៈ និងសមាជិកនៅតែរក្សាច្បាប់ចូលគណនី និងការទាញយកដដែល។',
};

const KM_MAP = new Map<string, string>(Object.entries(SITE_KM_DICTIONARY));

/** Relative-time phrases built by Simple Mode's relativeTime() helper. */
function kmRelativeTime(phrase: string): string | undefined {
  const exact = KM_MAP.get(phrase);
  if (exact !== undefined) return exact;
  let m = /^(\d+) min ago$/.exec(phrase);
  if (m) return `${m[1]} នាទីមុន`;
  m = /^(\d+) h ago$/.exec(phrase);
  if (m) return `${m[1]} ម៉ោងមុន`;
  m = /^(\d+) days ago$/.exec(phrase);
  if (m) return `${m[1]} ថ្ងៃមុន`;
  return undefined;
}

type KmPattern = (normalized: string) => string | undefined;

/**
 * Anchored whole-string patterns for dynamic chrome whose fixed wording
 * wraps an interpolated value (a first name, a count, a relative time).
 * Exact dictionary hits always win; a pattern may decline by returning
 * undefined, leaving the English untouched.
 */
const KM_PATTERNS: readonly KmPattern[] = [
  (s) => {
    const m = /^Welcome back(, .+)?$/.exec(s);
    return m ? `សូមស្វាគមន៍ត្រឡប់មកវិញ${m[1] ?? ''}` : undefined;
  },
  (s) => {
    const m = /^(\d+)-day streak$/.exec(s);
    return m ? `${m[1]} ថ្ងៃជាប់គ្នា` : undefined;
  },
  (s) => {
    const m = /^· Last opened (.+)$/.exec(s);
    if (!m) return undefined;
    const rel = kmRelativeTime(m[1]);
    return rel ? `· បានបើកចុងក្រោយ ${rel}` : undefined;
  },
  (s) => {
    const m = /^· (.+)$/.exec(s);
    if (!m) return undefined;
    const rel = kmRelativeTime(m[1]);
    return rel ? `· ${rel}` : undefined;
  },
  (s) => {
    const m = /^Continue learning: (.+)$/.exec(s);
    return m ? `បន្តការរៀន៖ ${m[1]}` : undefined;
  },
  (s) => {
    const m = /^Level (\d+) progress$/.exec(s);
    return m ? `កម្រិត ${m[1]} វឌ្ឍនភាព` : undefined;
  },
  (s) => {
    const m = /^(.+) — your teacher has turned this off for now$/.exec(s);
    return m ? `${KM_MAP.get(m[1]) ?? m[1]} — គ្រូរបស់អ្នកបានបិទវាជាបណ្ដោះអាសន្ន` : undefined;
  },
  (s) => {
    const m = /^(.+) available to students$/.exec(s);
    return m ? `${KM_MAP.get(m[1]) ?? m[1]} មានសម្រាប់សិស្ស` : undefined;
  },
  (s) => {
    const m = /^(.+) destinations$/.exec(s);
    return m ? `${KM_MAP.get(m[1]) ?? m[1]} គោលដៅ` : undefined;
  },
  (s) => {
    const m = /^· next level at (\d+) XP$/.exec(s);
    return m ? `· កម្រិតបន្ទាប់នៅ ${m[1]} XP` : undefined;
  },
  (s) => {
    const m = /^View all achievements \((\d+)\)$/.exec(s);
    return m ? `មើលសមិទ្ធផលទាំងអស់ (${m[1]})` : undefined;
  },
];

function translateNormalized(normalized: string): string | undefined {
  const exact = KM_MAP.get(normalized);
  if (exact !== undefined) return exact;
  for (const pattern of KM_PATTERNS) {
    const translated = pattern(normalized);
    if (translated !== undefined) return translated;
  }
  return undefined;
}
const ATTR_NAMES = ['aria-label', 'title', 'placeholder'] as const;
const SKIP_SELECTOR =
  'script, style, noscript, svg, template, [aria-hidden="true"], [contenteditable="true"], [data-en][data-kh], input, textarea, select';

const ownText = new WeakMap<Text, string>();
const renderedText = new WeakMap<Text, string>();
const ownAttrs = new WeakMap<Element, Map<string, string>>();
const renderedAttrs = new WeakMap<Element, Map<string, string>>();

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function skipNode(node: Node): boolean {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return !element || !!element.closest(SKIP_SELECTOR);
}

function paddedReplacement(original: string, replacement: string): string {
  const match = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
  return `${match?.[1] ?? ''}${replacement}${match?.[3] ?? ''}`;
}

function applyTextNode(node: Node, lang: SiteLang): void {
  if (node.nodeType !== Node.TEXT_NODE || skipNode(node)) return;
  const textNode = node as Text;
  const value = textNode.nodeValue ?? '';
  if (lang === 'km') {
    if (renderedText.get(textNode) === value) return;
    const pair = translateNormalized(normalize(value));
    if (!pair) return;
    ownText.set(textNode, value);
    const translated = paddedReplacement(value, pair);
    textNode.nodeValue = translated;
    renderedText.set(textNode, translated);
    return;
  }
  const rendered = renderedText.get(textNode);
  if (rendered !== undefined && rendered === value && ownText.has(textNode)) {
    textNode.nodeValue = ownText.get(textNode) as string;
  }
  renderedText.delete(textNode);
}

function applyAttribute(element: Element, attribute: string, lang: SiteLang): void {
  if (skipNode(element) || !element.hasAttribute(attribute)) return;
  const value = element.getAttribute(attribute) ?? '';
  let saved = ownAttrs.get(element);
  let rendered = renderedAttrs.get(element);
  if (!saved) { saved = new Map(); ownAttrs.set(element, saved); }
  if (!rendered) { rendered = new Map(); renderedAttrs.set(element, rendered); }
  if (lang === 'km') {
    if (rendered.get(attribute) === value) return;
    const pair = translateNormalized(normalize(value));
    if (!pair) return;
    saved.set(attribute, value);
    element.setAttribute(attribute, pair);
    rendered.set(attribute, pair);
    return;
  }
  if (rendered.get(attribute) === value && saved.has(attribute)) {
    element.setAttribute(attribute, saved.get(attribute) as string);
  }
  rendered.delete(attribute);
}

/** Apply (or restore) the dictionary across the current document. */
export function applySiteLanguage(lang: SiteLang): void {
  if (typeof document === 'undefined' || !document.body) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) applyTextNode(walker.currentNode, lang);
  document.body.querySelectorAll('*').forEach((element) => {
    for (const attribute of ATTR_NAMES) applyAttribute(element, attribute, lang);
  });
  document.documentElement.lang = lang;
  document.body.classList.toggle('cmc-lang-km', lang === 'km');
}

/**
 * Re-apply as React re-renders (debounced). Writes settle immediately:
 * already-rendered nodes are recognised and skipped, so no loop forms.
 */
export function observeSiteLanguage(onMutate: () => void): () => void {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) {
    return () => {};
  }
  let timer: number | undefined;
  const observer = new MutationObserver(() => {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = window.setTimeout(onMutate, 150);
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => {
    observer.disconnect();
    if (timer !== undefined) window.clearTimeout(timer);
  };
}

export function getStoredSiteLang(): SiteLang {
  try {
    return window.localStorage.getItem(SITE_LANG_STORAGE_KEY) === 'km' ? 'km' : 'en';
  } catch {
    return 'en';
  }
}

export function setStoredSiteLang(lang: SiteLang): void {
  try {
    window.localStorage.setItem(SITE_LANG_STORAGE_KEY, lang);
  } catch { /* private mode — session-only choice */ }
  try {
    window.dispatchEvent(new CustomEvent(LANG_CHANGE_EVENT, { detail: lang }));
  } catch { /* non-DOM environment */ }
}

/** Language state synced across tabs (storage event) and same-tab toggles. */
export function useSiteLangState(): readonly [SiteLang, (lang: SiteLang) => void] {
  const [lang, setLangState] = useState<SiteLang>(() => getStoredSiteLang());
  useEffect(() => {
    const sync = () => setLangState(getStoredSiteLang());
    const onStorage = (event: StorageEvent) => {
      if (event.key === SITE_LANG_STORAGE_KEY || event.key === null) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(LANG_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(LANG_CHANGE_EVENT, sync);
    };
  }, []);
  const setLang = (next: SiteLang) => {
    setStoredSiteLang(next);
    setLangState(next);
  };
  return [lang, setLang] as const;
}
