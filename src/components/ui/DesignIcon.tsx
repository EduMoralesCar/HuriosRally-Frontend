import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  shopping_cart: <><path d="M3 3h2l2.5 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
  filter_alt: <><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 6v12M12 6v12M16 6v12"/></>,
  oil_barrel: <><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 8h16M4 16h16M12 9l-2 3a2 2 0 1 0 4 0z"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/></>,
  tire_repair: <><ellipse cx="12" cy="12" rx="8" ry="10"/><ellipse cx="12" cy="12" rx="4" ry="7"/><path d="M12 2l3 3M4 12l3 3M17 18l2 1"/></>,
  battery_charging_full: <><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M7 6V3h3v3m4 0V3h3v3M7 13h4m-2-2v4m6-2h3"/></>,
  two_wheeler: <><circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M5 17l5-7h5l4 7M14 6h3l2 4M8 10H5"/></>,
  tune: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="9" cy="18" r="2" fill="white"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  search_off: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M8 8l5 5m0-5-5 5"/></>,
  track_changes: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8m-1 0h3v3"/></>,
  workspace_premium: <><circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8M10 9l1 1 3-3"/></>,
  verified_user: <><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6zM8 12l3 3 5-6"/></>,
  local_shipping: <><path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2" fill="white"/><circle cx="19" cy="18" r="2" fill="white"/></>,
  support_agent: <><path d="M4 13v-2a8 8 0 0 1 16 0v2m0 4v2l-6 2"/><rect x="3" y="11" width="4" height="6" rx="2"/><rect x="17" y="11" width="4" height="6" rx="2"/></>,
};

export default function DesignIcon({ name, className = "" }: { name: string; className?: string }) {
  return <svg className={`hr-icon ${className}`} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.search}</svg>;
}
