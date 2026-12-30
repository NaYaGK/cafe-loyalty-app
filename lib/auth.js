import { cookies } from 'next/headers';
import { createHmac } from 'crypto';
export const token = () => {
  if (!process.env.STAFF_PASSWORD) throw new Error('STAFF_PASSWORD is not set');
  return createHmac('sha256', process.env.STAFF_PASSWORD).update('staff').digest('hex');
};
export const isStaff = async () => (await cookies()).get('staff')?.value === token();
