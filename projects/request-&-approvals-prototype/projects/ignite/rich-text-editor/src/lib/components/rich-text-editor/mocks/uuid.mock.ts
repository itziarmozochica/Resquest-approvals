jest.mock('uuid', () => ({ v4: (): string => 'mock-uuid' }));
