import type { Metadata } from "next";
import type { JSX } from "react";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your account password with a verification code sent to your email address.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage(): JSX.Element {
  return (
    <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 mx-4">
      <ForgotPasswordForm />
    </div>
  );
}
