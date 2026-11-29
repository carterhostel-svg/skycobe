import { webhook as handler } from '../../server/paystack.js';
export default handler;
export const config = { api: { bodyParser: false } };
