import { next } from "@vercel/functions";

export default function proxy(_request: Request) {
  return next();
}
