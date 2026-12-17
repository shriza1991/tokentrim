import { notFound } from 'next/navigation';

/** Reserved route. No report database exists, so never invent a public report. */
export default function ReportPage() {
  notFound();
}
