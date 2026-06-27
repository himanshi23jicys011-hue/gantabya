import superAdminApi from "../lib/superAdminApi";
import { OfferManagementView } from "../components/OfferManagementView";
import { SuperAdminLayout } from "../components/SuperAdminLayout";

const SuperAdminOffers = () => (
  <OfferManagementView
    LayoutComponent={SuperAdminLayout}
    apiClient={superAdminApi}
    apiPrefix="/superadmin"
    title="Global Offer Management"
    subtitle="Create and manage coupons that apply to every bus across the network"
    role="SUPERADMIN"
  />
);

export default SuperAdminOffers;
