import React, { useState, useEffect } from 'react';
import { X, Database, Terminal, Check, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';
import { agentAPI } from '../api';
import type { DBConfig } from '../api';
import { useChat } from '../context/ChatContext';
import { useTheme } from '../hooks/useTheme';

interface DBConfigModalProps {
  onClose: () => void;
  onConfigured: (threadId: string) => void;
  threadId: string; // "new" or thread UUID
}

type DBType = 'sqlite' | 'postgres' | 'mysql' | 'sqlserver' | 'oracle' | 'databricks';

const DBConfigModal = ({
  onClose,
  onConfigured,
  threadId
}: DBConfigModalProps) => {
  const { theme } = useTheme();
  const [dbType, setDbType] = useState<DBType>('postgres');

  // Dynamic fields state
  const [dbPath, setDbPath] = useState(''); // for sqlite
  const [host, setHost] = useState('');
  const [port, setPort] = useState<number>(5432);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [database, setDatabase] = useState('');
  const [serviceName, setServiceName] = useState(''); // for oracle
  const [token, setToken] = useState(''); // for databricks
  const [httpPath, setHttpPath] = useState(''); // for databricks
  const [driver, setDriver] = useState('ODBC Driver 18 for SQL Server'); // for sqlserver

  const [tables, setTables] = useState<string[]>([]);
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set());
  const [systemPrompt, setSystemPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('error');
  const [step, setStep] = useState<'config' | 'tables'>(threadId === 'new' ? 'config' : 'tables');
  const { setDbName } = useChat();

  useEffect(() => {
    if (threadId !== 'new') {
      fetchExistingConfig();
    }
  }, [threadId]);

  const fetchExistingConfig = async () => {
    setLoading(true);
    try {
      const response = await agentAPI.getConfig(threadId);
      const data = response.data.data;
      if (data.system_prompt) setSystemPrompt(data.system_prompt);

      // Use selected_tables and all_tables from the response structure
      const selected = data.selected_tables || [];
      const all = data.all_tables || [];

      setTables(all);
      setSelectedTables(new Set(selected));

      const dbNameDisplay = data.agent_db_url?.split('/').pop()?.split('?')[0] || 'Database';
      setDbName(dbNameDisplay);
    } catch (error) {
      console.error('Failed to fetch existing config:', error);
      setMessageType('error');
      setMessage('Failed to fetch configuration');
    } finally {
      setLoading(false);
    }
  };

  const getDBConfig = (): DBConfig => {
    switch (dbType) {
      case 'sqlite':
        return { db_type: 'sqlite', database: dbPath };
      case 'postgres':
        return { db_type: 'postgres', host, port, username, password, database };
      case 'mysql':
        return { db_type: 'mysql', host, port, username, password, database };
      case 'sqlserver':
        return { db_type: 'sqlserver', host, port, username, password, database, driver };
      case 'oracle':
        return { db_type: 'oracle', host, port, username, password, service_name: serviceName };
      case 'databricks':
        return { db_type: 'databricks', host, token, http_path: httpPath };
      default:
        throw new Error('Unsupported database type');
    }
  };

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const dbConfig = getDBConfig();
      const response = await agentAPI.getTablesFromUrl({ db_config: dbConfig });
      if (response.data.data.all_tables) {
        setTables(response.data.data.all_tables);
        setSelectedTables(new Set(response.data.data.all_tables));

        // Derive a display name for the sidebar
        let displayName = 'Database';
        if (dbType === 'sqlite') displayName = dbPath.split('/').pop() || 'SQLite';
        else displayName = database || (dbType === 'oracle' ? serviceName : dbType);

        setDbName(displayName);
        setStep('tables');
        setMessageType('success');
        setMessage('Connected successfully');
      } else {
        setMessageType('error');
        setMessage(response.data.message || 'Failed to fetch tables');
      }
    } catch (error) {
      setMessageType('error');
      const errMsg = (error as any).response?.data?.message || 'Failed to connect';
      setMessage(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const toggleTable = (table: string) => {
    const newSelected = new Set(selectedTables);
    if (newSelected.has(table)) {
      newSelected.delete(table);
    } else {
      newSelected.add(table);
    }
    setSelectedTables(newSelected);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTables.size === 0) return;
    setLoading(true);
    setMessage('');

    try {
      const includeTables = Array.from(selectedTables).join(',');

      if (threadId === 'new') {
        const dbConfig = getDBConfig();
        const response = await agentAPI.createConfig({
          db_config: dbConfig,
          include_tables: includeTables,
          system_prompt: systemPrompt,
          save_config: true
        });
        const newThreadId = response.data.data.thread_id;
        if (newThreadId) {
          setMessageType('success');
          setMessage('Created successfully!');
          setTimeout(() => onConfigured(newThreadId), 500);
        }
      } else {
        await agentAPI.updateConfig(threadId, {
          include_tables: includeTables,
          system_prompt: systemPrompt
        });
        setMessageType('success');
        setMessage('Updated successfully!');
        setTimeout(() => onConfigured(threadId), 500);
      }
    } catch (error) {
      setMessageType('error');
      const errMsg = (error as any).response?.data?.message || 'Failed to save';
      setMessage(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const renderConfigFields = () => {
    switch (dbType) {
      case 'sqlite':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2">Database Path</label>
              <input
                type="text"
                value={dbPath}
                onChange={(e) => setDbPath(e.target.value)}
                placeholder="/path/to/database.db or :memory:"
                required
                className="form-input"
              />
            </div>
          </div>
        );
      case 'postgres':
      case 'mysql':
      case 'sqlserver':
      case 'oracle':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Host</label>
                <input
                  type="text"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="localhost"
                  required
                  className="form-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Port</label>
                <input
                  type="number"
                  value={port}
                  onChange={(e) => setPort(parseInt(e.target.value))}
                  required
                  className="form-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="form-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="form-input"
                />
              </div>
            </div>
            {dbType !== 'oracle' ? (
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Database Name</label>
                <input
                  type="text"
                  value={database}
                  onChange={(e) => setDatabase(e.target.value)}
                  required
                  className="form-input"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Service Name</label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  required
                  className="form-input"
                />
              </div>
            )}
            {dbType === 'sqlserver' && (
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Driver</label>
                <input
                  type="text"
                  value={driver}
                  onChange={(e) => setDriver(e.target.value)}
                  className="form-input"
                />
              </div>
            )}
          </div>
        );
      case 'databricks':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2">Host</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="adb-xxx.azuredatabricks.net"
                required
                className="form-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2">Token</label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
                className="form-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2">HTTP Path</label>
              <input
                type="text"
                value={httpPath}
                onChange={(e) => setHttpPath(e.target.value)}
                placeholder="/sql/1.0/endpoints/xxx"
                required
                className="form-input"
              />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '480px',
        backgroundColor: theme === 'dark' ? '#2f2f2f' : '#ffffff',
        borderRadius: '12px',
        border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#10a37f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {step === 'config' ? (
              <Database size={20} style={{ color: 'white' }} />
            ) : (
              <Terminal size={20} style={{ color: 'white' }} />
            )}
          </div>
          <div>
            <h2 style={{ fontSize: '14px', fontWeight: '600', color: theme === 'dark' ? '#ececec' : '#111827', margin: 0 }}>
              {step === 'config' ? 'Connect Database' : 'Select Tables'}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  backgroundColor: step === 'config' ? 'rgba(16, 163, 127, 0.2)' : (theme === 'dark' ? '#424242' : '#e5e7eb'),
                  color: step === 'config' ? '#10a37f' : (theme === 'dark' ? '#8e8e8e' : '#9ca3af'),
                }}
              >
                Step 1
              </span>
              <ChevronRight size={12} style={{ color: theme === 'dark' ? '#565656' : '#d1d5db' }} />
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  backgroundColor: step === 'tables' ? 'rgba(16, 163, 127, 0.2)' : (theme === 'dark' ? '#424242' : '#e5e7eb'),
                  color: step === 'tables' ? '#10a37f' : (theme === 'dark' ? '#8e8e8e' : '#9ca3af'),
                }}
              >
                Step 2
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            padding: '8px',
            borderRadius: '8px',
            background: 'none',
            border: 'none',
            color: theme === 'dark' ? '#8e8e8e' : '#9ca3af',
            cursor: 'pointer'
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: '24px' }}>
        {step === 'config' ? (
          <form onSubmit={handleConfigSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: theme === 'dark' ? '#b4b4b4' : '#6b7280', marginBottom: '8px' }}>
                Database Type
              </label>
              <select
                value={dbType}
                onChange={(e) => {
                  const newType = e.target.value as DBType;
                  setDbType(newType);
                  // Update default port based on type
                  if (newType === 'postgres') setPort(5432);
                  if (newType === 'mysql') setPort(3306);
                  if (newType === 'sqlserver') setPort(1433);
                  if (newType === 'oracle') setPort(1521);
                }}
                disabled={loading}
                className="form-input"
                style={{ 
                  appearance: 'auto',
                  backgroundColor: theme === 'dark' ? '#171717' : '#f3f4f6',
                  color: theme === 'dark' ? '#ececec' : '#111827',
                  border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                  padding: '8px 12px',
                  borderRadius: '6px',
                  width: '100%',
                  fontFamily: 'inherit'
                }}
              >
                <option value="postgres">PostgreSQL</option>
                <option value="mysql">MySQL</option>
                <option value="sqlite">SQLite</option>
                <option value="sqlserver">SQL Server</option>
                <option value="oracle">Oracle</option>
                <option value="databricks">Databricks</option>
              </select>
            </div>

            {renderConfigFields()}

            {message && (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginTop: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: messageType === 'success' ? 'rgba(16, 163, 127, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: messageType === 'success' ? '#10a37f' : '#ef4444',
                }}
              >
                {messageType === 'error' && <AlertCircle size={14} />}
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{ 
                marginTop: '24px',
                backgroundColor: '#10a37f',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                padding: '10px 16px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : 'Connect'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleFinalSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: theme === 'dark' ? '#b4b4b4' : '#6b7280', marginBottom: '8px' }}>
                Systemprompt
              </label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Enter custom instructions for the agent (e.g. 'Only use specific tables...')"
                disabled={loading}
                className="form-input"
                style={{
                  minHeight: '80px',
                  resize: 'vertical',
                  backgroundColor: theme === 'dark' ? '#212121' : '#f3f4f6',
                  border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                  borderRadius: '8px',
                  padding: '10px 12px',
                  color: theme === 'dark' ? '#ececec' : '#111827',
                  fontSize: '13px',
                  width: '100%',
                  outline: 'none',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ fontSize: '12px', fontWeight: '500', color: theme === 'dark' ? '#b4b4b4' : '#6b7280' }}>
                  Available Tables *
                </label>
                <span style={{ fontSize: '12px', color: '#10a37f' }}>
                  {selectedTables.size} selected
                </span>
              </div>

              <div
                style={{
                  backgroundColor: theme === 'dark' ? '#212121' : '#f3f4f6',
                  border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                  borderRadius: '8px',
                  padding: '12px',
                  maxHeight: '240px',
                  overflowY: 'auto'
                }}
              >
                <div style={{ display: tables.length > 0 ? 'grid' : 'block', gridTemplateColumns: tables.length > 0 ? 'repeat(2, 1fr)' : 'none', gap: '8px' }}>
                  {tables.length === 0 ? (
                    <div style={{ color: theme === 'dark' ? '#8e8e8e' : '#9ca3af', fontSize: '12px', textAlign: 'center', padding: '12px' }}>
                      No tables found or still loading...
                    </div>
                  ) : (
                    tables.map((table) => (
                      <button
                        type="button"
                        key={table}
                        onClick={() => toggleTable(table)}
                        disabled={loading}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '10px',
                          borderRadius: '8px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          border: selectedTables.has(table) ? '1px solid rgba(16, 163, 127, 0.3)' : '1px solid transparent',
                          backgroundColor: selectedTables.has(table) ? 'rgba(16, 163, 127, 0.1)' : 'transparent',
                          color: theme === 'dark' ? '#ececec' : '#111827'
                        }}
                      >
                        <div
                          style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: selectedTables.has(table) ? '#10a37f' : '#424242',
                            border: selectedTables.has(table) ? 'none' : '1px solid #565656',
                            flexShrink: 0
                          }}
                        >
                          {selectedTables.has(table) && <Check size={10} style={{ color: 'white' }} />}
                        </div>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: '500',
                            color: selectedTables.has(table) ? (theme === 'dark' ? '#ececec' : '#111827') : (theme === 'dark' ? '#8e8e8e' : '#9ca3af'),
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {table}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            {message && (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: messageType === 'success' ? 'rgba(16, 163, 127, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: messageType === 'success' ? '#10a37f' : '#ef4444',
                }}
              >
                {messageType === 'error' && <AlertCircle size={14} />}
                {message}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <button
                type="button"
                onClick={() => {
                  setStep('config');
                  setMessage('');
                }}
                disabled={loading}
                className="btn-secondary"
                style={{
                  backgroundColor: 'transparent',
                  border: `1px solid ${theme === 'dark' ? '#424242' : '#d1d5db'}`,
                  color: theme === 'dark' ? '#ececec' : '#111827',
                  borderRadius: '6px',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || selectedTables.size === 0}
                className="btn-primary"
                style={{
                  backgroundColor: '#10a37f',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : 'Continue'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default DBConfigModal;
