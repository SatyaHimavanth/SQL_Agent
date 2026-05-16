# SQL Agent Frontend Setup

Follow these steps to set up and run the frontend locally.

## Prerequisites
- Node.js (v18 or higher)
- npm

## Setup Commands

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Setup Tailwind CSS**
   Tailwind is already configured in this project with PostCSS. No additional setup steps are required after `npm install`.

3. **Environment Variables**
   Create a `.env` file in the root directory and add your backend API URL:
   ```env
   VITE_API_URL=http://localhost:8000
   ```

4. **Run the Project**
   ```bash
   npm run dev
   ```

5. **Build for Production**
   ```bash
   npm run build
   ```
