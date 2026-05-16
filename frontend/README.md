# SQL Agent Frontend

A modern React frontend for the SQL Agent application built with Vite, React, and TypeScript.

## Features

- **User Authentication**: Secure login and registration system
- **Database Configuration**: Easy setup of database connections with table selection
- **Chat Interface**: Interactive chat with SQL database agent
- **Chat History**: View and access past conversations
- **Responsive Design**: Works on desktop and mobile devices with Tailwind CSS
- **Real-time Updates**: Live chat with database query responses

## Technology Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Router v7** - Client-side routing
- **Axios** - HTTP client
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library

## Prerequisites

- Node.js 18+ and npm

## Installation

1. Clone the repository or navigate to the frontend folder

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file (or copy `.env.example`):
   ```bash
   VITE_API_URL=http://localhost:8000
   ```

4. Update `VITE_API_URL` if your backend API is running on a different URL

## Development

Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## Building

Build for production:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

## Project Structure

```
src/
├── api/              # API client and endpoints
│   ├── client.ts    # Axios instance with interceptors
│   └── index.ts     # API endpoints definitions
├── components/       # Reusable React components
│   ├── ChatMessage.tsx      # Message display component
│   ├── DBConfigModal.tsx     # Database configuration modal
│   ├── ProtectedRoute.tsx    # Route protection wrapper
│   └── Sidebar.tsx          # Sidebar with chat history
├── context/         # React Context for state management
│   ├── AuthContext.tsx      # Authentication context
│   └── ChatContext.tsx      # Chat state context
├── pages/          # Full page components
│   ├── AuthPage.tsx        # Login/Register page
│   └── ChatPage.tsx        # Main chat interface
├── App.tsx         # Main app component with routing
├── App.css         # App styles
├── index.css       # Global styles with Tailwind
└── main.tsx        # Entry point
```

## API Integration

The frontend connects to the backend API with the following endpoints:

### Authentication
- `POST /register` - Register a new user
- `POST /login` - Login user

### Database Configuration
- `POST /agent-config` - Create new database configuration
- `PUT /agent-config/{thread_id}` - Update configuration
- `GET /agent-config/{thread_id}` - Get configuration

### Chat
- `POST /agent/invoke` - Send message to agent
- `GET /user/chats` - Get user's chat history

## Features Walkthrough

### 1. Authentication
- Users can register with username and password
- Login with credentials
- Auth tokens are stored in localStorage
- Automatic logout on token expiration

### 2. Database Setup
- Enter database URL
- System validates connection and shows available tables
- Select tables to work with
- Configuration is saved per chat thread

### 3. Chat Interface
- View past conversations in the sidebar
- Start new chat with database configuration
- Ask questions about your database
- Agent responds with SQL queries or data analysis
- Responsive design works on all screen sizes

### 4. Session Management
- Thread ID stored in sessionStorage
- Persists across page reloads within same session
- Sidebar shows all user's chat history

## Linting

Run ESLint to check code quality:
```bash
npm run lint
```

## Environment Variables

- `VITE_API_URL` - Backend API base URL (default: `http://localhost:8000`)

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Contributing

Feel free to open issues or submit pull requests for improvements.

## License

This project is part of the SQL Agent application.
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
