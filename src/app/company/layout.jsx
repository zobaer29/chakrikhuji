import { requireAccountType } from "@/lib/auth-session";
import CompanySidebar from "@/components/company/CompanySidebar";
import { CompanyWorkspaceProvider } from "@/components/company/context/CompanyWorkspaceProvider";

export default async function CompanyLayout({ children }) {
  await requireAccountType("company");
  return (
    <div className="min-h-screen lg:flex">
      <CompanySidebar />
      <CompanyWorkspaceProvider>
        <main id="main-content" className="min-w-0 flex-1 p-6 sm:p-10 lg:p-12">
          {children}
        </main>
      </CompanyWorkspaceProvider>
    </div>
  );
}
