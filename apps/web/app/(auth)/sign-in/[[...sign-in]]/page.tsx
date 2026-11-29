import type { Metadata } from "next";
import type { JSX } from "react";
import { SignInScreen } from "@/components/auth/SignInScreen";
import { DEFAULT_BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your workspace to manage WhatsApp conversations, broadcasts, and customer deals.",
  robots: { index: false, follow: false },
};

export default function SignInPage(): JSX.Element {
  return <SignInScreen brand={DEFAULT_BRAND} />;
}
