import type { Client } from '../schemas/client.schema';

const INITIAL_MOCK_CLIENTS: Client[] = [
  { id: 'cli-ait', name: 'AIT', createdAt: '2024-03-12T00:00:00.000Z', activeProjectCount: 2 },
  {
    id: 'cli-allianz',
    name: 'ALLIANZ',
    createdAt: '2023-08-01T00:00:00.000Z',
    activeProjectCount: 1,
  },
  {
    id: 'cli-altevia',
    name: 'ALTEVIA',
    createdAt: '2024-01-20T00:00:00.000Z',
    activeProjectCount: 0,
  },
  {
    id: 'cli-covsignec',
    name: 'COVSIGNEC',
    createdAt: '2022-11-05T00:00:00.000Z',
    activeProjectCount: 3,
  },
  { id: 'cli-eg', name: 'EG', createdAt: '2024-06-18T00:00:00.000Z', activeProjectCount: 0 },
  {
    id: 'cli-everest',
    name: 'EVEREST',
    createdAt: '2021-04-09T00:00:00.000Z',
    activeProjectCount: 1,
  },
  {
    id: 'cli-internal',
    name: 'Internal',
    createdAt: '2020-01-01T00:00:00.000Z',
    activeProjectCount: 0,
  },
  {
    id: 'cli-sanofi',
    name: 'SANOFI',
    createdAt: '2024-02-14T00:00:00.000Z',
    activeProjectCount: 4,
  },
];

let store: Client[] = [...INITIAL_MOCK_CLIENTS];

export const getMockClientsStore = (): Client[] => store;

export const setMockClientsStore = (next: Client[]): void => {
  store = next;
};

export const resetMockClientsStore = (): void => {
  store = [...INITIAL_MOCK_CLIENTS];
};
