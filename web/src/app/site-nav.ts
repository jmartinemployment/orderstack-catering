export const siteNav = [
  {
    label: "Ordering",
    links: [
      { href: "/order", label: "Order now" },
      { href: "/quote", label: "Request a quote" },
    ],
  },
  {
    label: "Kitchen",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/calendar", label: "Calendar" },
      { href: "/menu", label: "Menu" },
      { href: "/jobs", label: "Jobs" },
      { href: "/kitchen", label: "Kitchen" },
      { href: "/drive", label: "Drive" },
    ],
  },
  {
    label: "Accounts",
    links: [
      { href: "/quotes", label: "Quotes" },
      { href: "/accounts", label: "Customers" },
      { href: "/settings", label: "Settings" },
    ],
  },
] as const;
