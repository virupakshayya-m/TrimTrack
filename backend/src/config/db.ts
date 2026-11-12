import mongoose from 'mongoose';

export const connectDB = async () => {
  let uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/salonqueue';

  // Clean any accidental trailing slashes from query strings like ?appName=Cluster0/
  if (uri.endsWith('/')) {
    uri = uri.slice(0, -1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      dbName: "saloneDB",
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error: any) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.error(`Troubleshooting tips:`);
    console.error(`1. Ensure your IP address is whitelisted in MongoDB Atlas (Network Access -> Allow 0.0.0.0/0).`);
    console.error(`2. Verify your internet connection and DNS settings.`);
    console.error(`3. Or run a local MongoDB instance: mongod --dbpath <path>`);
  }
};
