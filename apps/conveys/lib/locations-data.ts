export type LocationData = {
  slug: string
  city: string
  country: string
  headline: string
  intro: string
  metaTitle: string
  metaDescription: string
  featuredServiceSlugs: string[]
}

export const LOCATIONS: LocationData[] = [
  {
    slug: "london",
    city: "London",
    country: "United Kingdom",
    headline: "Web Development & IT Services Company in London",
    intro:
      "Conveys works with businesses across London and the UK — from early-stage startups in Shoreditch to established enterprises in the City. We deliver web development, mobile apps, cloud infrastructure, and WhatsApp automation with a remote-first team that operates on UK business hours.",
    metaTitle: "Software & Web Development Company in London | Fixed Pricing",
    metaDescription:
      "London web development, custom Next.js apps, WhatsApp automation & cloud setups — UK business-hour overlap, transparent fixed pricing, and 100% IP ownership.",
    featuredServiceSlugs: [
      "web-development",
      "custom-software-development",
      "mobile-app-development",
      "cloud-infrastructure-setup",
      "managed-it-services",
      "devops-cicd",
    ],
  },
  {
    slug: "manchester",
    city: "Manchester",
    country: "United Kingdom",
    headline: "Web Development & IT Services Company in Manchester",
    intro:
      "Manchester's digital economy is growing fast and Conveys is here to support it. We work with businesses across Greater Manchester on web applications, mobile apps, managed IT services, and WhatsApp chatbot development — all at fixed pricing with a dedicated in-house team.",
    metaTitle: "Web Development & IT Services in Manchester | Fixed Pricing",
    metaDescription:
      "Manchester web development, mobile apps, managed IT & WhatsApp chatbots — delivered on UK business hours by an in-house engineering team at fixed pricing.",
    featuredServiceSlugs: [
      "web-development",
      "custom-software-development",
      "mobile-app-development",
      "managed-it-services",
      "whatsapp-chatbot-development",
    ],
  },
  {
    slug: "birmingham",
    city: "Birmingham",
    country: "United Kingdom",
    headline: "Web Development & IT Services Company in Birmingham",
    intro:
      "From the Jewellery Quarter to Digbeth, Birmingham's business community is embracing digital. Conveys supports Birmingham businesses with web development, custom software, mobile apps, and managed IT services — delivered by an in-house team at transparent, fixed prices.",
    metaTitle: "Web Development & IT Services in Birmingham | Fixed Pricing",
    metaDescription:
      "Birmingham custom software, web apps, mobile development & managed IT — fixed pricing, UK business-hour delivery, and 100% IP ownership.",
    featuredServiceSlugs: [
      "web-development",
      "custom-software-development",
      "mobile-app-development",
      "managed-it-services",
      "cloud-infrastructure-setup",
    ],
  },
  {
    slug: "sydney",
    city: "Sydney",
    country: "Australia",
    headline: "Web Development & IT Services Company for Sydney Businesses",
    intro:
      "Conveys works with Sydney businesses and Australian startups to build web applications, mobile apps, SaaS products, and cloud infrastructure. We operate on AEST-compatible hours and deliver at fixed pricing with full IP ownership.",
    metaTitle: "Web Development & IT Services for Sydney Businesses",
    metaDescription:
      "Sydney businesses choose Conveys for web development, mobile apps, SaaS products, and cloud infrastructure. In-house team, fixed pricing, AEST-compatible delivery.",
    featuredServiceSlugs: [
      "web-development",
      "mobile-app-development",
      "saas-product-development",
      "cloud-infrastructure-setup",
      "custom-software-development",
    ],
  },
  {
    slug: "melbourne",
    city: "Melbourne",
    country: "Australia",
    headline: "Web Development & IT Services Company for Melbourne Businesses",
    intro:
      "Melbourne's vibrant startup and enterprise ecosystem deserves software that works. Conveys builds web applications, mobile apps, and UX-focused digital products for Melbourne businesses — fixed pricing, in-house engineers, full IP ownership.",
    metaTitle: "Web Development & IT Services for Melbourne Businesses",
    metaDescription:
      "Melbourne businesses choose Conveys for web development, mobile apps, UX design, and SaaS products. In-house team, fixed pricing, AEST-compatible delivery.",
    featuredServiceSlugs: [
      "web-development",
      "mobile-app-development",
      "custom-software-development",
      "saas-product-development",
      "ui-ux-design",
    ],
  },
  {
    slug: "toronto",
    city: "Toronto",
    country: "Canada",
    headline: "Web Development & IT Services Company for Toronto Businesses",
    intro:
      "Toronto is one of North America's fastest-growing tech hubs, and Conveys is built for its pace. We deliver custom software, SaaS products, mobile apps, and cloud infrastructure for Toronto businesses — fixed pricing and in-house engineers who are accountable for your outcome.",
    metaTitle: "Web Development & IT Services for Toronto Businesses",
    metaDescription:
      "Toronto businesses choose Conveys for custom software, SaaS products, mobile apps, and cloud infrastructure. In-house team, fixed pricing, EST-compatible delivery.",
    featuredServiceSlugs: [
      "custom-software-development",
      "saas-product-development",
      "mobile-app-development",
      "cloud-infrastructure-setup",
      "devops-cicd",
    ],
  },
  {
    slug: "vancouver",
    city: "Vancouver",
    country: "Canada",
    headline: "Web Development & IT Services Company for Vancouver Businesses",
    intro:
      "Vancouver's tech community is world-class, and Conveys builds software to match. From custom web applications and APIs to SaaS products and cloud infrastructure, we deliver for Vancouver businesses at fixed pricing with full transparency and IP ownership.",
    metaTitle: "Web Development & IT Services for Vancouver Businesses",
    metaDescription:
      "Vancouver businesses choose Conveys for custom software, SaaS products, API development, and cloud infrastructure. In-house team, fixed pricing, PST-compatible delivery.",
    featuredServiceSlugs: [
      "custom-software-development",
      "saas-product-development",
      "mobile-app-development",
      "cloud-infrastructure-setup",
      "api-integration-development",
    ],
  },
  {
    slug: "dubai",
    city: "Dubai",
    country: "UAE",
    headline: "Web Development & IT Services Company in Dubai",
    intro:
      "Dubai's businesses are among the most digitally ambitious in the world. Conveys delivers web development, WhatsApp CRM solutions, mobile apps, and digital marketing for Dubai and UAE businesses — with Gulf market awareness and full Arabic-language support.",
    metaTitle: "Web Development & IT Services Company in Dubai",
    metaDescription:
      "Dubai businesses choose Conveys for web development, WhatsApp CRM, mobile apps, and digital marketing. In-house team, fixed pricing, Gulf market expertise.",
    featuredServiceSlugs: [
      "whatsapp-crm",
      "web-development",
      "mobile-app-development",
      "digital-marketing",
      "whatsapp-chatbot-development",
    ],
  },
  {
    slug: "singapore",
    city: "Singapore",
    country: "Singapore",
    headline: "Web Development & IT Services Company in Singapore",
    intro:
      "Singapore's business environment demands software that is fast, secure, and scalable. Conveys works with Singapore businesses to build custom software, WhatsApp CRM solutions, mobile apps, and SaaS platforms — fixed pricing, in-house team.",
    metaTitle: "Web Development & IT Services Company in Singapore",
    metaDescription:
      "Singapore businesses choose Conveys for custom software, WhatsApp CRM, mobile apps, and SaaS development. In-house team, fixed pricing, SGT-compatible delivery.",
    featuredServiceSlugs: [
      "whatsapp-crm",
      "custom-software-development",
      "web-development",
      "mobile-app-development",
      "saas-product-development",
    ],
  },
  {
    slug: "new-york",
    city: "New York",
    country: "USA",
    headline: "Web Development & IT Services Company for New York Businesses",
    intro:
      "New York businesses move fast and expect the same from their tech partners. Conveys delivers custom software, SaaS products, mobile apps, and API integrations for NY-based companies — at fixed pricing, with a dedicated in-house team and full IP ownership.",
    metaTitle: "Web Development & IT Services for New York Businesses",
    metaDescription:
      "New York businesses choose Conveys for custom software, SaaS products, mobile apps, and API development. In-house team, fixed pricing, EST-compatible delivery.",
    featuredServiceSlugs: [
      "custom-software-development",
      "saas-product-development",
      "mobile-app-development",
      "api-integration-development",
      "devops-cicd",
    ],
  },
]

export const LOCATION_SLUGS = LOCATIONS.map((l) => l.slug)
