import PortalLayout from "../../../features/applications/portal-layout";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PortalLayout admin>{children}</PortalLayout>;
}
