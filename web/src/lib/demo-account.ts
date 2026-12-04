/**
 * The shared GeekOAuth person other projects can sign in as.
 * Username Demo. GeekOAuth's sign-in form asks for the email.
 */
const DEMO_EMAIL = "demo@geekatyourspot.com";

export function isDemoAccount(user: { email?: string; name?: string }): boolean {
  const email = user.email?.trim().toLowerCase();
  const name = user.name?.trim().toLowerCase();
  return email === DEMO_EMAIL || name === "demo";
}
