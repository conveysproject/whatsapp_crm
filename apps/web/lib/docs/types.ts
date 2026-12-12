export interface DocImage {
  src: string
  alt: string
  caption?: string
}

export interface DocCodeBlock {
  title?: string
  language: string
  code: string
}

export interface DocEndpoint {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  path: string
  summary?: string
}

export interface DocField {
  name: string
  type: string
  required?: boolean
  description: string
}

export interface DocSection {
  heading?: string
  paragraphs?: string[]
  steps?: string[]
  endpoints?: DocEndpoint[]
  fields?: DocField[]
  codeBlocks?: DocCodeBlock[]
  tip?: string
  warning?: string
  note?: string
  image?: DocImage
}

export interface DocFaq {
  question: string
  answer: string
}

export interface DocArticle {
  title: string
  slug: string
  description: string
  sections: DocSection[]
  faqs?: DocFaq[]
}

export interface DocCategory {
  title: string
  slug: string
  description: string
  icon: string
  colorHex: string
  bgHex: string
  articles: DocArticle[]
}
