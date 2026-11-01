import type { Metadata } from "next";

import { AuthPage } from "../_components/auth-page";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false },
};

export default async function SignUpPage({
  searchParams,
}: PageProps<"/sign-up">) {
  return <AuthPage mode="sign-up" searchParams={await searchParams} />;
}
