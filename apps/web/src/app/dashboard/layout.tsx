import { DashNav } from '@/components/dashboard/DashNav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <><DashNav />{children}</>;
}
