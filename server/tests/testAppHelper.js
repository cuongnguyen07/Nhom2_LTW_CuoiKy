import http from 'node:http';
import { Duplex } from 'node:stream';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'nhom2_ltw_secret_key_2026';

export const IDS = {
  landlordId: '65f000000000000000000001',
  tenantAId: '65f000000000000000000002',
  tenantBId: '65f000000000000000000003',
  houseId: '65f000000000000000000010',
  roomAId: '65f000000000000000000021',
  roomBId: '65f000000000000000000022',
  contractAId: '65f000000000000000000031',
  readingAId: '65f000000000000000000041',
  invoiceAId: '65f000000000000000000051',
  invoiceBId: '65f000000000000000000052',
};

export const signTestToken = (userId, role, email) =>
  jwt.sign({ userId, role, email }, process.env.JWT_SECRET, { expiresIn: '1h' });

export const wrapQuery = (resolvedValue) => ({
  populate() {
    return this;
  },
  select() {
    return this;
  },
  sort() {
    return this;
  },
  skip() {
    return this;
  },
  limit() {
    return this;
  },
  lean() {
    return this;
  },
  then(onFulfilled, onRejected) {
    return Promise.resolve(resolvedValue).then(onFulfilled, onRejected);
  },
});

export const invokeExpressApp = (app, { method = 'GET', url, headers = {}, body = null }) =>
  new Promise((resolve, reject) => {
    const rawBody = body ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    const reqSocket = new Duplex({
      read() {},
      write(_chunk, _enc, cb) {
        cb();
      },
    });
    reqSocket.remoteAddress = '127.0.0.1';

    const req = new http.IncomingMessage(reqSocket);
    req.method = method;
    req.url = url;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    if (rawBody) {
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(rawBody.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.assignSocket(reqSocket);

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      const raw = Buffer.concat(chunks);
      const headerEndIdx = raw.indexOf('\r\n\r\n');
      const bodyBuffer = headerEndIdx !== -1 ? raw.subarray(headerEndIdx + 4) : raw;
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        buffer: bodyBuffer,
        json: () => JSON.parse(bodyBuffer.toString('utf8')),
      });
      return origEnd(chunk, encoding, cb);
    };

    res.on('error', reject);
    app(req, res);

    if (rawBody) req.push(rawBody);
    req.push(null);
  });

export const buildSampleInvoiceB = () => ({
  _id: IDS.invoiceBId,
  roomId: {
    _id: IDS.roomBId,
    roomNumber: 'P102',
    boardingHouseId: {
      _id: IDS.houseId,
      name: 'Nhà trọ Hoa Mai',
      address: 'Hà Nội',
      landlordId: IDS.landlordId,
    },
  },
  contractId: { _id: '65f000000000000000000032' },
  tenantId: { _id: IDS.tenantBId, fullName: 'Lê Thị Bình', email: 'nguoithueB@nhatro.vn' },
  utilityReadingId: {
    oldElectricity: 300,
    newElectricity: 350,
    oldWater: 10,
    newWater: 14,
  },
  month: 12,
  year: 2026,
  roomFee: 3200000,
  electricityUsage: 50,
  electricityFee: 175000,
  waterUsage: 4,
  waterFee: 80000,
  serviceFee: 100000,
  totalAmount: 3555000,
  status: 'Chưa thu',
  save: async function save() {
    return this;
  },
});
