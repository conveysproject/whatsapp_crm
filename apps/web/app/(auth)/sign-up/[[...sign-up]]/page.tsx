import type { Metadata } from "next";
import type { JSX } from "react";
import Link from "next/link";
import Image from "next/image";
import { PublicNav } from "@/components/public/PublicNav";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { SocialSignInSection } from "@/components/auth/SocialButtons";
import { bricolage, dmSans } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Create Free Account",
  description:
    "Start your WhatsApp Business API workspace in minutes with 500 free monthly messages, 0% Meta markup, unlimited agents, and team inbox.",
  alternates: { canonical: "https://wbmsg.com/sign-up" },
  robots: { index: true, follow: true },
};

export default function SignUpPage(): JSX.Element {
  return (
    <div className={`${dmSans.variable} ${bricolage.variable} min-h-screen bg-[#F4F6FC]`}>
      <PublicNav active="sign-up" />

      {/* Content offset below the 68px fixed nav */}
      <div className="flex items-center justify-center min-h-screen pt-[68px]">
        <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl flex overflow-hidden my-8 mx-4">
          {/* Left: Marketing panel */}
          <div className="hidden md:flex flex-col justify-center items-start bg-[#F4F6FC] px-12 py-16 w-1/2 gap-6">
            <div className="mb-4">
              <Image src="/wbmsg_logo.png" alt="WBMSG" width={240} height={67} style={{ height: "48px", width: "auto" }} />
            </div>
            <h2 className="font-br text-3xl font-extrabold text-gray-900 mb-2">
              Turn WhatsApp into your #1 revenue channel
            </h2>
            <ul className="text-gray-700 text-base space-y-2 pl-5 list-disc">
              <li>Unified WhatsApp inbox for your team</li>
              <li>AI-powered replies and analytics</li>
              <li>Automate campaigns &amp; close more deals</li>
              <li>No credit card required</li>
            </ul>
            <div className="mt-8 text-gray-400 text-xs">
              Already have an account?{" "}
              <Link href="/sign-in" className="text-[#0BBF77] font-bold hover:underline">
                Log in
              </Link>
            </div>
          </div>

          {/* Right: sign-up form */}
          <div className="flex-1 flex flex-col justify-center items-center px-6 py-12">
            <div className="w-full max-w-md">
              <SignUpForm />
              <SocialSignInSection />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}