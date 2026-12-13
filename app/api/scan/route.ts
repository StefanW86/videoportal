import { requireSession } from '../../../lib/auth/session';
import { getScanStatus, startScan } from '../../../lib/scan/job';

export function GET(req: Request) {
  return requireSession(req) ?? Response.json(getScanStatus());
}

export function POST(req: Request) {
  const denied = requireSession(req);
  if (denied) return denied;
  const { started, status } = startScan();
  return Response.json(status, { status: started ? 202 : 409 });
}
