import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Cookie,
  Mail,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { openCookieSettings } from '../components/common/CookieConsentBanner';

interface TextPart {
  text: string;
  linkTo?: string;
  href?: string;
  actionCookieSettings?: boolean;
  strong?: boolean;
}

interface SectionBlock {
  number?: string;
  heading: string;
  paragraphs?: (string | TextPart[])[];
  bullets?: (string | TextPart[])[];
  table?: {
    headers: string[];
    rows: (string | { text: string; linkTo?: string; href?: string })[][];
  };
  callout?: string;
}

interface PolicyDocumentConfig {
  slug: string;
  categoryBadge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: SectionBlock[];
}

const policyDocuments: Record<string, PolicyDocumentConfig> = {
  'terms-of-use': {
    slug: 'terms-of-use',
    categoryBadge: 'Legal Terms',
    title: 'Terms of Use',
    subtitle:
      'Conditions governing your use of www.bigxsports360.com and its subdomains, including news.bigxsports360.com.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'Agreement',
        paragraphs: [
          [
            { text: 'These Terms of Use (“Terms”) apply to your use of www.bigxsports360.com and its subdomains, including news.bigxsports360.com (the “Site”), operated by BIGX SPORTS 360 (“BIGX”, “we”, “us”). By using the Site, you agree to these Terms and to our ' },
            { text: 'Privacy Policy', linkTo: '/privacy-policy' },
            { text: ', ' },
            { text: 'Cookie Policy', linkTo: '/cookie-policy' },
            { text: ' and ' },
            { text: 'Disclaimer', linkTo: '/disclaimer' },
            { text: ', which form part of them. If you do not agree, please do not use the Site.' },
          ],
        ],
      },
      {
        number: '02',
        heading: 'What the Site offers',
        paragraphs: [
          'The Site provides sports news, live scores, scorecards, statistics, fixtures, match previews and reviews, analysis, opinion and videos, with a focus on cricket. News articles are researched, written and edited by our own team. The Site is free to use and does not require an account.',
        ],
      },
      {
        number: '03',
        heading: 'Who may use the Site',
        paragraphs: [
          'The Site is for a general audience. If you are under 18, please use the Site with the involvement of a parent or guardian.',
        ],
      },
      {
        number: '04',
        heading: 'How you may use our content',
        paragraphs: [
          'You may view and read the Site for your own personal, non-commercial use, and share links to our pages on social media or by message. You may quote a short extract of an article if you credit BIGX SPORTS 360 and link to the original page.',
          'Without our written permission, you may not:',
        ],
        bullets: [
          'copy, republish, sell, license or redistribute our articles, graphics, videos or other content;',
          'copy, store or redistribute live scores, statistics or other data from the Site, in bulk or as a feed;',
          'use bots, scrapers, crawlers or similar tools to extract content or data (search engines indexing the Site in line with our robots.txt are allowed);',
          'frame the Site or present our content as if it were yours; or',
          'use our content or data to train artificial intelligence models or build competing services.',
        ],
      },
      {
        number: '05',
        heading: 'Live scores and sports data',
        paragraphs: [
          'Live scores, statistics, schedules and similar data on the Site come from third-party data providers and official sources. Data can be delayed, incomplete or occasionally wrong, and may be corrected after it first appears. We do not guarantee the accuracy, completeness or timeliness of any data. Please check official sources before relying on it for any important decision.',
        ],
      },
      {
        number: '06',
        heading: 'Analysis, predictions and AI-assisted insights',
        paragraphs: [
          'Match analysis, predictions, ratings and similar content are the editorial opinion of BIGX, based on information available at the time. They are not guarantees of any outcome. Some insights are prepared with the help of artificial intelligence tools; these are labelled and reviewed by our team, but may still contain errors.',
        ],
      },
      {
        number: '07',
        heading: 'No betting or real-money gaming',
        paragraphs: [
          'BIGX does not offer, accept, facilitate or promote betting, gambling, real-money fantasy sports or any other online money game. The Site does not display betting odds. You must not use any content or data from the Site for betting, gambling or real-money gaming, or to operate or promote such a service.',
        ],
      },
      {
        number: '08',
        heading: 'Rules of conduct',
        paragraphs: ['You agree not to:'],
        bullets: [
          'use the Site for any unlawful purpose or in breach of these Terms;',
          'attempt to gain unauthorised access to the Site, its servers or any connected system;',
          'upload or transmit viruses or any harmful code;',
          'interfere with, overload or disrupt the Site or its security features;',
          'impersonate BIGX or falsely claim to be connected with us; or',
          'use the Site to harass, defame or harm any person.',
        ],
      },
      {
        number: '09',
        heading: 'Our intellectual property',
        paragraphs: [
          'The BIGX SPORTS 360 name, logo, website design, original articles, graphics, videos and other original content are the property of BIGX SPORTS 360 and are protected by copyright and other laws. You may not use our name or logo without our written permission.',
          [
            { text: 'Third-party names, logos, trademarks, photographs and footage belong to their respective owners. Their appearance on the Site does not imply any affiliation with or endorsement by them. Details of how we handle third-party content are in our ' },
            { text: 'Copyright & Takedown Policy', linkTo: '/copyright-policy' },
            { text: '.' },
          ],
        ],
      },
      {
        number: '10',
        heading: 'Third-party links and embedded content',
        paragraphs: [
          'The Site contains links to other websites and embedded content from YouTube, Instagram, X and similar platforms. We do not control that content and are not responsible for it, its availability or its owners’ privacy practices.',
        ],
      },
      {
        number: '11',
        heading: 'Availability of the Site',
        paragraphs: [
          'We provide the Site “as is” and “as available”. We may change, suspend or discontinue any part of the Site at any time, including for maintenance, and do not promise that it will always be available, uninterrupted or error-free.',
        ],
      },
      {
        number: '12',
        heading: 'Limitation of liability',
        paragraphs: [
          'To the fullest extent permitted by law, BIGX will not be liable for any indirect, incidental, special or consequential loss, or for any loss of profit, data or opportunity, arising from your use of, or inability to use, the Site. This includes any loss arising from reliance on scores, data, analysis or predictions, and any loss connected with betting or gaming decisions. As the Site is free to use, our total liability to you for any claim will not exceed the amount, if any, you paid us to use the Site. Nothing in these Terms excludes liability that cannot be excluded under applicable law.',
        ],
      },
      {
        number: '13',
        heading: 'Indemnity',
        paragraphs: [
          'You agree to compensate BIGX for any loss, claim or expense, including reasonable legal costs, arising from your breach of these Terms or your misuse of the Site.',
        ],
      },
      {
        number: '14',
        heading: 'Suspension of access',
        paragraphs: [
          'We may block or restrict access to the Site for anyone who breaches these Terms or misuses the Site, without notice.',
        ],
      },
      {
        number: '15',
        heading: 'Changes to these Terms',
        paragraphs: [
          'We may update these Terms from time to time. The “Last updated” date shows the current version. Continuing to use the Site after a change means you accept the updated Terms.',
        ],
      },
      {
        number: '16',
        heading: 'Governing law and jurisdiction',
        paragraphs: [
          'These Terms are governed by the laws of India. The courts at New Delhi, India, have exclusive jurisdiction over any dispute arising from these Terms or your use of the Site.',
        ],
      },
      {
        number: '17',
        heading: 'General',
        paragraphs: [
          'If any part of these Terms is found unenforceable, the rest remains in effect. Our failure to enforce a right is not a waiver of it. These Terms, together with the policies referred to in them, are the entire agreement between you and BIGX about the Site.',
        ],
      },
      {
        number: '18',
        heading: 'Contact',
        paragraphs: [
          [
            { text: 'Questions about these Terms: ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com' },
            { text: '. Complaints: see our ' },
            { text: 'Grievance Redressal', linkTo: '/grievance-redressal' },
            { text: ' page.' },
          ],
        ],
      },
    ],
  },

  'cookie-policy': {
    slug: 'cookie-policy',
    categoryBadge: 'Cookies & Consent',
    title: 'Cookie Policy',
    subtitle:
      'Details about the cookies we use on www.bigxsports360.com and news.bigxsports360.com, and how you control consent.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'What cookies are',
        paragraphs: [
          'Cookies are small text files a website stores on your device. Similar technologies, such as local storage, work in the same way. They let a site remember your choices, stay secure and understand how it is used.',
        ],
      },
      {
        number: '02',
        heading: 'How BIGX uses cookies',
        paragraphs: [
          'We keep cookies to a minimum and do not use them for advertising.',
        ],
        table: {
          headers: ['Category', 'Cookie or technology', 'Set by', 'Purpose', 'Duration', 'Needs your consent?'],
          rows: [
            [
              'Strictly necessary',
              'bxs_admin_session',
              'BIGX',
              'Keeps authorised team members securely signed in to manage the Site. Never set for readers.',
              'Up to 8 hours (15 min idle timeout)',
              'No',
            ],
            [
              'Functional',
              'bxs_preferences',
              'BIGX',
              'Remembers settings you choose, such as theme and language, and your cookie choice.',
              '12 months',
              'No; set only to remember a choice you make',
            ],
            [
              'Analytics',
              '_ga',
              'Google Analytics',
              'Distinguishes visitors with a random identifier.',
              '2 years',
              'Yes',
            ],
            [
              'Analytics',
              '_ga_<ID>',
              'Google Analytics',
              'Keeps track of a visit (session).',
              '2 years',
              'Yes',
            ],
            [
              'Third-party embeds',
              'Cookies set by YouTube, Instagram or X',
              'Those platforms',
              'Play videos and show posts; the platforms may use them for their own purposes.',
              'Set by each platform',
              'Loaded only when the embedded content loads',
            ],
          ],
        },
      },
      {
        number: '03',
        heading: 'Your choices',
        paragraphs: [
          'Only members of our team who sign in to manage the Site receive login cookies. Readers never need to sign in and never receive them. We do not use any other cookies on the Site.',
        ],
        bullets: [
          [
            { text: 'Consent banner. ', strong: true },
            { text: 'On your first visit, a banner asks whether you accept analytics cookies. You can accept or reject with one click. Google Analytics runs only if you accept.' },
          ],
          [
            { text: 'Change your mind at any time. ', strong: true },
            { text: 'Use the ' },
            { text: 'Cookie Settings', actionCookieSettings: true },
            { text: ' link in the footer of any page.' },
          ],
          [
            { text: 'Embedded content. ', strong: true },
            { text: 'YouTube videos use YouTube’s privacy-enhanced mode (youtube-nocookie.com), which avoids setting YouTube cookies until you play a video. Instagram and X posts may set cookies when they load.' },
          ],
          [
            { text: 'Browser settings. ', strong: true },
            { text: 'You can block or delete cookies in your browser. Blocking strictly necessary cookies may stop parts of the Site working.' },
          ],
          [
            { text: 'Google Analytics opt-out. ', strong: true },
            { text: 'You can also install Google’s opt-out browser add-on from ' },
            { text: 'tools.google.com/dlpage/gaoptout', href: 'https://tools.google.com/dlpage/gaoptout' },
            { text: '.' },
          ],
        ],
      },
      {
        number: '04',
        heading: 'Changes',
        paragraphs: [
          'If we add new cookies or tools, such as advertising technology, we will update this policy first and ask for your consent where needed.',
        ],
      },
      {
        number: '05',
        heading: 'Contact',
        paragraphs: [
          [
            { text: 'Questions: ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com' },
            { text: '. More about how we handle personal data: see our ' },
            { text: 'Privacy Policy', linkTo: '/privacy-policy' },
            { text: '.' },
          ],
        ],
      },
    ],
  },

  disclaimer: {
    slug: 'disclaimer',
    categoryBadge: 'General Notice',
    title: 'Disclaimer',
    subtitle:
      'Important disclosures regarding sports information, live match data, AI-assisted content, and independence.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'General information only',
        paragraphs: [
          'Content on BIGX SPORTS 360 is published for general information and entertainment about sport. It is not professional, financial, legal or betting advice.',
        ],
      },
      {
        number: '02',
        heading: 'Live scores and data',
        paragraphs: [
          'Live scores, scorecards, statistics, schedules and player information come from third-party data providers and official sources. They can be delayed, incomplete or occasionally inaccurate, and may change after a match as official records are updated. For anything important, please confirm with the official board, league or tournament source. BIGX is not responsible for any loss caused by errors or delays in data.',
        ],
      },
      {
        number: '03',
        heading: 'Analysis, predictions and opinion',
        paragraphs: [
          'Previews, predictions, player ratings, “who wins” content and other analysis reflect the opinion of BIGX at the time of publication. They are clearly labelled as analysis or prediction and are never guarantees of a result. Sport is unpredictable.',
        ],
      },
      {
        number: '04',
        heading: 'AI-assisted content',
        paragraphs: [
          'We use artificial intelligence tools to help with research, drafting and some match insights. Every AI-assisted piece is reviewed by our team before publication, and AI-generated insights are labelled. Despite these checks, errors can occur. Please report any you find.',
        ],
      },
      {
        number: '05',
        heading: 'No betting or real-money gaming',
        paragraphs: [
          'BIGX does not offer, accept or promote betting, gambling, real-money fantasy sports or any online money game, and does not display betting odds. Nothing on the Site is an invitation or encouragement to bet or to play any game for money. Betting and real-money gaming may be illegal where you live.',
        ],
      },
      {
        number: '06',
        heading: 'No affiliation or endorsement',
        paragraphs: [
          'BIGX SPORTS 360 is an independent platform. It is not affiliated with, endorsed by or sponsored by the Board of Control for Cricket in India (BCCI), the International Cricket Council (ICC), any other cricket board, league, tournament, team or player. Names, team names and tournament names are used only to identify the subjects we report on. Third-party images and footage are used with credit to their owners, under licence, or as otherwise permitted by law.',
        ],
      },
      {
        number: '07',
        heading: 'External links, mistakes & sponsored content',
        paragraphs: [
          'External links and embeds. We link to and embed content from other websites and platforms for your convenience. We do not control and are not responsible for that content.',
          [
            { text: 'Mistakes. If you spot an error, please tell us. See our ' },
            { text: 'Corrections & Updates Policy', linkTo: '/corrections-policy' },
            { text: ' for how to report it and how we fix it.' },
          ],
          [
            { text: 'Sponsored content. BIGX does not currently publish sponsored content or affiliate links. If we do in future, it will be clearly labelled, as explained in our ' },
            { text: 'Advertising & Sponsorship Policy', linkTo: '/advertising-policy' },
            { text: '.' },
          ],
          [
            { text: 'Contact: ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com' },
          ],
        ],
      },
    ],
  },

  'copyright-policy': {
    slug: 'copyright-policy',
    categoryBadge: 'Intellectual Property',
    title: 'Copyright & Takedown Policy',
    subtitle:
      'BIGX SPORTS 360 content ownership, permitted fair-dealing usage of third-party material, and takedown notice procedure.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'Our content',
        paragraphs: [
          [
            { text: 'Unless stated otherwise, the articles, analysis, graphics, posters, videos and design of the Site are original works of BIGX SPORTS 360. © BIGX SPORTS 360. All rights reserved. You may share links and quote short extracts with credit and a link, as set out in our ' },
            { text: 'Terms of Use', linkTo: '/terms-of-use' },
            { text: '. Any other use needs our written permission.' },
          ],
        ],
      },
      {
        number: '02',
        heading: 'Our name and logo',
        paragraphs: [
          'The BIGX SPORTS 360 name and logo identify our brand. Please do not use them in a way that suggests a connection with or endorsement by BIGX without our written permission.',
        ],
      },
      {
        number: '03',
        heading: 'How we use other people’s content',
        paragraphs: [
          'We respect the rights of creators and rights holders. We use third-party material only in these ways:',
        ],
        bullets: [
          'Photographs from official boards, teams or tournaments, used with credit and within the terms those owners publish for media use;',
          'Licensed or free-licence images from stock libraries, used under their licence terms;',
          'Original graphics created by BIGX;',
          'Sports data licensed from a third-party data provider;',
          'Embedded posts and videos, using the official embed tools of YouTube, Instagram and X, so the content stays hosted by its owner;',
          'Short quotations for news reporting, criticism and review, which Indian copyright law permits as fair dealing.',
        ],
        callout:
          'We do not publish broadcast match footage unless we hold the rights to it. Team, league and tournament names and marks belong to their owners and are used only to identify the subjects we report on.',
      },
      {
        number: '04',
        heading: 'Reporting content you believe infringes your rights',
        paragraphs: [
          'If you believe content on the Site infringes your copyright or other rights, email support@bigxsports360.com with the subject “Copyright Notice” and include:',
        ],
        bullets: [
          'your name and contact details, and the name of the rights holder if you act for them;',
          'a description of the work you believe has been infringed;',
          'the exact URL(s) of the content on our Site;',
          'evidence that you own the rights or are authorised to act for the owner;',
          'a statement that you believe in good faith that the use is not authorised by the owner or the law; and',
          'a statement that the information in your notice is accurate, with your full name as your signature.',
        ],
      },
      {
        number: '05',
        heading: 'What happens next',
        paragraphs: [
          [
            { text: 'We will acknowledge your notice within 2 working days. If the notice is complete and valid, we will remove, replace or correctly credit the content within 5 working days, or explain why we believe our use is lawful. Incomplete notices may take longer while we ask for missing details. If you are not satisfied with our response, you can escalate it through our ' },
            { text: 'Grievance Redressal', linkTo: '/grievance-redressal' },
            { text: ' page.' },
          ],
        ],
      },
      {
        number: '06',
        heading: 'False claims',
        paragraphs: [
          'Please send notices only about content you own or are authorised to act for. We may disregard notices that are clearly false or made in bad faith.',
        ],
      },
      {
        number: '07',
        heading: 'If someone copies BIGX content',
        paragraphs: [
          [
            { text: 'If you see our content used elsewhere without permission or credit, please let us know at ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com' },
            { text: '.' },
          ],
        ],
      },
    ],
  },

  'grievance-redressal': {
    slug: 'grievance-redressal',
    categoryBadge: 'Compliance & Support',
    title: 'Grievance Redressal',
    subtitle:
      'BIGX SPORTS 360 wants to resolve concerns about the Site quickly and fairly. Reach our Grievance Officer in New Delhi, India.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'Grievance Officer',
        paragraphs: [
          'You can raise a grievance about our content, about how we handle personal data, or about any other aspect of the Site.',
        ],
        bullets: [
          'Grievance Officer: Vikram Singh, BIGX SPORTS 360',
          'Email: support@bigxsports360.com (subject: “Grievance”)',
          'Location: New Delhi, India',
        ],
      },
      {
        number: '02',
        heading: 'What to include',
        paragraphs: ['When writing to us, please include:'],
        bullets: [
          'your name and email address;',
          'the URL of the content concerned, if any;',
          'a clear description of the issue; and',
          'what you would like us to do, with any supporting documents.',
        ],
      },
      {
        number: '03',
        heading: 'Our timelines',
        table: {
          headers: ['Step', 'Timeline'],
          rows: [
            ['We acknowledge your grievance', 'Within 24 hours'],
            ['We decide and reply with the action taken', 'Within 15 days'],
            ['Requests about your personal data (access, correction, erasure)', 'Within 30 days at most'],
          ],
        },
        callout:
          'Urgent matters, such as content that affects a person’s safety or privacy, are reviewed first.',
      },
      {
        number: '04',
        heading: 'If you are not satisfied',
        paragraphs: [
          'Reply to our decision and ask for a second review; we will reply within 15 days. You may also approach the appropriate authority. For personal data matters, this will include the Data Protection Board of India once its complaint process is in operation, or the courts at New Delhi.',
          'We do not charge for handling grievances. We may ask you to confirm your identity before acting on a request about personal data.',
        ],
      },
      {
        number: '05',
        heading: 'Monthly grievance report',
        paragraphs: [
          'Each month we publish here the number of grievances received, resolved and pending. The report contains no personal details.',
        ],
        table: {
          headers: ['Month', 'Received', 'Resolved', 'Pending'],
          rows: [['December 2026', '0', '0', '0']],
        },
      },
    ],
  },

  'about-us': {
    slug: 'about-us',
    categoryBadge: 'About Platform',
    title: 'About BIGX SPORTS 360',
    subtitle:
      'BIGX SPORTS 360 is an independent, digital-first sports media platform based in New Delhi, India.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'What you will find here',
        paragraphs: [
          'Cricket is at the heart of what we do, and we also cover football, tennis, Formula 1, kabaddi and other sports.',
        ],
        bullets: [
          'Live scores, scorecards, fixtures and results',
          'Breaking news and match updates',
          'Match previews, reviews and analysis',
          'Team, player and tournament statistics',
          'Videos, Reels and Shorts across our social channels',
        ],
      },
      {
        number: '02',
        heading: 'How we work',
        paragraphs: [
          [
            { text: 'Accuracy comes first. We check fixtures, squads, scores and statistics against official and reliable sources before we publish. We keep facts, analysis and predictions clearly separate, so you always know which is which. We use artificial intelligence tools to help with research and production, and every piece is reviewed by our team before it goes live. Read more in our ' },
            { text: 'Editorial Policy', linkTo: '/editorial-policy' },
            { text: '.' },
          ],
        ],
      },
      {
        number: '03',
        heading: 'Our news section',
        paragraphs: [
          'Every article on news.bigxsports360.com is researched, written, edited and published by the BIGX team. We do not publish automated or syndicated news feeds. Each article carries the writer’s byline.',
        ],
      },
      {
        number: '04',
        heading: 'Independent & Find us',
        paragraphs: [
          'BIGX SPORTS 360 is not affiliated with any cricket board, league, team or player, and does not take part in or promote betting or real-money gaming.',
        ],
        bullets: [
          [
            { text: 'Instagram: ' },
            { text: 'instagram.com/bigxsports360', href: 'https://www.instagram.com/bigxsports360' },
          ],
          [
            { text: 'Facebook: ' },
            { text: 'facebook.com/bigxsports360', href: 'https://www.facebook.com/bigxsports360' },
          ],
          [
            { text: 'YouTube: ' },
            { text: 'youtube.com/@BigXSports360', href: 'https://www.youtube.com/@BigXSports360' },
          ],
          [
            { text: 'Telegram: ' },
            { text: 't.me/bigxsports360', href: 'https://t.me/bigxsports360' },
          ],
          [
            { text: 'X (Twitter): ' },
            { text: 'x.com/bigxsports360', href: 'https://x.com/bigxsports360' },
          ],
          [
            { text: 'Email: ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com' },
          ],
        ],
      },
    ],
  },

  'contact-us': {
    slug: 'contact-us',
    categoryBadge: 'Get in Touch',
    title: 'Contact Us',
    subtitle:
      'The best way to reach BIGX SPORTS 360 is by email: support@bigxsports360.com',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'Subject line guide',
        paragraphs: [
          'Please use the subject line that matches your request, so it reaches the right place quickly:',
        ],
        table: {
          headers: ['Your request', 'Subject line', 'Where it is explained'],
          rows: [
            ['General questions and feedback', 'Feedback', '—'],
            [
              'Report an error in our content',
              'Correction',
              { text: 'Corrections & Updates Policy', linkTo: '/corrections-policy' },
            ],
            [
              'Copyright or content removal',
              'Copyright Notice',
              { text: 'Copyright & Takedown Policy', linkTo: '/copyright-policy' },
            ],
            [
              'Complaint about content or the Site',
              'Grievance',
              { text: 'Grievance Redressal', linkTo: '/grievance-redressal' },
            ],
            [
              'Your personal data (access, correction, erasure)',
              'Privacy Request',
              { text: 'Privacy Policy', linkTo: '/privacy-policy' },
            ],
            [
              'Partnerships and brand enquiries',
              'Partnerships',
              { text: 'Advertising & Sponsorship Policy', linkTo: '/advertising-policy' },
            ],
          ],
        },
        callout:
          'We aim to reply within 2 working days. Grievances are acknowledged within 24 hours.',
      },
      {
        number: '02',
        heading: 'How we use your email & social channels',
        paragraphs: [
          [
            { text: 'How we use your email. We use the details you send only to reply to you and deal with your request. We keep emails as described in our ' },
            { text: 'Privacy Policy', linkTo: '/privacy-policy' },
            { text: ' and never add you to a mailing list.' },
          ],
          'Messages sent through our social media pages are welcome, but formal requests (corrections, copyright, grievances and privacy) should be sent by email so we can track and answer them properly.',
        ],
      },
    ],
  },

  'editorial-policy': {
    slug: 'editorial-policy',
    categoryBadge: 'Newsroom Standards',
    title: 'Editorial Policy (incl. Fact-Checking)',
    subtitle:
      'Standards governing accuracy, sourcing, fact-checking, AI usage, and editorial independence across BIGX SPORTS 360.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'Our commitment',
        paragraphs: [
          'BIGX SPORTS 360 aims to give sports fans accurate, clear and fair coverage. These standards apply to everything we publish: on our website, in our news section and on our social media channels.',
        ],
      },
      {
        number: '02',
        heading: 'Who produces our content',
        paragraphs: [
          'Our articles are researched, written and edited by the BIGX team and published through our own publishing system. We do not publish automated, syndicated or third-party news feeds as our articles. Every article shows the name of the person who wrote it. Live scores and statistics are the one exception: they are supplied automatically by a licensed data provider (see section 6).',
        ],
      },
      {
        number: '03',
        heading: 'How we fact-check',
        paragraphs: [
          'Every article goes through these steps before it is published:',
        ],
        bullets: [
          'Source. We start from official sources: cricket boards, governing bodies, tournament and team websites and official statements. We then use established scorecard services and reputable news organisations.',
          'Verify. Every fact is checked against at least one official or established source. Anything unusual, such as a record, a breaking story or a surprising statistic, is checked against two.',
          'Numbers. Scores, statistics and records are rechecked against the source, with their scope stated (format, men’s or women’s cricket, period).',
          'Times and dates. Match times are converted to Indian Standard Time (IST) and the date change around midnight is double-checked.',
          'Quotes. We use only quotes from verifiable sources, such as press conferences, official statements or verified accounts, and we say where they came from. We never invent or reword a quote and present it as said.',
          'Review. The article is reviewed before publication. Breaking news is checked again once official confirmation arrives.',
        ],
        callout:
          'If something cannot be verified, we leave it out or label it clearly as unconfirmed or “via reports”.',
      },
      {
        number: '04',
        heading: 'Facts, analysis and predictions are labelled',
        bullets: [
          'Facts: verified information from reliable sources.',
          'Analysis: our reading of the facts.',
          'Predictions: our opinion about what may happen, always labelled and never presented as certain.',
        ],
        paragraphs: [
          'Before the toss, team line-ups are called “probable XI”. Only confirmed line-ups are called “playing XI”.',
        ],
      },
      {
        number: '05',
        heading: 'How we use artificial intelligence',
        paragraphs: [
          'We use AI tools to help with research, drafting, translation, graphics, video editing and voiceovers. Our rules:',
        ],
        bullets: [
          'A member of our team reviews and fact-checks all AI-assisted content before publication.',
          'AI-generated match insights are labelled as AI-assisted.',
          'We never use AI to invent quotes, statistics or events.',
          'We do not create AI images or videos that imitate real players or other real people.',
        ],
      },
      {
        number: '06',
        heading: 'Live data & Images and video',
        paragraphs: [
          'Live data. Live scores and statistics on the Site are supplied automatically by a licensed sports data provider and update as the provider corrects them. If you spot a data error, please report it.',
          'Images and video. We use photographs from official boards and teams with credit, licensed or free-licence images, and original BIGX graphics. Image owners are credited under each image and in our social posts. We do not use broadcast match footage unless we hold the rights to it.',
        ],
      },
      {
        number: '07',
        heading: 'Independence & Fairness, respect and legal care',
        paragraphs: [
          [
            { text: 'Independence. Our editorial decisions are made by BIGX alone. We do not accept payment for coverage, and no advertiser, sponsor, board, team or player can buy or approve our editorial content. Any future sponsored content will be clearly labelled and kept separate, as set out in our ' },
            { text: 'Advertising & Sponsorship Policy', linkTo: '/advertising-policy' },
            { text: '. We do not promote betting or real-money gaming.' },
          ],
          'Fairness, respect and legal care. We criticise performances, not people. We avoid personal attacks, respect players’ private lives and report injuries and personal matters with care, using only confirmed information. We take care not to publish defamatory claims, not to prejudice court proceedings, and to protect the identity of minors where the law requires.',
        ],
      },
      {
        number: '08',
        heading: 'Languages, Accountability & Contact',
        paragraphs: [
          'Languages. We publish in English and Hindi. The same standards apply in both.',
          [
            { text: 'Accountability. When we get something wrong, we correct it openly; see our ' },
            { text: 'Corrections & Updates Policy', linkTo: '/corrections-policy' },
            { text: '. Complaints about our content can be raised with our Grievance Officer, Vikram Singh, through our ' },
            { text: 'Grievance Redressal', linkTo: '/grievance-redressal' },
            { text: ' page.' },
          ],
          [
            { text: 'Contact. Questions about these standards: ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com' },
          ],
        ],
      },
    ],
  },

  'corrections-policy': {
    slug: 'corrections-policy',
    categoryBadge: 'Editorial Accuracy',
    title: 'Corrections & Updates Policy',
    subtitle:
      'When we make a mistake, we fix it quickly and openly, and when a story develops, we show what changed.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'How to report an error',
        paragraphs: [
          'Email support@bigxsports360.com with the subject “Correction”. Please include the page link, what is wrong and, if possible, a source for the correct information. We reply within 2 working days.',
        ],
      },
      {
        number: '02',
        heading: 'Corrections',
        bullets: [
          'Significant factual errors (a wrong score, result, name, statistic or quote) are corrected, and a note is added at the end of the article: “Correction ([date]): An earlier version of this article said [X]. This has been corrected to [Y].”',
          'Minor errors such as spelling or grammar that do not change the meaning are fixed without a note.',
          'Live data errors are reported to our data provider and corrected as soon as corrected data is available.',
          'Social media posts with a significant error are corrected or removed, and we post a correction where practical.',
        ],
      },
      {
        number: '03',
        heading: 'Updates to developing stories',
        paragraphs: [
          'When we add new, confirmed information to a story, such as a toss result, a squad change or an official statement, we mark it at the top: “Updated: [date, time] IST”, with a short line on what changed.',
        ],
      },
      {
        number: '04',
        heading: 'Removing content & Predictions',
        paragraphs: [
          'Removing content. We do not quietly delete articles to hide mistakes. We remove content only for legal reasons, for safety or privacy, or when a rights holder’s valid request requires it.',
          'Predictions that do not come true. A prediction that turns out wrong is an opinion, not an error, and is not corrected. If a prediction was based on a wrong fact, we correct the fact.',
        ],
      },
    ],
  },

  'advertising-policy': {
    slug: 'advertising-policy',
    categoryBadge: 'Commercial Ethics',
    title: 'Advertising & Sponsorship Policy',
    subtitle:
      'Our current ad-free status, disclosure rules for any future sponsorships, and permanent ban on betting promotions.',
    lastUpdated: '10 December 2026',
    sections: [
      {
        number: '01',
        heading: 'Where we are today',
        paragraphs: [
          'BIGX SPORTS 360 does not currently show third-party advertisements, publish sponsored content or use affiliate links on its website. We may promote BIGX itself through advertising campaigns on other platforms, such as Google; that is our own marketing and does not place ads on the Site.',
        ],
      },
      {
        number: '02',
        heading: 'Our principles for the future',
        paragraphs: [
          'If we introduce advertising, sponsorships or affiliate links, these rules will apply:',
        ],
        bullets: [
          'Editorial independence. Advertisers and sponsors will never decide or approve what we report or how.',
          'Clear labels. Ads will be marked “Advertisement”. Sponsored content will be marked “Sponsored” or “In partnership with [brand]” at the top, before the content starts.',
          'Affiliate links. Any article containing affiliate links will say so at the top.',
          'Social media. Paid posts on our social channels will use the platform’s paid-partnership tools and a clear “Ad” or “Sponsored” label, in line with Indian advertising guidelines.',
          'Honest claims. We will not run ads we know to be misleading.',
        ],
      },
      {
        number: '03',
        heading: 'What we will never advertise or promote',
        bullets: [
          'Betting, gambling, online money games or real-money fantasy sports, including surrogate or disguised promotions for them;',
          'Products or services that are illegal in India;',
          'Tobacco or alcohol, including surrogate advertising;',
          'Adult content; and',
          'Misleading health, financial or “get rich quick” claims.',
        ],
      },
      {
        number: '04',
        heading: 'Advertising technology & Enquiries',
        paragraphs: [
          [
            { text: 'Advertising technology. If we start using an advertising network such as Google AdSense, we will first update our ' },
            { text: 'Privacy Policy', linkTo: '/privacy-policy' },
            { text: ' and ' },
            { text: 'Cookie Policy', linkTo: '/cookie-policy' },
            { text: ', and ask for consent where the law requires it, including through a certified consent tool for visitors from the European Union, the United Kingdom and Switzerland.' },
          ],
          [
            { text: 'Enquiries. For partnerships and brand enquiries, email ' },
            { text: 'support@bigxsports360.com', href: 'mailto:support@bigxsports360.com?subject=Partnerships' },
            { text: ' with the subject “Partnerships”.' },
          ],
        ],
      },
    ],
  },
};

const quickPolicyNav = [
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Terms of Use', to: '/terms-of-use' },
  { label: 'Cookie Policy', to: '/cookie-policy' },
  { label: 'Disclaimer', to: '/disclaimer' },
  { label: 'Copyright & Takedown', to: '/copyright-policy' },
  { label: 'Grievance Redressal', to: '/grievance-redressal' },
  { label: 'About Us', to: '/about-us' },
  { label: 'Contact Us', to: '/contact-us' },
  { label: 'Editorial Policy', to: '/editorial-policy' },
  { label: 'Corrections & Updates', to: '/corrections-policy' },
  { label: 'Advertising & Sponsorship', to: '/advertising-policy' },
];

function renderRichText(content: string | TextPart[]) {
  if (typeof content === 'string') return content;
  return content.map((part, idx) => {
    if (part.actionCookieSettings) {
      return (
        <button
          key={idx}
          type="button"
          onClick={openCookieSettings}
          className="text-red-600 hover:underline font-bold cursor-pointer"
        >
          {part.text}
        </button>
      );
    }
    if (part.linkTo) {
      return (
        <Link
          key={idx}
          to={part.linkTo}
          className="text-red-600 hover:text-red-700 font-bold hover:underline"
        >
          {part.text}
        </Link>
      );
    }
    if (part.href) {
      return (
        <a
          key={idx}
          href={part.href}
          target={part.href.startsWith('http') ? '_blank' : undefined}
          rel={part.href.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="text-red-600 hover:text-red-700 font-bold hover:underline"
        >
          {part.text}
        </a>
      );
    }
    if (part.strong) {
      return (
        <strong key={idx} className="text-gray-900 font-bold">
          {part.text}
        </strong>
      );
    }
    return <span key={idx}>{part.text}</span>;
  });
}

export default function PolicyDetailPage({ slugOverride }: { slugOverride?: string }) {
  const location = useLocation();
  const pathParts = location.pathname.split('/').filter(Boolean);
  const slug = slugOverride || pathParts[pathParts.length - 1] || 'terms-of-use';
  const doc = policyDocuments[slug] || policyDocuments['terms-of-use'];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [slug]);

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-16">
      {/* ============================================================ */}
      {/* DARK NAVY HERO BANNER                                        */}
      {/* ============================================================ */}
      <div className="bg-gradient-to-br from-[#0a1120] via-[#0f172b] to-[#16223d] text-white border-b border-slate-800 relative overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-red-600 via-red-500 to-transparent" />
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <Link
              to="/policies"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 rounded-full group"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-red-400 transition-transform group-hover:-translate-x-0.5" />
              <span>All Policies</span>
            </Link>

            {slug === 'cookie-policy' && (
              <button
                type="button"
                onClick={openCookieSettings}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
              >
                <Cookie className="w-3.5 h-3.5 text-red-400" />
                <span>Open Cookie Settings</span>
              </button>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
                <span>{doc.categoryBadge}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-white leading-tight">
                {doc.title}
              </h1>

              <p className="text-slate-300 text-sm sm:text-base mt-2.5 leading-relaxed max-w-2xl">
                {doc.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 shrink-0 lg:pb-1">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-red-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                    Last Updated
                  </span>
                  <span className="text-sm font-extrabold text-white mt-0.5 block">
                    {doc.lastUpdated}
                  </span>
                </div>
              </div>

              <div className="hidden sm:block h-7 w-px bg-white/15" />

              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                    Location
                  </span>
                  <span className="text-sm font-extrabold text-white mt-0.5 block">
                    New Delhi, India
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MOBILE POLICY SWITCHER STRIP                                 */}
      {/* ============================================================ */}
      <div className="lg:hidden sticky top-15 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 px-3 py-2.5 shadow-2xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {quickPolicyNav.map((nav) => {
            const isActive = location.pathname === nav.to;
            return (
              <Link
                key={nav.to}
                to={nav.to}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                  isActive
                    ? 'bg-[#0f172b] text-white border-[#0f172b]'
                    : 'bg-gray-100 text-gray-600 border-transparent hover:bg-gray-200'
                }`}
              >
                {nav.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* MAIN CONTENT: POLICY SIDEBAR + SINGLE CLEAN DOCUMENT SHEET   */}
      {/* ============================================================ */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Sticky Legal Pages Navigation */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-3.5">
              <div className="px-2 pb-2.5 mb-2 border-b border-gray-100">
                <span className="text-[11px] font-black uppercase tracking-wider text-gray-900">
                  All Legal &amp; Policy Pages
                </span>
              </div>

              <nav className="space-y-0.5 max-h-[calc(100vh-240px)] overflow-y-auto no-scrollbar">
                {quickPolicyNav.map((nav) => {
                  const isActive = location.pathname === nav.to;
                  return (
                    <Link
                      key={nav.to}
                      to={nav.to}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-between ${
                        isActive
                          ? 'bg-red-50/90 text-red-700 border-red-200/70'
                          : 'bg-transparent text-gray-600 border-transparent hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <span className="truncate">{nav.label}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-red-600 opacity-100' : 'opacity-0'
                        }`}
                      />
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Right Single Clean Document Sheet */}
          <div className="lg:col-span-9 space-y-6">
            <article className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-2xs divide-y divide-gray-100">
              {doc.sections.map((section, idx) => (
                <section key={idx} className="p-6 sm:p-9">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="w-1 h-5 rounded-full bg-red-600 shrink-0" />
                    <span className="text-xs font-black text-red-600 tracking-wider">
                      {section.number || `0${idx + 1}`}.
                    </span>
                    <h2 className="text-lg sm:text-xl font-black text-[#0f172b] tracking-tight">
                      {section.heading}
                    </h2>
                  </div>

                  <div className="space-y-3.5 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                    {section.paragraphs?.map((p, pIdx) => (
                      <p key={pIdx}>{renderRichText(p)}</p>
                    ))}

                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="space-y-2.5 pt-1 pl-1">
                        {section.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-2.5 shrink-0" />
                            <span>{renderRichText(b)}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.table && (
                      <div className="overflow-x-auto rounded-xl border border-gray-200 my-4">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#0f172b] text-white text-[11px] uppercase tracking-wider">
                              {section.table.headers.map((h, hIdx) => (
                                <th key={hIdx} className="py-3 px-4 font-extrabold whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 text-xs sm:text-sm text-gray-600">
                            {section.table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-gray-50/70 transition-colors">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`py-3 px-4 align-top ${
                                      cIdx === 0 ? 'font-bold text-gray-900' : ''
                                    }`}
                                  >
                                    {typeof cell === 'string' ? (
                                      cell
                                    ) : cell.linkTo ? (
                                      <Link
                                        to={cell.linkTo}
                                        className="text-red-600 font-bold hover:underline"
                                      >
                                        {cell.text}
                                      </Link>
                                    ) : (
                                      <a
                                        href={cell.href || '#'}
                                        className="text-red-600 font-bold hover:underline"
                                      >
                                        {cell.text}
                                      </a>
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {section.callout && (
                      <div className="border-l-4 border-red-600 bg-red-50/40 rounded-r-xl p-3.5 text-xs sm:text-sm font-semibold text-gray-800 mt-3">
                        {section.callout}
                      </div>
                    )}
                  </div>
                </section>
              ))}
            </article>

            {/* Clean Support Strip */}
            <div className="bg-[#0f172b] rounded-2xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-white">
                    Need help or want to reach our compliance desk?
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Vikram Singh, Grievance Officer • BIGX SPORTS 360 • New Delhi, India
                  </p>
                </div>
              </div>

              <a
                href={`mailto:support@bigxsports360.com?subject=${encodeURIComponent(doc.title)}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold transition-all shrink-0 whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                <span>support@bigxsports360.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
