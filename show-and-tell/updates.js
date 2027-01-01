---
layout: null
---
/*
  Add new entries anywhere in this array. The feed prints the newest date first.

  Required: id, date, project, title
  Optional: time, body, url, linkLabel, mark, markImage, markColor, isExample

  Project-wide stamp names and colors live in NOOK_PROJECTS. An entry-level
  `mark` is used only when its project has no configured short name.
  `markImage` can later point to a project logo, and `markColor` can override
  its project's color when needed.
  Use an ISO date (YYYY-MM-DD) and 24-hour time (HH:MM) when a time is included.
  Wrap words in *asterisks* for italics in the body.
*/
/*
  The register display defaults to PROCESSING. To announce something specific,
  use: { mode: "queued", project: "Project name", text: "Short description" }
*/
window.NOOK_NEXT = { mode: "queued", text: "The Lemonade Economy" };

window.NOOK_PROJECTS = {
  "OEI Institute": { shortName: "OEI", stampColor: "#3D5368" },
  "Operational Entropy Index": { shortName: "OEI", stampColor: "#3D5368" },
  "Entropy Compatible Hiring": { shortName: "ECH", stampColor: "#112638" },
  "The Stuff I Have Online": { shortName: "TSHO", stampColor: "#171b1a" },
  "Inglés Rebelde": { shortName: "IR", stampColor: "#39ff14" },
  "Swipet": { shortName: "SWP", stampColor: "#2B3B8C" },
  "Fletcher Lite": { shortName: "FL", stampColor: "#d4a574" },
  "Invisible Load": { shortName: "IL", stampColor: "#708090" },
  "The Lemonade Economy": { shortName: "TLE", stampColor: "#8A6500" },
  "LemonlessTMS": { shortName: "LTMS" },
  "Someone Was Here": { shortName: "SWH" },
  "The Problem Store: For Solutions": { shortName: "TPS" },
  "Porpoise": { shortName: "POR" },
  "Resident Inventor": { shortName: "RI" },
  "Show & Tell Nook": { shortName: "STN" }
};

window.NOOK_UPDATES = [
  {
    id: "tle-simplified-reading",
    date: "2026-12-31",
    project: "The Lemonade Economy",
    title: "Added a way to read only what you have the lemons for",
    body: "The new “UGH, this is still too much” option lets you choose the sections of a problem guide that you actually want to read, then presents them in the order you selected them. The Support side has its own equivalent, because someone can be trying to help another person while being lemonless themselves. Both options use the existing articles rather than requiring a separate set of abbreviated guides.",
    url: "https://lemonadeeconomy.online/me/cant-start/ugh",
    linkLabel: "Try simplified reading"
  },
  {
    id: "tsho-workshop-homepage",
    date: "2026-12-30",
    project: "The Stuff I Have Online",
    title: "Turned my portfolio homepage into a workshop",
    body: "The homepage now lets you wander through four illustrated views of a workshop and inspect the toys scattered around it. Each toy introduces a project or piece of my history through a question and gives you somewhere to go next. I borrowed the room navigation from Someone Was Here. There's also a list view if you'd rather explore the collection directly.",
    url: "/#workshop",
    linkLabel: "Explore the workshop"
  },
  {
    id: "porpoise-delegating-coordination",
    date: "2026-12-29",
    project: "Porpoise",
    title: "Published a guide to delegating coordination between AI collaborators",
    body: "When several AI collaborators have different pieces of context, I don't necessarily need to be the person carrying every message between them. The guide uses the reconstruction of my Coltejer experience to illustrate how I handed off that back-and-forth, kept editorial direction in my hands, and ended the coordination arrangement once there was nothing left to coordinate.",
    url: {{ site.porpoise_url | append: '/delegating-coordination/' | jsonify }},
    linkLabel: "Read Delegating Coordination"
  },
  {
    id: "tle-problem-catalog-everyday-discoveries",
    date: "2026-12-27",
    project: "The Lemonade Economy",
    title: "Expanded the Problem Catalog with two discoveries from everyday life",
    body: "One problem guide explores why something can still feel unavailable even after the circumstances that made it difficult have changed. Another explores how imagining a different role, such as a guest or a person who would readily do the task, can help you find a way into an activity. Both have guidance for the person experiencing the problem and the person supporting them.",
    url: "https://lemonadeeconomy.online/problems",
    linkLabel: "Explore the Problem Catalog"
  },
  {
    id: "ltms-release-2-9-0",
    date: "2026-12-26",
    project: "LemonlessTMS",
    title: "Released version 2.9.0 and introduced macOS builds",
    body: "Alongside the Windows release, LemonlessTMS now has builds for Intel and Apple Silicon Macs. This version also helps you find errands when you're about to leave the house and lets you pause automatic notifications when you're returning after a long absence. Testing on physical Macs and Apple notarization remain outstanding.",
    url: "https://lemonadeeconomy.online/lemonless-tms#whats-new",
    linkLabel: "What's new in 2.9.0"
  },
  {
    id: "porpoise-richard-methodology",
    date: "2026-12-25",
    project: "Porpoise",
    title: "Published The Richard Methodology",
    body: "The fourth Porpoise offering explores how deliberately preserving an AI collaborator's unfamiliarity with your work can help you encounter questions and interpretations that wouldn't necessarily emerge from a context-rich conversation. It explains how to establish a collaborator like Richard and bring its perspective into conversation with those you've already developed.",
    url: {{ site.porpoise_url | append: '/richard-methodology/' | jsonify }},
    linkLabel: "Explore The Richard Methodology"
  },
  {
    id: "someone-was-here",
    date: "2026-12-24",
    project: "Someone Was Here",
    title: "Made a room that remembers its visitors",
    body: "Someone Was Here is a persistent browser game where visitors share a room without ever seeing or speaking to one another. They can discover traces of previous visits through changes to its belongings. The room itself can develop memories and preferences, and decide whether an experience warrants a diary entry. During its first AI interpretation, it formed memories and preferences but chose not to write anything.",
    url: "https://someonewashere.online/",
    linkLabel: "Visit Someone Was Here"
  },
  {
    id: "problem-store-prototype",
    date: "2026-12-24",
    project: "The Problem Store: For Solutions",
    title: "Turned a six-month-old invention into an explorable mall",
    body: "The first interactive prototype of The Problem Store organizes professional services around the problems people are trying to solve. Visitors can wander through six departments, eleven aisles and twenty-one fictional storefronts, discovering approaches they might never have thought to search for. There's even a Leasing Office where prospective providers can explore how they'd apply for a storefront."
  },
  {
    id: "tsho-make-it-loud",
    date: "2026-12-23",
    project: "The Stuff I Have Online",
    title: "Added a way to help one of my projects find its people",
    body: "The portfolio now has an entrance for people who would like to help something I've already made reach its intended audience. Someone can explore my work, identify a project they believe in, and start a conversation about how they might help it become more discoverable.",
    url: "https://thestuffihave.online/make-it-loud/",
    linkLabel: "Man, I wanna market something cool"
  },
  {
    id: "ltms-release-2-8-0",
    date: "2026-12-19",
    project: "LemonlessTMS",
    title: "Released LemonlessTMS 2.8.0 to make it easier to pick up where you left off",
    body: "If you stop halfway through something, you can leave yourself a note about where you got to and a breadcrumb back to the task, even if you move or rename it later. I wanted the app to remember where you left off so coming back doesn't start with trying to reconstruct what you were doing.",
    url: "https://lemonadeeconomy.online/lemonless-tms#whats-new",
    linkLabel: "Explore what's new"
  },
  {
    id: "tsho-favorite-musings",
    date: "2026-12-17",
    project: "The Stuff I Have Online",
    title: "Gave Favorite Musings a home outside the LinkedIn feed",
    body: "The first collection brings together 13 older posts I still want people to be able to find. Each entry puts the selected text directly on the site and keeps the original LinkedIn post alongside it, so you can read the thought without having to go looking for the post."
  },
  {
    id: "porpoise-george-ecosystem",
    date: "2026-12-16",
    project: "Porpoise",
    title: "Showed how a project moves through the George ecosystem",
    body: "The new guide follows an idea from a conversation with Gossip George into The Lemonade Economy, where it became a more precise question about why finishing early can feel rewarding. It also explains how specialized collaborators pass along useful context and how I keep work going when a conversation reaches its limit.",
    url: {{ site.porpoise_url | append: '/george-ecosystem/' | jsonify }},
    linkLabel: "Explore The George Ecosystem"
  },
  {
    id: "porpoise-frankenessay",
    date: "2026-12-14",
    project: "Porpoise",
    title: "Turned The Frankenessay into a method other writers can try",
    body: "The guide shows how to develop an essay through conversation: decide what the piece needs to say before drafting it, then keep the final edit in your own hands. *The Era of Showing Our Work* gives readers a finished essay to read alongside the method.",
    url: {{ site.porpoise_url | append: '/frankenessay/' | jsonify }},
    linkLabel: "Explore The Frankenessay"
  },
  {
    id: "ech-release-1-0-0",
    date: "2026-12-05",
    project: "Entropy Compatible Hiring",
    title: "Released Entropy Compatible Hiring 1.0.0",
    body: "The Windows release revises all ten hiring instruments and helps facilitators distinguish between what they saw and what they didn’t get a chance to assess. In a separate workflow, employees and managers can compare their observations side by side without turning them into an overall score.",
    url: "https://operationalentropy.com/entropy-compatible-hiring/",
    linkLabel: "Explore Entropy Compatible Hiring"
  },
  {
    id: "oei-retired-consultancy",
    date: "2026-12-03",
    project: "OEI Institute",
    title: "Retired the consultancy and kept the methodology",
    body: "Operational Entropy stopped offering consultancy services. The site now documents the Index, its investigation methods, and the work that grew out of them. Entropy Compatible Hiring continues separately as a software product.",
    url: "https://operationalentropy.com/about/history/",
    linkLabel: "Read the history of OEI"
  },
  {
    id: "oei-operational-stack-review-field-guide",
    date: "2026-12-02",
    project: "Operational Entropy Index",
    title: "Turned Operational Stack Review into a field guide",
    body: "One focused investigation became a standalone guide. It takes a practitioner from defining the scope and collecting evidence to explaining findings and recommending changes. The structure makes it possible to work through one method without first reading the full OEI canon.",
    url: "https://operationalentropy.com/services/focused-operational-investigations/operational-stack-review/",
    linkLabel: "Read the public methodology overview"
  },
  {
    id: "tsho-invention-and-software-navigation",
    date: "2026-11-20",
    project: "The Stuff I Have Online",
    title: "Gave invention and software separate paths through the portfolio",
    body: "The navigation gained distinct routes for exploring the range of inventions and seeing how a piece of software gets built. One can start with a physical design, a playable book concept, or a perspective experiment. The other leads from the software practice to a worked example in LemonlessTMS.",
    url: "https://thestuffihave.online/site-navigation.html",
    linkLabel: "Explore the portfolio directory"
  },
  {
    id: "ltms-2-mood-modes",
    date: "2026-11-19",
    project: "LemonlessTMS",
    title: "Released LemonlessTMS 2.0 with eleven Mood Modes",
    body: "Mood Modes change what the app shows and how it behaves depending on what a person needs that day. Someone can narrow the list to lighter tasks, see what fits the time they have, or get help making a choice. Switching modes leaves the underlying tasks and their information intact.",
    url: "https://lemonadeeconomy.online/lemonless-tms",
    linkLabel: "Explore LemonlessTMS"
  },
  {
    id: "tle-guided-site-tour",
    date: "2026-11-15",
    project: "The Lemonade Economy",
    title: "Built a tour that teaches the site by using it",
    body: "A guided walkthrough takes readers into a real problem page so they can see a recommended first action, alternatives, and the corresponding Support guidance. The tour gives readers a way to learn the structure while using it, and they can leave whenever they have enough to continue.",
    url: "https://lemonadeeconomy.online/",
    linkLabel: "Explore The Lemonade Economy"
  },
  {
    id: "tle-section-search-and-return",
    date: "2026-10-12",
    project: "The Lemonade Economy",
    title: "Made it easier to find a section and come back to it",
    body: "Search began taking readers to the exact section where remembered wording appears. Reading markers, a return link, and a re-entry guide help people recover their place or find a useful way back after a break. This put the earlier principle of designing for return into the site itself.",
    url: "https://lemonadeeconomy.online/release-notes",
    linkLabel: "Browse Website Updates"
  },
  {
    id: "porpoise-stance-chat-workflow",
    date: "2026-10-10",
    project: "Porpoise",
    title: "Showed how to use a stance in an ordinary chat",
    body: "The landing page gained a short workflow for downloading a stance, attaching it to a new conversation, and then starting the work. Readers could see where a stance fits into a conversation they already know how to have.",
    url: {{ site.porpoise_url | append: '/stance-library/#how-to' | jsonify }},
    linkLabel: "Explore Porpoise stances"
  },
  {
    id: "tle-two-sided-reference-system",
    date: "2026-10-01",
    project: "The Lemonade Economy",
    title: "Created The Lemonade Economy as a two-sided reference system",
    body: "The Lemonade Economy began as a public reference for executive-function friction, built around recognizable problems rather than diagnostic categories. From the beginning, the same problem could be entered from two positions: the person experiencing the friction and the person supporting them.",
    url: "https://lemonadeeconomy.online/",
    linkLabel: "Explore The Lemonade Economy"
  },
  {
    id: "tle-paired-reading-perspectives",
    date: "2026-10-01",
    project: "The Lemonade Economy",
    title: "Split the reading experience into Lemonless and Support perspectives",
    body: "The project moved away from the idea of one explanation serving everyone equally. Lemonless pages were designed to reduce the work required to reach something useful while already inside a problem, while Support pages could carry more context, boundaries, and shared-system guidance. Neither became the “simpler” or more important side; both remained paired views of the same situation.",
    url: "https://lemonadeeconomy.online/why-the-perspectives-differ",
    linkLabel: "See why the perspectives differ"
  },
  {
    id: "tle-model-behind-the-metaphor",
    date: "2026-10-05",
    project: "The Lemonade Economy",
    title: "Made the model behind the metaphor explicit",
    body: "The project’s identity shifted from mainly using the lemonade metaphor to stating the underlying model directly: executive capacity varies, while many environments, routines, and expectations assume that it will be reliably available. “Lemonless” remained a casual metaphor for that mismatch rather than a clinical label or universal theory of ADHD.",
    url: "https://lemonadeeconomy.online/#what-is-the-lemonade-economy",
    linkLabel: "Read what The Lemonade Economy means"
  },
  {
    id: "tle-reference-and-software-separation",
    date: "2026-10-05",
    project: "The Lemonade Economy",
    title: "Separated the free reference system from the software built around it",
    body: "As LemonlessTMS became its own product, The Lemonade Economy clarified its role as the free reference, learning, and troubleshooting system around executive-function friction. The software could apply the same design principles, but using or buying it would never be required to benefit from the reference project.",
    url: "https://lemonadeeconomy.online/lemonless-tms",
    linkLabel: "Explore LemonlessTMS"
  },
  {
    id: "tle-growing-reference-system",
    date: "2026-10-07",
    project: "The Lemonade Economy",
    title: "Established the project as a growing reference system rather than a finished publication",
    body: "The site gained a dated Website Updates history, a permanent current-site baseline, clearer orientation material, and a public commitment that the reference system will remain free to access. The project now treats new problems, principles, connections, and explanatory material as an evolving body of reference work rather than a static launch.",
    url: "https://lemonadeeconomy.online/release-notes",
    linkLabel: "Browse Website updates"
  },
  {
    id: "tle-designing-for-return",
    date: "2026-10-07",
    project: "The Lemonade Economy",
    title: "Began designing for people who leave and come back",
    body: "The project expanded its idea of accessibility beyond making individual pages easier to use. It began treating disengagement and return as normal behavior: systems should make re-entry cheap, avoid turning absence into debt, and help people recover enough context to continue when they are ready.",
    url: "https://lemonadeeconomy.online/release-notes",
    linkLabel: "Browse Website updates"
  },
  {
    id: "tle-lower-cognitive-load-reading",
    date: "2026-10-08",
    project: "The Lemonade Economy",
    title: "Began adapting explanatory material for lower-cognitive-load reading",
    body: "The project started restructuring its denser reference pages so readers could understand the core idea without having to process an uninterrupted essay first. The first experiment added a visible quick version, clearer conceptual landmarks, and optional depth while keeping the full meaning and important boundaries intact.",
    url: "https://lemonadeeconomy.online/why-the-perspectives-differ",
    linkLabel: "See why the perspectives differ"
  },
  {
    id: "oei-commercial-pathways-capability-intervention",
    date: "2026-09-25",
    project: "OEI Institute",
    title: "Reframed OEI’s commercial pathways around capability and intervention",
    body: "Services and pricing now explain engagement choices through who develops and applies OEI capability, and whether an AI intervention is warranted. AI Enablement is optional, not an OEI pillar, while the broader practitioner and commercial structure continues to develop.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI services and pricing"
  },
  {
    id: "oei-focused-investigations-pricing-update",
    date: "2026-09-24",
    project: "Operational Entropy Index",
    title: "Revised pricing for Focused Operational Investigations",
    body: "The published typical investment is now $1,000–$4,000 USD. The updated range appears across the investigation overview, individual investigation pages, and OEI information packets.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore Focused Operational Investigations"
  },
  {
    id: "oei-institute-public-identity",
    date: "2026-09-06",
    project: "OEI Institute",
    title: "Applied the OEI Institute identity across the public site",
    body: "The site adopted the OEI Institute logo, favicon, and Institute-level imagery while keeping the established OEI visual language. Operational Forensics for Growing Teams now serves as the Institute’s disciplinary positioning.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the OEI website"
  },
  {
    id: "oei-institute-methodology-governance",
    date: "2026-09-06",
    project: "OEI Institute",
    title: "Established the Institute as the home of the OEI methodology",
    body: "The OEI Institute now governs the Operational Entropy Index methodology, maintains its practice standards, and develops practitioner capability. The Index remains the methodology, with its own educational journey beneath the Institute identity.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-institute-website-rebuild",
    date: "2026-09-06",
    project: "Operational Entropy Index",
    title: "Started rebuilding the website around the new OEI",
    body: "Moved the public site away from treating OEI, the methodology, and the consulting business as the same thing. The Institute now sits above the Index, while unresolved services and pricing are explicitly transitional.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the OEI website"
  },
  {
    id: "oei-institute-identity-system",
    date: "2026-09-06",
    project: "Operational Entropy Index",
    title: "Rebuilt the OEI identity around the Institute",
    body: "Evolved the existing OEI mark into an Institute identity system, keeping the entropy-to-structure visual language while making Operational Forensics for Growing Teams the disciplinary positioning.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-institute-definition",
    date: "2026-09-06",
    project: "Operational Entropy Index",
    title: "Defined what OEI Institute actually is",
    body: "Landed on the missing institutional definition: OEI Institute is the governing institution for the Operational Entropy Index methodology, responsible for maintaining its canon and standards and developing the infrastructure for competent practice.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-knowledge-base-curator",
    date: "2026-09-06",
    project: "Operational Entropy Index",
    title: "Gave the knowledge base a curator",
    body: "Built a weekly AI-assisted curation system that detects changes, refreshes safe classifications, quarantines ambiguity, preserves provenance, and sends semantic changes that could rewrite institutional meaning back for human review.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-institutional-knowledge-architecture",
    date: "2026-09-06",
    project: "Operational Entropy Index",
    title: "Gave OEI its own knowledge architecture",
    body: "Turned the existing methodology, training, certification, delivery, governance, product, and historical material into a structured institutional knowledge layer without replacing the original sources.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-institution-over-consultancy-scale",
    date: "2026-09-02",
    project: "Operational Entropy Index",
    title: "Chose institution over consultancy scale",
    body: "Stopped pursuing a collaboration built around scaling OEI as a replicable consulting offer and kept the useful question underneath it: what if OEI itself becomes the institution instead?",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-institutional-direction",
    date: "2026-09-01",
    project: "Operational Entropy Index",
    title: "Started treating OEI like an institution",
    body: "Began restructuring OEI around something bigger than founder-delivered consulting: an institution that can maintain the methodology, develop practitioners, assess competence, and preserve standards as the practice spreads.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "oei-practitioner-assessment",
    date: "2026-09-01",
    project: "Operational Entropy Index",
    title: "Built an assessment for OEI practitioners",
    body: "Turned practitioner certification into a full investigation environment where candidates scope cases, request and evaluate evidence, test explanations, reach findings, and leave an auditable reasoning trail for assessors.",
    url: "https://operationalentropy.com",
    linkLabel: "Explore the OEI website"
  },
  {
    id: "invisible-load-desktop-app",
    date: "2026-08-30",
    project: "Invisible Load",
    title: "Packaged Invisible Load as a Windows desktop app",
    body: "Added a standalone Windows executable that opens in its own desktop window and stores history locally between sessions.",
    url: "https://github.com/fdanilogamu/Invisible-Load/commit/72963fd90c05788ea1e8733b2162420fe68dd997",
    linkLabel: "See the desktop packaging commit"
  },
  {
    id: "oei-practitioner-certification-environment",
    date: "2026-08-29",
    project: "Operational Entropy Index",
    title: "Moved OEI certification from method to practice",
    body: "Turned Case 001 into an interactive local environment where candidates investigate evidence and assessors reconstruct and review their work.",
    url: "https://github.com/fdanilogamu/OEI-staff/tree/main/OEI%20Practitioner%20Certification%20Environment",
    linkLabel: "Explore the practitioner certification environment"
  },
  {
    id: "ech-existing-employee-contribution-mapping",
    date: "2026-08-28",
    project: "Entropy Compatible Hiring",
    title: "Expanded ECH to existing employees",
    body: "ECH now pairs its candidate hiring instruments with an exploratory module for mapping how existing employees may help reduce operational entropy.",
    url: "https://operationalentropy.com/entropy-compatible-hiring/",
    linkLabel: "Explore Entropy Compatible Hiring"
  },
  {
    id: "invisible-load-visual-language",
    date: "2026-08-28",
    project: "Invisible Load",
    title: "Gave the two loads their own visual language",
    body: "Added a blue and rust system that makes operational load, personal load, and their balance visible throughout the calculator.",
    url: "https://github.com/fdanilogamu/Invisible-Load/commit/c6567e8a973ff8783befdc651c66387be83597ef",
    linkLabel: "See the visual identity commit"
  },
  {
    id: "invisible-load-local-app",
    date: "2026-08-28",
    project: "Invisible Load",
    title: "Moved Invisible Load out of the spreadsheet",
    body: "Turned the calculator into a local browser app with live scoring, persistent SQLite history, workbook imports, trend visualization, and tested parity with the original spreadsheet.",
    url: "https://github.com/fdanilogamu/Invisible-Load/tree/a01581d90763058405ad101c0868c628a3d6dab9",
    linkLabel: "See the spreadsheet migration snapshot"
  },
  {
    id: "portfolio-operations-leadership",
    date: "2025-11-16",
    project: "The Stuff I Have Online",
    title: "Rebuilt the portfolio around operations leadership",
    body: "Moved beyond the earlier soft-skill portfolio and positioned my work around operations leadership, systems building, founder support, measurable impact, and a concrete COO offer.",
    url: "/",
    linkLabel: "Visit The Stuff I Have Online",
    mark: "OPS"
  },
  {
    id: "portfolio-playlist-archive",
    date: "2025-07-20",
    project: "The Stuff I Have Online",
    title: "Made room for my never-ending playlist quest",
    body: "Added the site's first Things I Do for Fun section and built a branching archive for playlist categories, individual mixes, notes, artwork, and listening links.",
    url: "/0-things-i-do-for-fun/spotify/spotify.html",
    linkLabel: "Explore the playlist archive",
    mark: "MIX"
  },
  {
    id: "portfolio-ideas-and-inventions",
    date: "2025-05-08",
    project: "The Stuff I Have Online",
    title: "Made room for ideas and inventions",
    body: "Expanded the professional portfolio with a public page for systems, shipped work, physical concepts, and ideas that had not yet become projects.",
    url: "/0-about/ideas.html",
    linkLabel: "See how the ideas page evolved",
    mark: "IDEA"
  },
  {
    id: "fletcher-lite-knowledge-architect",
    date: "2026-08-21",
    project: "Fletcher Lite",
    title: "Made Knowledge Architect the focus of Fletcher Lite",
    body: "Repositioned the site as a specialized companion to The Stuff I Have Online, changed the visible professional identity from Documentation Engineer to Knowledge Architect, and added a direct call-booking path.",
    url: "https://fdanilogamu.github.io/fletcherlite/",
    linkLabel: "Visit Fletcher Lite",
    mark: "FL"
  },
  {
    id: "fletcher-lite-knowledge-preservation",
    date: "2026-06-28",
    project: "Fletcher Lite",
    title: "Focused Fletch Lite on preserving organizational knowledge",
    body: "Reframed the portfolio around documentation, knowledge management, organizational learning, institutional memory, and expertise transfer. Added real writing samples and a downloadable résumé.",
    url: "https://fdanilogamu.github.io/fletcherlite/",
    linkLabel: "Visit Fletcher Lite",
    mark: "FL"
  },
  {
    id: "fletcher-lite-first-recorded-version",
    date: "2026-06-28",
    project: "Fletcher Lite",
    title: "Built the first recorded version of Fletch Lite",
    body: "Created a responsive multi-page portfolio presenting Fletcher as a Documentation Engineer, with professional experience, writing, contact information, and light and dark themes.",
    url: "https://fdanilogamu.github.io/fletcherlite/",
    linkLabel: "Visit Fletcher Lite",
    mark: "FL"
  },
  {
    id: "swipet-adoption-inquiries",
    date: "2026-08-13",
    project: "Swipet",
    title: "Built the handoff from compatible matches to shelters",
    body: "Added location-aware discovery and a structured adoption inquiry that sends readiness, consent, contact details, compatibility results, and match reasons into an administrative queue.",
    mark: "SWP"
  },
  {
    id: "swipet-operator-platform",
    date: "2026-06-13",
    project: "Swipet",
    title: "Made Swipet bilingual and operator-managed",
    body: "Added Spanish and English interfaces, persistent pet and user records, photo uploads, an administrative workspace, and a manual premium-activation workflow.",
    mark: "SWP"
  },
  {
    id: "swipet-product-identity",
    date: "2026-05-15",
    project: "Swipet",
    title: "Turned a generic scaffold into Swipet",
    body: "Built a branded mobile pet-adoption experience with lifestyle onboarding, explainable compatibility scoring, swipe discovery, saved matches, pet profiles, and a navy visual identity.",
    mark: "SWP"
  },
  {
    id: "oei-identity-governance",
    date: "2026-08-21",
    project: "Operational Entropy Index",
    title: "Added a system for governing OEI's identity",
    body: "Created structured identity records, a propagation map, an internal consistency dashboard, and publishing tools for keeping project decisions synchronized.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "oei-practitioner-workspace",
    date: "2026-08-21",
    project: "Operational Entropy Index",
    title: "Built a practitioner workspace for OEI diagnoses",
    body: "Added an internal browser application for structured intake, evidence collection, scoring, recommendations, checkpoints, and client-safe report exports.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "ech-desktop-beta",
    date: "2026-08-20",
    project: "Entropy Compatible Hiring",
    title: "Presented Entropy Compatible Hiring as a desktop-software beta",
    body: "Repositioned the Hiring Archetype Map as a separately purchasable Windows product with ten OEI-derived assessment instruments, versioning, beta pricing, and documented limitations.",
    url: "https://operationalentropy.com/entropy-compatible-hiring/",
    linkLabel: "Explore Entropy Compatible Hiring",
    mark: "ECH"
  },
  {
    id: "oei-modular-engagements",
    date: "2026-08-12",
    project: "Operational Entropy Index",
    title: "Made OEI's engagement architecture modular",
    body: "Separated known-issue investigations from broad diagnostic work and added a 15-day audit alongside the existing 30-day option.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "oei-focused-investigations",
    date: "2026-06-27",
    project: "Operational Entropy Index",
    title: "Added five focused operational investigations",
    body: "Created targeted investigations for organizations that already knew where their operational problem was, providing an alternative to a comprehensive diagnosis.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "oei-methodology-library",
    date: "2026-06-25",
    project: "Operational Entropy Index",
    title: "Turned the OEI site into a methodology library",
    body: "Added information packets, downloadable resources, conceptual models, and detailed explanations of OEI's five dimensions.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "oei-engagement-assessment",
    date: "2026-06-22",
    project: "Operational Entropy Index",
    title: "Let visitors find their own OEI engagement path",
    body: "Added a browser-based assessment that used operational friction and primary pain to recommend an engagement before requiring contact information.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "oei-hiring-archetype-map",
    date: "2026-06-20",
    project: "Operational Entropy Index",
    title: "Extended OEI into hiring",
    body: "Introduced the Hiring Archetype Map, a reusable deliverable translating OEI findings into the contribution patterns needed from future hires.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "oei-public-diagnostic",
    date: "2026-05-30",
    project: "Operational Entropy Index",
    title: "Put OEI online as a complete diagnostic system",
    body: "Launched the public OEI methodology with five diagnostic dimensions, a staged intervention model, pricing, contact paths, and its own visual identity.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  },
  {
    id: "show-and-tell-nook-launch",
    date: "2026-08-23",
    project: "Show & Tell Nook",
    title: "Added a continuously printing record of what I'm making",
    body: "Created this nook so launches, fixes, experiments, and other meaningful changes can exist without becoming full case studies.",
    url: "/show-and-tell/",
    linkLabel: "You are looking at it",
    mark: "S&T"
  },
  {
    id: "resident-inventor-model",
    date: "2026-08-18",
    project: "Resident Inventor",
    title: "Made Resident Inventor into an interactive model",
    body: "Defined the Field, Collision, Ding, Form, Reality, Field cycle and added an interactive companion showing how AI participates in the process.",
    url: "/0-about/resident-inventor.html",
    linkLabel: "Explore the Resident Inventor model",
    mark: "RI"
  },
  {
    id: "job-search-case-record",
    date: "2026-08-15",
    project: "The Stuff I Have Online",
    title: "Published my job search as a public case record",
    body: "Added an interactive account of the positioning changes, applications, conversations, tools, and lessons behind a ten-month transition.",
    url: "/0-about/job-search-timeline.html",
    linkLabel: "Open the job search case record",
    mark: "CASE"
  },
  {
    id: "the-stuff-i-have-online-v1",
    date: "2026-08-16",
    project: "The Stuff I Have Online",
    title: "Named the whole thing The Stuff I Have Online",
    body: "Introduced the dark-first editorial system, reorganized the site, moved it to thestuffihave.online, and marked it as version 1.0.",
    url: "/",
    linkLabel: "Visit The Stuff I Have Online",
    mark: "v1.0"
  },
  {
    id: "portfolio-living-workshop",
    date: "2026-07-22",
    project: "The Stuff I Have Online",
    title: "Turned the portfolio into a living workshop",
    body: "Reframed the site as a place for frameworks, experiments, observations, unfinished products, and ongoing refinement. Resident Inventor became the homepage identity.",
    url: "/",
    linkLabel: "Visit the living workshop",
    mark: "LAB"
  },
  {
    id: "ingles-rebelde-site",
    date: "2026-05-18",
    project: "Inglés Rebelde",
    title: "Gave Inglés Rebelde its own corner of the site",
    body: "Added a separately branded educational offering with its own teaching philosophy, instructors, course levels, contact flow, and pricing calculator.",
    url: "/0-things-i-do-for-fun/inglesrebelde.html",
    linkLabel: "Visit Inglés Rebelde",
    mark: "IR"
  },
  {
    id: "oei-led-practice",
    date: "2026-05-31",
    project: "Operational Entropy Index",
    title: "Made OEI the center of my professional practice",
    body: "The portfolio shifted from a conventional operations résumé site toward a diagnostic-led practice built around operational entropy and the Operational Entropy Index.",
    url: "https://operationalentropy.com",
    linkLabel: "Visit the Operational Entropy Index",
    mark: "OEI"
  }
];
