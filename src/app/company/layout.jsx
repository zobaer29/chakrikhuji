import { requireAccountType } from "@/lib/auth-session";
import CompanySidebar from "@/components/company/CompanySidebar";
import { CompanyWorkspaceProvider } from "@/components/company/context/CompanyWorkspaceProvider";

export default async function CompanyLayout({ children }) {
  const session = await requireAccountType("company");
  const initialUser = {
    id: session.user.id,
    name: session.user.name || "",
    email: session.user.email || "",
    companyName: session.user.companyName || "",
  };
  return (
    <div className="min-h-screen lg:flex">
      <CompanySidebar />
      <CompanyWorkspaceProvider initialUser={initialUser}>
        <main id="main-content" className="min-w-0 flex-1 p-6 sm:p-10 lg:p-12">
          {children}
        </main>
      </CompanyWorkspaceProvider>
    </div>
  );
}
