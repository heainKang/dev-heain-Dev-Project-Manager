import dotenv from 'dotenv';
import { app, setupApp } from './app';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    await setupApp();
    
    app.listen(PORT, () => {
      console.log(`🌟 Server is running on port ${PORT}`);
      console.log(`📊 API endpoint: http://localhost:${PORT}/api`);
      console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();