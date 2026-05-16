import apiClient from './client';

export interface RegisterPayload {
  user_name: string;
  password: string;
}

export interface LoginPayload {
  user_name: string;
  password: string;
}

export interface AuthResponse {
  status: string;
  message: string;
  data: {
    user_id?: number;
    auth_token?: string;
  };
}

export interface BaseDBConfig {
  db_type: string;
}

export interface SQLiteConfig extends BaseDBConfig {
  db_type: 'sqlite';
  database: string;
}

export interface PostgresConfig extends BaseDBConfig {
  db_type: 'postgres';
  username: string;
  password: string;
  host: string;
  port: number;
  database: string;
}

export interface MySQLConfig extends BaseDBConfig {
  db_type: 'mysql';
  username: string;
  password: string;
  host: string;
  port: number;
  database: string;
}

export interface SQLServerConfig extends BaseDBConfig {
  db_type: 'sqlserver';
  username: string;
  password: string;
  host: string;
  port: number;
  database: string;
  driver?: string;
}

export interface OracleConfig extends BaseDBConfig {
  db_type: 'oracle';
  username: string;
  password: string;
  host: string;
  port: number;
  service_name: string;
}

export interface DatabricksConfig extends BaseDBConfig {
  db_type: 'databricks';
  token: string;
  host: string;
  http_path: string;
}

export type DBConfig =
  | SQLiteConfig
  | PostgresConfig
  | MySQLConfig
  | SQLServerConfig
  | OracleConfig
  | DatabricksConfig;

export interface AgentConfigCreatePayload {
  db_config: DBConfig;
  include_tables: string;
  system_prompt?: string;
  save_config?: boolean;
}

export interface AgentConfigResponse {
  status: string;
  message: string;
  data: {
    agent_db_url?: string;
    db_name?: string;
    include_tables?: string;
    selected_tables?: string[];
    all_tables?: string[];
    system_prompt?: string;
    thread_id?: string;
    tables?: string[];
  };
}

export interface InvokeAgentPayload {
  user_input: string;
  thread_id?: string;
}

export interface InvokeAgentResponse {
  status: string;
  message: string;
  data: {
    thread_id: string;
    response: string;
  };
}

export interface HistoryResponse {
  status: string;
  message: string;
  data: {
    history: Array<[string, string]>;
  };
}

export interface ChatResponse {
  status: string;
  message: string;
  data: {
    chats: Array<{ thread_id: string; thread_name: string }>;
  };
}


// Auth endpoints
export const authAPI = {
  register: (payload: RegisterPayload) => apiClient.post<AuthResponse>('/register', payload),
  login: (payload: LoginPayload) => apiClient.post<AuthResponse>('/login', payload),
};

export interface AgentConfigUpdatePayload {
  include_tables: string;
  system_prompt?: string;
}

export interface GetDBTablesPayload {
  db_config: DBConfig;
}

// Agent config endpoints
export const agentAPI = {
  getTablesFromUrl: (payload: GetDBTablesPayload) =>
    apiClient.post<AgentConfigResponse>('/get-db-tables', payload),
  createConfig: (payload: Omit<AgentConfigCreatePayload, 'user_id'>) =>
    apiClient.post<AgentConfigResponse>('/agent-config', payload),
  updateConfig: (threadId: string, payload: AgentConfigUpdatePayload) =>
    apiClient.put<AgentConfigResponse>(`/agent-config/${threadId}`, payload),
  getConfig: (threadId: string) =>
    apiClient.get<AgentConfigResponse>(`/agent-config/${threadId}`),
  invokeAgent: (payload: InvokeAgentPayload) =>
    apiClient.post<InvokeAgentResponse>('/agent/invoke', payload),
  getHistory: (threadId: string) =>
    apiClient.get<HistoryResponse>(`/history/${threadId}`),
};

// User endpoints
export const userAPI = {
  getChats: () => apiClient.get<ChatResponse>('/user/chats'),
  getArchivedChats: () => apiClient.get<ChatResponse>('/user/archived-chats'),
  renameChat: (threadId: string, newName: string) =>
    apiClient.post('/user/chats/rename', { thread_id: threadId, new_name: newName }),
  archiveChat: (threadId: string) =>
    apiClient.post('/user/chats/archive', { thread_id: threadId }),
  unarchiveChat: (threadId: string) =>
    apiClient.post('/user/chats/unarchive', { thread_id: threadId }),
  deleteChat: (threadId: string) =>
    apiClient.post('/user/chats/delete', { thread_id: threadId }),
};
