import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    let uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/quan_ly_nha_tro';

    if (process.env.USE_MEMORY_DB === 'true') {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      uri = mongod.getUri('quan_ly_nha_tro');
      console.log('Đang chạy MongoDB Memory Server (chế độ dev tạm thời)');
    }

    const conn = await mongoose.connect(uri, {
      family: 4,
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`Đã kết nối MongoDB: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Lỗi kết nối MongoDB: ${error.message}`);
    if (error.message.includes('ENOTFOUND') || error.message.includes('Atlas')) {
      console.error(
        'Gợi ý: Hostname MongoDB Atlas không phân giải được (NXDOMAIN) hoặc cụm đang tạm dừng. ' +
          'Hãy kiểm tra lại chuỗi kết nối trên Atlas, dùng mongodb://127.0.0.1:27017/quan_ly_nha_tro, hoặc bật USE_MEMORY_DB=true trong server/.env để dev tạm thời.'
      );
    }
    process.exit(1);
  }
};

export default connectDB;
