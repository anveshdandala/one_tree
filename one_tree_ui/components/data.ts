import type { Branch, RelationshipEdge, StepNode, UserObjective } from './types';

export const INITIAL_BRANCHES: Branch[] = [
  { id: 'web-dev', title: 'Web Development' },
  { id: 'ai-ml', title: 'AI / ML' },
  { id: 'internship-prep', title: 'Internship Prep' },
];

export const INITIAL_NODES: StepNode[] = [
  {
    id: 'web-html',
    branchId: 'web-dev',
    title: 'HTML & Semantic DOM',
    shortDescription: 'Build accessible document structures with semantic HTML.',
    completed: true,
    notes: 'Review semantic landmarks and accessible naming.',
    markdownContent: '# HTML & Semantic DOM',
    resources: [],
    substeps: [
      { id: 'web-html-1', text: 'Structure semantic tags', completed: true },
      { id: 'web-html-2', text: 'Audit accessibility attributes', completed: true },
    ],
    x: 130,
    y: 120,
  },
  {
    id: 'web-css',
    branchId: 'web-dev',
    title: 'CSS Grid & Flexbox Layouts',
    shortDescription: 'Create fluid layouts with predictable responsive behavior.',
    completed: true,
    notes: 'Validate layout behavior at the main responsive breakpoints.',
    markdownContent: '# CSS Grid & Flexbox',
    resources: [],
    substeps: [
      { id: 'web-css-1', text: 'Build grid layouts', completed: true },
      { id: 'web-css-2', text: 'Check responsive breakpoints', completed: true },
    ],
    x: 410,
    y: 120,
  },
  {
    id: 'web-next',
    branchId: 'web-dev',
    title: 'Next.js App Router',
    shortDescription: 'Use server components, routes, and streaming boundaries.',
    completed: false,
    notes: 'Integrate loading and error boundaries.',
    markdownContent: '# Next.js App Router',
    resources: [],
    substeps: [
      { id: 'web-next-1', text: 'Declare route metadata', completed: false },
      { id: 'web-next-2', text: 'Simulate stream transitions', completed: false },
    ],
    x: 690,
    y: 120,
  },
  {
    id: 'ai-linear-algebra',
    branchId: 'ai-ml',
    title: 'Linear Algebra & Gradients',
    shortDescription: 'Understand the mathematical foundations behind model training.',
    completed: true,
    notes: 'Practice vector and matrix operations.',
    markdownContent: '# Linear Algebra & Gradients',
    resources: [],
    substeps: [
      { id: 'ai-linear-1', text: 'Review vector operations', completed: true },
      { id: 'ai-linear-2', text: 'Trace gradient updates', completed: true },
    ],
    x: 130,
    y: 320,
  },
  {
    id: 'ai-transformers',
    branchId: 'ai-ml',
    title: 'Transformers & Encoders',
    shortDescription: 'Explore attention, encoders, and sequence representations.',
    completed: false,
    notes: 'Compare self-attention and recurrent sequence processing.',
    markdownContent: '# Transformers & Encoders',
    resources: [],
    substeps: [
      { id: 'ai-transformers-1', text: 'Map attention inputs', completed: false },
      { id: 'ai-transformers-2', text: 'Explain encoder layers', completed: false },
    ],
    x: 410,
    y: 320,
  },
  {
    id: 'career-portfolio',
    branchId: 'internship-prep',
    title: 'System Design Portfolio',
    shortDescription: 'Turn completed work into clear, verifiable portfolio artifacts.',
    completed: false,
    notes: 'Summarize design decisions and measurable outcomes.',
    markdownContent: '# System Design Portfolio',
    resources: [],
    substeps: [
      { id: 'career-portfolio-1', text: 'Document a system diagram', completed: false },
      { id: 'career-portfolio-2', text: 'Write the project summary', completed: false },
    ],
    x: 690,
    y: 320,
  },
];

export const INITIAL_EDGES: RelationshipEdge[] = [
  { id: 'web-html-css', from: 'web-html', to: 'web-css' },
  { id: 'web-css-next', from: 'web-css', to: 'web-next' },
  { id: 'ai-linear-transformers', from: 'ai-linear-algebra', to: 'ai-transformers' },
  { id: 'web-css-portfolio', from: 'web-css', to: 'career-portfolio' },
  { id: 'ai-transformers-portfolio', from: 'ai-transformers', to: 'career-portfolio' },
];

export const MOCK_OBJECTIVES: UserObjective[] = [
  {
    id: 'frontend-engineer',
    title: 'Frontend Engineer',
    targetBranch: 'web-dev',
    requiredNodes: ['web-html', 'web-css', 'web-next'],
  },
  {
    id: 'applied-ai-builder',
    title: 'Applied AI Builder',
    targetBranch: 'ai-ml',
    requiredNodes: ['ai-linear-algebra', 'ai-transformers', 'career-portfolio'],
  },
];
