export type LocationData = {
  slug: string
  city: string
  country: string
  headline: string
  intro: string
  metaTitle: string
  metaDescription: string
  overlapHours: string
  cloudAndCompliance: string
  commercialModel: string
  useCases: string[]
  featuredServiceSlugs: string[]
  nearbyLocationSlugs: string[]
}

export const LOCATIONS: LocationData[] = [
  {
    slug: "london",
    city: "London",
    country: "United Kingdom",
    headline: "Web Development & IT Services Company in London",
    intro:
      "Conveys works with businesses across London and the UK — from funded startups in Shoreditch and Soho to multi-branch SMEs in the City and Canary Wharf. Our in-house engineering team delivers custom Next.js web platforms, iOS and Android apps, AWS cloud migrations, and official WhatsApp Business API automation with UK business-hour overlap and fixed pricing.",
    metaTitle: "Web & Software Development London | Fixed Price",
    metaDescription:
      "London web development, custom Next.js apps, WhatsApp Business API & AWS uk-west cloud setups — UK hours overlap, transparent fixed pricing & 100% IP ownership.",
    overlapHours: "09:00–17:30 GMT / BST (live 14:30–23:00 IST engineering & standup window)",
    cloudAndCompliance: "UK GDPR & Data Protection Act 2018-aligned architecture on AWS Europe (eu-west-2 London) or Azure UK South",
    commercialModel: "Scoped fixed-price milestones in GBP (£) with 100% source code and AWS/Vercel account ownership",
    useCases: [
      "SaaS & B2B customer portals in Next.js, TypeScript, and PostgreSQL with SSO and Stripe GBP billing",
      "Zero-downtime WordPress and legacy agency replatforming with full 301 SEO redirect mapping",
      "Official Meta WhatsApp Business API onboarding, shared agent inbox, and CRM lead qualification",
      "Managed cloud hardening, CI/CD release automation, and ISO-aligned database backup drills",
    ],
    featuredServiceSlugs: [
      "web-development",
      "custom-software-development",
      "mobile-app-development",
      "cloud-infrastructure-setup",
      "managed-it-services",
      "devops-cicd",
    ],
    nearbyLocationSlugs: ["manchester", "birmingham", "dubai", "toronto"],
  },
  {
    slug: "manchester",
    city: "Manchester",
    country: "United Kingdom",
    headline: "Web Development & IT Services Company in Manchester",
    intro:
      "Manchester's digital economy spans Northern Quarter tech studios, MediaCity digital brands, and regional B2B services. We partner with Greater Manchester teams on fast web applications, mobile apps, managed IT support, and WhatsApp chatbot automation — all delivered by in-house engineers at transparent fixed pricing.",
    metaTitle: "Web & IT Services in Manchester | Fixed Price",
    metaDescription:
      "Manchester web development, custom apps, managed IT & WhatsApp chatbots — delivered on UK business hours by an in-house engineering team at fixed pricing.",
    overlapHours: "09:00–17:30 GMT / BST with dedicated Slack and weekly video sprint demos",
    cloudAndCompliance: "UK GDPR-ready deployments in AWS London (eu-west-2) and Cloudflare edge caching",
    commercialModel: "Fixed-price delivery in GBP (£) with milestone sign-offs and full Git repository handover",
    useCases: [
      "High-speed e-commerce and B2B trade ordering portals with UK payment gateway integrations",
      "Cross-platform iOS and Android field-service or customer engagement mobile applications",
      "Automated WhatsApp lead qualification chatbots and shared customer support inboxes",
      "Proactive DevOps monitoring, automated database backups, and zero-downtime release pipelines",
    ],
    featuredServiceSlugs: [
      "web-development",
      "custom-software-development",
      "mobile-app-development",
      "managed-it-services",
      "whatsapp-chatbot-development",
      "devops-cicd",
    ],
    nearbyLocationSlugs: ["london", "birmingham", "toronto"],
  },
  {
    slug: "birmingham",
    city: "Birmingham",
    country: "United Kingdom",
    headline: "Web Development & IT Services Company in Birmingham",
    intro:
      "From Jewellery Quarter scale-ups to Digbeth manufacturers and Midlands distributors, Birmingham businesses rely on resilient software. Conveys builds custom web apps, mobile tools, cloud infrastructure, and managed IT systems with fixed project scopes and full IP ownership.",
    metaTitle: "Web & IT Services in Birmingham | Fixed Price",
    metaDescription:
      "Birmingham custom software, Next.js web apps, mobile development & managed IT — fixed GBP pricing, UK business-hour delivery, and 100% IP ownership.",
    overlapHours: "09:00–17:30 GMT / BST direct engineer overlap during UK working hours",
    cloudAndCompliance: "UK data residency (AWS eu-west-2 / Azure UK South) with encrypted backups and audit logs",
    commercialModel: "Clear milestone contracts in GBP (£) with zero hidden subcontractor markups",
    useCases: [
      "Dealer, inventory, and internal operations dashboards replacing spreadsheets and legacy ERPs",
      "Modern Next.js websites engineered for Core Web Vitals and regional organic search growth",
      "Cloud migrations from single-server hosting to resilient multi-AZ infrastructure",
      "Ongoing managed IT maintenance, security patching, and 24/7 uptime monitoring retainers",
    ],
    featuredServiceSlugs: [
      "web-development",
      "custom-software-development",
      "mobile-app-development",
      "managed-it-services",
      "cloud-infrastructure-setup",
      "site-migration",
    ],
    nearbyLocationSlugs: ["london", "manchester", "dubai"],
  },
  {
    slug: "sydney",
    city: "Sydney",
    country: "Australia",
    headline: "Web Development & IT Services Company for Sydney Businesses",
    intro:
      "Conveys works with Sydney businesses and Australian startups to build web applications, mobile apps, SaaS products, and cloud infrastructure. Our engineering sprints start ahead of Sydney business mornings and wrap with same-day AEST/AEDT communication and fixed AUD-aligned proposals.",
    metaTitle: "Web & Software Development Sydney | Fixed Price",
    metaDescription:
      "Sydney businesses choose Conveys for web development, mobile apps, SaaS products, and AWS Sydney cloud setup. In-house team, fixed pricing, AEST delivery.",
    overlapHours: "Morning & afternoon AEST / AEDT async-first handover plus daily overlap windows",
    cloudAndCompliance: "Australian Privacy Principles (APP)-aligned data hosting in AWS ap-southeast-2 (Sydney)",
    commercialModel: "Fixed-price sprint milestones with complete IP, source repo, and cloud ownership",
    useCases: [
      "Multi-tenant B2B SaaS platforms with Stripe AUD subscriptions and role-based dashboards",
      "Consumer and internal iOS/Android mobile apps shipped in React Native and Expo",
      "AWS ap-southeast-2 container workloads with CI/CD pipelines and automated staging previews",
      "Custom web applications replacing disconnected CRM and job-management spreadsheets",
    ],
    featuredServiceSlugs: [
      "web-development",
      "mobile-app-development",
      "saas-product-development",
      "cloud-infrastructure-setup",
      "custom-software-development",
      "whatsapp-crm",
    ],
    nearbyLocationSlugs: ["melbourne", "singapore", "london"],
  },
  {
    slug: "melbourne",
    city: "Melbourne",
    country: "Australia",
    headline: "Web Development & IT Services Company for Melbourne Businesses",
    intro:
      "Melbourne's vibrant startup, retail, and enterprise community demands software that ships cleanly and scales reliably. Conveys builds web applications, mobile apps, and UX-focused digital products for Melbourne teams — with transparent fixed pricing and dedicated in-house engineers.",
    metaTitle: "Web & Software Development Melbourne | Fixed",
    metaDescription:
      "Melbourne businesses choose Conveys for web development, mobile apps, UX design, and SaaS products. In-house team, fixed pricing, AEST-compatible delivery.",
    overlapHours: "AEST / AEDT-aligned communication windows with end-of-day staging review builds",
    cloudAndCompliance: "Onshore Australian cloud region deployments (AWS ap-southeast-2 / Melbourne & Sydney)",
    commercialModel: "Scoped fixed-fee contracts covering discovery UI wireframes through production handover",
    useCases: [
      "Conversion-focused storefront replatforming and custom Next.js booking applications",
      "Design-led Figma UI/UX systems paired with accessible React component libraries",
      "Cross-platform React Native mobile apps with push notifications and offline sync",
      "SaaS MVP engineering taking founder specs from wireframe to paying pilot users in 6–10 weeks",
    ],
    featuredServiceSlugs: [
      "web-development",
      "mobile-app-development",
      "custom-software-development",
      "saas-product-development",
      "ui-ux-design",
      "site-migration",
    ],
    nearbyLocationSlugs: ["sydney", "singapore", "vancouver"],
  },
  {
    slug: "toronto",
    city: "Toronto",
    country: "Canada",
    headline: "Web Development & IT Services Company for Toronto Businesses",
    intro:
      "Toronto is one of North America's fastest-growing tech hubs, and Conveys is built for its pace. We deliver custom software, SaaS products, mobile apps, and cloud infrastructure for Toronto companies — fixed pricing and accountable in-house engineers with morning EST/EDT overlap.",
    metaTitle: "Web & Software Development Toronto | Fixed",
    metaDescription:
      "Toronto businesses choose Conveys for custom software, SaaS products, mobile apps, and cloud infrastructure. In-house team, fixed pricing, EST-compatible delivery.",
    overlapHours: "08:30–12:30 EST / EDT real-time standups with async builds delivered overnight",
    cloudAndCompliance: "PIPEDA-conscious software architecture hosted in AWS Canada (ca-central-1 Montreal/Calgary)",
    commercialModel: "Predictable CAD/USD fixed-price milestones with zero agency staffing surprises",
    useCases: [
      "Multi-tenant SaaS backends with Stripe billing, audit trails, and granular team permissions",
      "Internal workflow portals integrating HubSpot, Salesforce, ERPs, and accounting APIs",
      "iOS and Android client apps shipped on unified React Native pipelines",
      "Zero-downtime DevOps containerization, GitHub Actions CI/CD, and cloud cost optimization",
    ],
    featuredServiceSlugs: [
      "custom-software-development",
      "saas-product-development",
      "mobile-app-development",
      "cloud-infrastructure-setup",
      "devops-cicd",
      "web-development",
    ],
    nearbyLocationSlugs: ["vancouver", "new-york", "london"],
  },
  {
    slug: "vancouver",
    city: "Vancouver",
    country: "Canada",
    headline: "Web Development & IT Services Company for Vancouver Businesses",
    intro:
      "Vancouver's engineering and SaaS community values clean code and dependable delivery. From custom web applications and partner APIs to SaaS products and cloud setups, Conveys builds for Vancouver businesses at fixed pricing with full transparency and IP ownership.",
    metaTitle: "Web & Software Development Vancouver | Fixed",
    metaDescription:
      "Vancouver businesses choose Conveys for custom software, SaaS products, API development, and cloud infrastructure. In-house team, fixed pricing, PST-compatible delivery.",
    overlapHours: "Daily PST morning review syncs plus overnight engineering sprint velocity",
    cloudAndCompliance: "Canadian data residency in AWS ca-central-1 / Cloudflare Workers with SOC2-friendly logging",
    commercialModel: "Fixed-scope proposals upfront, clean TypeScript repositories, and 30-day warranty",
    useCases: [
      "High-throughput REST and webhook integration layers between SaaS and ERP platforms",
      "Customer-facing Next.js web portals and interactive data dashboards",
      "iOS and Android apps for logistics, field operations, and local marketplaces",
      "Cloud architecture reviews cutting idle RDS, EKS, and compute spend",
    ],
    featuredServiceSlugs: [
      "custom-software-development",
      "saas-product-development",
      "mobile-app-development",
      "cloud-infrastructure-setup",
      "api-integration-development",
      "web-development",
    ],
    nearbyLocationSlugs: ["toronto", "new-york", "sydney"],
  },
  {
    slug: "dubai",
    city: "Dubai",
    country: "UAE",
    headline: "Web Development & IT Services Company in Dubai",
    intro:
      "Dubai businesses move fast across real estate, hospitality, e-commerce, and B2B services — and rely heavily on WhatsApp for customer communication. Conveys delivers official WhatsApp CRM automation, custom Next.js web platforms, mobile apps, and digital marketing tailored to UAE teams.",
    metaTitle: "Web Development & IT Services in Dubai",
    metaDescription:
      "Dubai businesses choose Conveys for WhatsApp CRM, custom web development, mobile apps, and automation. In-house team, fixed pricing, Gulf timezone overlap.",
    overlapHours: "Full GST (Gulf Standard Time) workday overlap — only 1.5 hours difference from Mumbai",
    cloudAndCompliance: "AWS Middle East (me-central-1 UAE) deployment support with English & Arabic RTL interfaces",
    commercialModel: "Fixed AED/USD project milestones with bilingual RTL support and direct WhatsApp escalation",
    useCases: [
      "Official WhatsApp Business API CRMs for Dubai real estate lead capture and viewing bookings",
      "Bilingual English/Arabic Next.js corporate sites and luxury service booking portals",
      "Automated WhatsApp property/catalog broadcasts integrated with HubSpot, Zoho, or Salesforce",
      "Cross-platform iOS and Android customer loyalty and on-demand booking apps",
    ],
    featuredServiceSlugs: [
      "whatsapp-crm",
      "web-development",
      "mobile-app-development",
      "digital-marketing",
      "whatsapp-chatbot-development",
      "ai-solutions",
    ],
    nearbyLocationSlugs: ["singapore", "london", "birmingham"],
  },
  {
    slug: "singapore",
    city: "Singapore",
    country: "Singapore",
    headline: "Web Development & IT Services Company in Singapore",
    intro:
      "Singapore's business hub demands software that is fast, PDPA-conscious, and built to scale across APAC. Conveys partners with Singapore teams on custom web platforms, official WhatsApp CRM automation, mobile apps, and SaaS engineering — in-house team, fixed pricing.",
    metaTitle: "Web Development & IT Services in Singapore",
    metaDescription:
      "Singapore businesses choose Conveys for custom software, WhatsApp CRM, mobile apps, and SaaS development. In-house team, fixed pricing, SGT workday overlap.",
    overlapHours: "Full SGT (Singapore Time) business overlap with same-day standups and PR reviews",
    cloudAndCompliance: "PDPA-aligned workflows hosted in AWS Asia Pacific (ap-southeast-1 Singapore)",
    commercialModel: "Fixed SGD/USD sprint contracts with full code custody and SLA-backed support",
    useCases: [
      "Multi-agent WhatsApp CRM and AI concierge flows across English and APAC languages",
      "PDPA-compliant fintech, HR, and regional enterprise web applications hosted in Singapore",
      "Zero-downtime SaaS platform migrations and API integrations with Xero, Stripe, and PayNow",
      "Mobile companion apps in React Native supporting deep links and biometric authentication",
    ],
    featuredServiceSlugs: [
      "whatsapp-crm",
      "custom-software-development",
      "web-development",
      "mobile-app-development",
      "saas-product-development",
      "ai-solutions",
    ],
    nearbyLocationSlugs: ["dubai", "sydney", "melbourne"],
  },
  {
    slug: "new-york",
    city: "New York",
    country: "USA",
    headline: "Web Development & IT Services Company for New York Businesses",
    intro:
      "New York companies move fast and expect shipping velocity without agency fluff. Conveys delivers custom Next.js web software, SaaS platforms, mobile apps, and third-party API integrations for NY-based teams — fixed pricing, dedicated in-house engineers, and full IP ownership.",
    metaTitle: "Software & Web Development New York | Fixed",
    metaDescription:
      "New York businesses choose Conveys for custom software, SaaS products, mobile apps, and API integrations. In-house team, fixed pricing, EST-compatible delivery.",
    overlapHours: "08:30–12:30 EST / EDT live overlap paired with overnight feature commits ready by morning",
    cloudAndCompliance: "US East hosting (AWS us-east-1 N. Virginia / Vercel IAD1) with SOC2-ready logging",
    commercialModel: "Transparent fixed-fee USD milestones, weekly staging builds, and 100% IP ownership",
    useCases: [
      "High-velocity SaaS MVPs and customer portals integrating Stripe, Plaid, Salesforce, or OpenAI",
      "SEO-engineered Next.js marketing and conversion replatforms with sub-second Core Web Vitals",
      "Robust REST, GraphQL, and webhook middleware connecting ERP, CRM, and fulfillment APIs",
      "CI/CD test automation and production observability setups for lean engineering teams",
    ],
    featuredServiceSlugs: [
      "custom-software-development",
      "saas-product-development",
      "mobile-app-development",
      "api-integration-development",
      "devops-cicd",
      "web-development",
    ],
    nearbyLocationSlugs: ["toronto", "london", "vancouver"],
  },
]

export const LOCATION_SLUGS = LOCATIONS.map((l) => l.slug)
