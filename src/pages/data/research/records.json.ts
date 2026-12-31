import { archive, kinds } from '../../../data/records';
export function GET() {
  return Response.json({categories:kinds, studies:archive()});
}
