import type { Entry, EntryLink, Source, Tag } from '@/services/db/types'

const now = new Date()
const daysAgo = (d: number) =>
  new Date(now.getTime() - d * 86400000).toISOString()

export const initialSources: Source[] = [
  {
    id: 'src-1',
    title: 'Государство',
    author: 'Платон',
    type: 'book',
    publicationYear: -380,
    description: 'Диалог о справедливости и идеальном государстве.',
    createdAt: daysAgo(30),
    updatedAt: daysAgo(2),
  },
  {
    id: 'src-2',
    title: 'Как делать полезные заметки',
    author: 'Сёренсон',
    type: 'book',
    publicationYear: 2017,
    createdAt: daysAgo(14),
    updatedAt: daysAgo(1),
  },
  {
    id: 'src-3',
    title: 'Building a Second Brain',
    author: 'Tiago Forte',
    type: 'article',
    url: 'https://example.com/second-brain',
    createdAt: daysAgo(7),
    updatedAt: daysAgo(7),
  },
]

export const initialTags: Tag[] = [
  {
    id: 'tag-1',
    name: 'философия',
    color: '#8a9664',
    createdAt: daysAgo(20),
    updatedAt: daysAgo(20),
  },
  {
    id: 'tag-2',
    name: 'метод',
    color: '#6f7d4f',
    createdAt: daysAgo(10),
    updatedAt: daysAgo(10),
  },
  {
    id: 'tag-3',
    name: 'справедливость',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
  },
]

export const initialEntries: Entry[] = [
  {
    id: 'ent-1',
    sourceId: 'src-1',
    type: 'excerpt',
    content:
      'Справедливость есть добродетель души и государства, когда каждая часть исполняет своё дело.',
    comment: 'Связать с заметкой о разделении труда в мыслях.',
    page: '433',
    tagIds: ['tag-1', 'tag-3'],
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
  },
  {
    id: 'ent-2',
    sourceId: 'src-2',
    type: 'excerpt',
    content:
      'Постоянные, маленькие записи надёжнее, чем редкие «идеальные» конспекты.',
    page: '42',
    tagIds: ['tag-2'],
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
  },
  {
    id: 'ent-3',
    type: 'note',
    title: 'Цепочка: источник → мысль',
    content:
      'Фрагмент без контекста теряет смысл. Источник даёт опору, заметка — синтез.\n\nСм. также [[Справедливость как порядок|ent-4]]',
    tagIds: ['tag-2'],
    createdAt: daysAgo(2),
    updatedAt: daysAgo(1),
  },
  {
    id: 'ent-4',
    type: 'note',
    title: 'Справедливость как порядок',
    content: 'Мысль: порядок в записях отражает порядок в понимании.',
    tagIds: ['tag-3'],
    createdAt: daysAgo(4),
    updatedAt: daysAgo(4),
  },
]

export const initialLinks: EntryLink[] = [
  {
    id: 'link-1',
    sourceEntryId: 'ent-3',
    targetEntryId: 'ent-4',
    relationType: 'reference',
    createdAt: daysAgo(2),
  },
]