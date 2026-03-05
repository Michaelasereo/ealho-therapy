import { MobileNav } from "@/components/shared/MobileNav";

export default function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <main className="pb-20 md:pb-0">{children}</main>
      <MobileNav />
    </>
  );
}
