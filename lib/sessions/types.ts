export type Session = {
  id: string;
  name: string;
  entryAgentId: string | null;
  createdAt: string;
};

export type CreateSessionInput = {
  name: string;
};
